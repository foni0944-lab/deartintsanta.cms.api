---
name: deartintsanta.cms.api 보안 패턴 및 알려진 이슈
description: 첫 전체 코드 리뷰(2026-07-21)에서 식별된 보안 패턴, 기술 부채, 구조적 주의사항
type: project
---

## 인증 구조 (목업 기반 — 프로덕션 전 교체 필요)

현재 인증은 `mock-auth` 쿠키 문자열 비교로만 동작한다. `src/middleware.ts`와 `src/app/(admin)/layout.tsx` 모두 `cookies.get('mock-auth')?.value === 'true'`로 인증 판단. `src/libs/supabase/middleware.ts`의 `updateSession`은 정의되어 있으나 실제 미들웨어에서 호출되지 않음.

**Why:** 개발 속도를 위해 의도적으로 목업 구조로 시작. 프로덕션 전 Supabase 실세션으로 교체 예정.

**How to apply:** 인증 관련 코드 수정 시 이 구조를 인식하고 목업 패턴을 그대로 유지할 것. 실제 Supabase auth 연동을 제안하는 코드는 작성하지 말 것(명시적 요청 없는 경우).

## isMock 패턴

`profile.id === 'mock-user-id'` 체크로 목업 환경에서 실제 DB 호출을 건너뜀. `src/app/(admin)/profile/page.tsx`가 대표 예시.

## 미들웨어 인증 구조 (2026-07-21 이후)

화이트리스트 방식으로 전환됨. `config.matcher`에 등록된 경로는 `isPublicPath`(= `/sign/in` 또는 `/api/v1/...` 또는 `/api/openapi.json` 또는 `/api/public/...`)가 아니면 비인증 시 자동으로 `/sign/in` 리다이렉트. ADMIN_PATHS 배열 방식 제거.

`/api/public/` 경로 추가됨: Origin 화이트리스트(`ALLOWED_ORIGINS` 환경변수) 기반으로 `validateOrigin`이 라우트 레벨에서 인증 수행.

**구조 이슈 현황 (2026-07-21 수정 완료):**
- ~~미들웨어가 `/api/public/` 경로에도 `Access-Control-Allow-Origin: *`를 삽입~~ → `isPublicEndpoint` 분기로 `/api/public/`은 `ALLOWED_ORIGINS` 기반 동적 origin 반환. 미허가 origin에 preflight 403 반환. `Vary: Origin` 추가. 해결됨.
- ~~`table_name` 화이트리스트 없이 공개 경로에서 adminClient 쿼리 실행~~ → `SAFE_IDENTIFIER_REGEX` + `assertSafeTableName` 추가. `queryConfigList` L72, `queryConfigDetail` L106 양쪽 모두 적용. 해결됨.

**잔존 위험 (후속 과제):**
- `select_columns`, `filter_column`, `identifier_column`, `order_column` 등 나머지 쿼리 파라미터는 DB에서 읽은 값을 그대로 Supabase 쿼리에 전달 중. Supabase JS 클라이언트가 직접 SQL 문자열 연결을 하지 않으므로 즉각 위험은 낮으나, `content_api_configs` RLS 강화(기술 부채 항목)와 함께 해결 필요.

## 알려진 기술 부채 (2026-07-21 기준)

1. ~~**mock-auth 쿠키에 httpOnly 없음**~~ — `src/app/sign/in/actions.ts`에서 `httpOnly: true` 이미 적용됨 (2026-07-21 수정 확인). `/api/auth/me` Route Handler 신설로 AuthProvider가 httpOnly 쿠키를 올바르게 읽을 수 있게 됨.
2. ~~**content_api_configs table_name 화이트리스트 없음**~~ — `assertSafeTableName` 추가로 해결됨 (2026-07-21). 잔존 과제: `select_columns` 등 나머지 파라미터 검증 + `content_api_configs` RLS admin 전용 제한.
3. **avatar_url DB 미저장** — `src/app/(admin)/profile/page.tsx` handleSave, updateProfile 함수 확장 필요
4. **slugify 중복** — PostForm, ProductForm에 각각 정의됨. `src/libs/utils.ts`로 통합 필요
5. **posts.server.ts가 존재하지 않는 posts 테이블 참조** — 실제 데이터는 news 테이블
6. ~~**openapi server URL 하드코딩**~~ — `src/app/api/openapi.json/route.ts`에서 `request.url`의 origin을 `buildDynamicOpenApiSpec(origin)`에 전달하도록 수정됨 (commit 8ab7d6f). 해결됨.
7. **/sign/up 접근 통제 없음** — 미들웨어 matcher에 포함 안 됨
8. **server.ts cookies() await 누락** — `src/libs/supabase/server.ts` L9
9. **CI에 SUPABASE_SERVICE_ROLE_KEY 미주입** — `.github/workflows/ci.yml`
10. **`/api/auth/me` MOCK_EMAIL 폴백 불일치** — `route.ts`는 `"admin@gospelfix.com"` 하드코딩, `actions.ts`는 `""`. 두 파일 간 폴백 정책 통일 필요.
11. **`/api/auth/me` 응답 타입 미공유** — `AuthProvider`에서 `data.user as User` 강제 단언 중. `MeResponse` 타입을 route.ts에서 export해 공유 권장.
12. **`AuthProvider` fetch `.catch` 누락** — 네트워크 오류 시 `authLoadingAtom`이 예상치 않게 처리될 수 있음. `.catch(() => {})` 추가 필요.

## gitignore 필수 항목

첫 리뷰 시 .gitignore가 없어 supabase/backups/(실사용자 데이터), supabase/.temp/(project-ref), .DS_Store 등이 노출될 뻔함. 반드시 포함:
- supabase/backups/
- supabase/.temp/
- .DS_Store, **/.DS_Store
- .env, .env.local, .env.*.local

## DB 스키마 특이사항

- `posts` 테이블 없음. 블로그 데이터는 `news` 테이블에 저장
- `content_api_configs`에서 resource_slug 'blog' → table_name 'news' 매핑
- `content_api_configs` RLS가 `to authenticated using (true)`로 모든 인증 사용자에게 열려 있음 (admin 전용 제한 필요)
