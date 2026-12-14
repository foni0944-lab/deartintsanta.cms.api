---
name: 아키텍처
description: 인증 3중 레이어, Recoil 상태 구조, Supabase 클라이언트 분리, Path Alias
type: project
---

# 아키텍처

## 인증 3중 레이어

인증 상태는 세 곳에서 독립적으로 처리된다:

1. **Edge Middleware** (`middleware.ts` → `src/libs/supabase/middleware.ts`): 모든 요청에서 `updateSession()`으로 쿠키 세션 갱신. `PUBLIC_PATHS`에 없는 경로는 비인증 시 `/sign/in`으로, 로그인 상태에서 공개 경로 접근 시 `/`로 리다이렉트.

2. **Server Component** (`src/app/page.tsx`): `createClient()`(server)로 서버에서 직접 세션 확인 — 미들웨어와 독립적인 이중 보호.

3. **Client AuthProvider** (`src/components/auth/AuthProvider/index.tsx`): `onAuthStateChange`를 구독하여 Recoil atoms을 동기화. 앱 전체에서 클라이언트 인증 상태의 단일 진실 공급원.

## Recoil 상태 구조

```
src/store/
├── atoms/
│   ├── authAtom.ts    # sessionAtom, authUserAtom, authLoadingAtom
│   ├── userAtom.ts    # userProfileAtom (profiles 테이블 데이터)
│   └── uiAtom.ts
└── selectors/
    └── authSelector.ts  # isAuthenticatedSelector, isAdminSelector
```

컴포넌트에서는 atoms/selectors를 직접 구독하지 말고 `useAuth()` / `useUser()` 훅을 사용할 것.

## Supabase 클라이언트 분리

| 파일 | 키 | 용도 |
|------|-----|------|
| `src/libs/supabase/client.ts` | anon key | `'use client'` 컴포넌트, 클라이언트 사이드 훅 |
| `src/libs/supabase/server.ts` | anon key | Server Component, API Route (공개 읽기) |
| `src/libs/supabase/admin.ts` | service_role key | Server Action 뮤테이션, RLS 우회 필요한 admin 작업 |
| `src/libs/supabase/middleware.ts` | — | Next.js middleware 전용 (`updateSession`) |

- `admin.ts`는 `SUPABASE_SERVICE_ROLE_KEY`(서버 전용, `NEXT_PUBLIC_` 접두사 없음)를 사용하며 RLS를 완전히 우회한다.
- 쓰기 작업(insert/update/delete)은 항상 `admin.ts`를 통해야 한다 — anon key는 RLS에 의해 차단된다.

## Path Alias

`@/` → `src/` (tsconfig paths)

shadcn/ui의 utils 경로는 기본값(`@/lib/utils`)이 아닌 **`@/libs/utils`**임에 주의. 새 shadcn 컴포넌트 추가 후 import 경로를 확인할 것.
