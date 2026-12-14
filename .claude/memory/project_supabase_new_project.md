---
name: project-supabase-new-project
description: 2026-12 새 Supabase 프로젝트(sagtmqpozbchwamesncg) 전환 — deartintsanta_* 테이블, GRANT 필수, 새 API 키, Vercel 환경변수 체크리스트
metadata:
  type: project
---

2026-12-14에 Supabase를 새 프로젝트 `sagtmqpozbchwamesncg`로 전환했다. 테이블은 `deartintsanta_users/posts/related_products/content_api_configs`, 스키마는 `supabase/migrations/007_deartintsanta_full_schema.sql`(멱등, 재실행 불필요), 이전 데이터는 `supabase/backups/261214/`, 이미지 140개는 `scripts/migrate-storage.mjs`로 이전 완료.

**Why:** SQL로 만든 테이블은 새 프로젝트에서 API 롤에 권한이 자동 부여되지 않아, RLS 정책이 있어도 service_role이 `42501 permission denied`를 낸다. 새 키 체계(`sb_publishable_`/`sb_secret_`)는 JWT가 아니다.

**How to apply:** 테이블을 새로 만들면 `grant ... to service_role/authenticated/anon`을 테이블당 한 문장씩 + `notify pgrst, 'reload schema'`. 환경 이전 시 Vercel에도 `NEXT_PUBLIC_SUPABASE_URL`, publishable/secret 키, `MOCK_EMAIL`, `MOCK_PASSWORD`를 새 값으로 넣고 재배포. 로그인은 Supabase Auth가 아닌 mock 쿠키(`mock-auth`)다. 미해결: `MOCK_PASSWORD` 교체(평문 노출됨), `supabase/backups/261214` 저장소 보관 여부 결정. 관련: [[signin-redirect-fix]]
