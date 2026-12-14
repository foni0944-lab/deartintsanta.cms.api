---
name: 공개 API 클라이언트 인증 — Origin 화이트리스트 패턴
description: 순수 HTML/JS 클라이언트에서 API 키를 숨기기 위해 /api/public/ 경로에 Origin 화이트리스트 방식을 적용한 설계 결정
type: project
---

## 문제

`deartintsanta.com` 프론트엔드가 순수 HTML/CSS/JS 기반이라 서버가 없다. 기존 `/api/v1/`은 `X-API-Key` 헤더를 요구하는데, 클라이언트 JS에 키를 넣으면 브라우저 개발자도구 Network 탭에서 누구나 키를 볼 수 있다.

## 해결책 — `/api/public/` + Origin 화이트리스트

API 키 대신 요청 출처(Origin 헤더)를 서버에서 검증한다. 브라우저는 Origin 헤더를 자동으로 붙이고, JS에서 임의로 변경 불가능하다(CORS 보안 정책).

### 구조

**Case 1 — 허용된 브라우저 요청 (/api/public/)**

```mermaid
sequenceDiagram
    actor BR as 🖥️ Browser (deartintsanta.com)
    participant MW as ⚙️ middleware.ts
    participant RT as 📁 /api/public/[resource]
    participant DB as 🗄️ Supabase

    BR->>MW: GET /api/public/blog
    Note right of BR: Origin: https://deartintsanta.com<br/>❌ X-API-Key 없음

    MW->>MW: isOriginAllowed() ✅
    Note right of MW: ALLOWED_ORIGINS 환경변수와 비교<br/>일치 → Access-Control-Allow-Origin: origin

    MW->>RT: 요청 전달
    RT->>RT: validateOrigin() 2차 검증 ✅
    RT->>RT: assertSafeTableName() ✅

    RT->>DB: SELECT * FROM news
    DB-->>RT: rows[]
    RT-->>BR: 200 OK · { data, total }
```

**Case 2 — 차단된 외부 도메인 요청**

```mermaid
sequenceDiagram
    actor EV as ❌ 외부 도메인 (evil.com)
    participant MW as ⚙️ middleware.ts

    EV->>MW: GET /api/public/blog
    Note right of EV: Origin: https://evil.com

    MW->>MW: isOriginAllowed() ❌
    Note right of MW: ALLOWED_ORIGINS 불일치<br/>preflight 단계에서 즉시 차단

    MW-->>EV: 403 Forbidden
```

**Case 3 — 서버 간 통신 (/api/v1/)**

```mermaid
sequenceDiagram
    actor SV as 🛠️ Server · Swagger · curl
    participant RT as 📁 /api/v1/[resource]
    participant DB as 🗄️ Supabase

    SV->>RT: GET /api/v1/blog
    Note right of SV: X-API-Key: ••••••<br/>CORS: Access-Control-Allow-Origin: *

    RT->>RT: validateApiKey() ✅
    Note right of RT: INTERNAL_API_KEY 환경변수와 비교

    RT->>DB: SELECT * FROM news
    DB-->>RT: rows[]
    RT-->>SV: 200 OK · { data, total }
```

클라이언트 JS에는 어떤 시크릿도 없다:
```js
const res = await fetch('https://deartintsanta-cms-api.vercel.app/api/public/blog');
```

### 핵심 파일

| 파일 | 역할 |
|------|------|
| `src/app/api/public/[resource]/route.ts` | 목록 조회 (페이지네이션) |
| `src/app/api/public/[resource]/[identifier]/route.ts` | 단건 조회 |
| `src/libs/openapi/auth.ts` → `validateOrigin()` | ALLOWED_ORIGINS 환경변수 기반 Origin 검증 |
| `src/middleware.ts` → `isOriginAllowed()` | preflight(OPTIONS)에서도 동일 검증, Vary: Origin 추가 |

### 환경변수

```
ALLOWED_ORIGINS=https://deartintsanta.com,http://localhost:3000
```

Vercel 대시보드 → Settings → Environment Variables에 설정 필요. 미설정 시 `"Server misconfiguration"` 500 에러 반환.

### /api/v1/ 과의 차이

| 경로 | 인증 방식 | 대상 |
|------|----------|------|
| `/api/v1/` | `X-API-Key` 헤더 | 서버 간 통신, Swagger 테스트 |
| `/api/public/` | Origin 화이트리스트 | 공개 브라우저 클라이언트 |

**Why:** 클라이언트(브라우저)에 시크릿을 노출하지 않으면서도 특정 도메인만 API를 호출할 수 있게 하기 위함.

**How to apply:** 외부 브라우저 클라이언트에서 이 CMS API를 호출하는 기능을 추가할 때는 `/api/public/` 경로 패턴을 따를 것. API 키를 JS에 넣는 방식은 절대 사용하지 말 것.

## 한계 (알려진 제약)

- Origin 헤더는 curl 등 서버 툴로 위조 가능 — 브라우저 클라이언트 통제 수단이지 완전한 보안이 아님
- 완전한 보안이 필요하다면 클라이언트 도메인에 서버(프록시)를 두고 거기서 API 키를 추가하는 프록시 패턴 사용
