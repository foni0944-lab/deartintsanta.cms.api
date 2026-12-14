---
name: deartintsanta.cms.api scaffold context
description: Next.js 14 + Supabase 기반 관리자 앱 스캐폴드의 아키텍처 결정 사항 및 알려진 기술 부채 (2026-07-21 최종)
type: project
---

이 프로젝트는 Supabase 인증(이메일 + Google/Kakao OAuth) 기반 Next.js 14 App Router 관리자 스캐폴드다.

**Why:** 반복 인증 구현 비용을 0으로 만들기 위한 재사용 가능한 스타터킷 목적.

**How to apply:** 코드 리뷰 시 "스캐폴드 목적"을 감안해 과도한 추상화보다 단순성을 우선 평가할 것.

## 알려진 기술 부채 (최종 업데이트: 2026-07-20)

- RLS 정책 미적용: `profiles` 테이블에 Row Level Security가 없어 클라이언트에서 임의 조회 가능 (Phase 4 예정)
- 미사용 의존성: `axios`, `zod`, `@tanstack/react-query`가 package.json에 있으나 코드에서 미사용
- test 스크립트 누락: pre-commit 훅이 `yarn test`를 호출하나 package.json에 test 스크립트 없음 → 모든 커밋 차단
- `open redirect` 취약점: `/auth/callback?next=` 파라미터가 origin 검증 없이 리다이렉트 경로로 사용됨 (현재 startsWith('/') 체크로 부분 완화)
- PRD와 코드 불일치: PRD는 Tailwind/shadcn/Recoil 미도입으로 기술하나 실제 코드에는 모두 존재
- NEXT_PUBLIC_MOCK_PASSWORD 노출: 비밀번호가 클라이언트 번들에 포함됨 (Critical — 수정 필요)
- 중복 미들웨어: 루트 middleware.ts + src/middleware.ts 두 파일 공존. src/middleware.ts가 실제 동작 파일. 루트 파일 삭제 필요.
- profile/page.tsx에서 userProfileAtom 직접 import — CLAUDE.md 규칙 위반 (useAuth 훅 경유 필요)
- updatePost N+1 쿼리: published 상태 변경 시 SELECT + UPDATE 2회 왕복 (의도적 동작 — draft→published 최초 전환 시에만 published_at 설정 목적으로 설계됨, 2026-07-19 리뷰에서 Minor 등급으로 재분류)
- pre-push hook에 main 브랜치 보호 누락: PROTECTED_BRANCHES가 master|dev|prod만 포함
- pre-commit hook에 main/ 디렉토리 빌드 로직 잔존 (이 레포와 무관)
- users/page.tsx가 MOCK_USERS 하드코딩 — Supabase 연동 미구현, UserCard 삭제 버튼 onClick 없음
- ~~openapi spec servers에 localhost만 하드코딩~~ — `dynamic-spec.ts`에서 `NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3001'`로 환경변수화 완료 (2026-07-21)
- updateProductsSortOrder / updatePostsSortOrder N+1 쿼리: Promise.all로 아이템 수만큼 DB 왕복 발생. upsert 배치로 교체 권장 (Major, 2026-07-20 리뷰)
- DnD handleDrop 경쟁 조건: 저장 중 두 번째 드래그가 발생하면 첫 번째 실패 시 두 번째 조작 결과도 롤백됨. isSaving 플래그 + 스냅샷 패턴으로 해결 권장 (Major, 2026-07-20 리뷰)
- getPublishedPosts가 anon key 클라이언트 사용: RLS 미적용 상태에서 posts 테이블 전체 접근 열릴 수 있음. adminClient로 교체 또는 RLS 적용 필요 (Major, 2026-07-20 리뷰)
- createAdminClient에 cache: no-store 전역 적용: 관리자 읽기 쿼리까지 캐시 미사용. 현재 규모에서 허용 가능하나 향후 unstable_noStore() 범위 한정 검토 필요 (Minor)
- Server Action(updateSortOrderAction 등)에 입력값 검증 없음: UUID, 양의 정수 검증 추가 권장 (Minor)
- Route Handler parseInt NaN 방어 누락: page/limit 파라미터에 isNaN 체크 필요 (Minor)
- UserSchema에 email 필드 포함: content_api_configs의 select_columns와 불일치 시 이메일 목록 노출 위험. select_columns 설정과 반드시 동기화 필요 (Critical, 2026-07-21 리뷰)
- QuoteSchema에 updated_at 필드 누락: 다른 schema(User/Order/Portfolio)와 달리 updated_at 없음. DB 스키마와 일치 여부 확인 필요 (Major, 2026-07-21 리뷰)
- portfolio.schema.ts description 불일치: "is_published=true" 필터 언급하나 PortfolioSchema에 is_published 필드 없음. description 수정 또는 필드 추가 필요 (Major, 2026-07-21 리뷰)
- NAV_ITEMS 배열 타입 선언 누락: external 필드가 암묵적으로 허용됨. NavItem 타입 명시 권장 (Minor, 2026-07-21 리뷰)
- POPUP_ITEMS 렌더링 시 filter+as 캐스팅 패턴: isLinkItem/isActionItem 타입 가드로 교체 권장 (Minor, 2026-07-21 리뷰)
- schema 파일 공통 ErrorResponseSchema 미추출: z.object({ error: z.string() })가 모든 schema 파일에 중복. common.ts로 추출 권장 (Minor, 2026-07-21 리뷰)
- ProductForm에서 createClient() 인라인 호출: Supabase Storage 업로드를 queries/ 레이어 없이 컴포넌트 내부에서 직접 수행 (CLAUDE.md 규칙 위반, Major, 2026-07-21 리뷰)
- EditBlogPostPage params 타입 비동기 미처리: { params: { id: string } } 형태 — Next.js 15에서 params는 Promise<...> (TypeScript 빌드 경고 또는 오류 가능, Major, 2026-07-21 리뷰)
- slugify 중복 정의: PostForm/ProductForm에 동일 함수 각각 정의. src/libs/utils.ts 또는 공통 파일로 추출 권장 (Minor, 2026-07-21 리뷰)
- posts.ts 클라이언트 쿼리 파일 사용처 없음 가능성: createClient()(anon key)로 posts CRUD — 실사용 여부 확인 후 admin 패턴으로 전환 또는 삭제 검토 (Minor, 2026-07-21 리뷰)
- ~~EditRelatedProductForm initialValues에 link_url 누락~~ — `link_url: item.link_url ?? ''` 추가로 해결됨 (Critical, 2026-09-03 리뷰에서 발견 → 같은 날 수정 확인 후 커밋 APPROVED)
- assertValidUUID가 Error를 throw하는 방식이라 [id]/edit/page.tsx에서 잘못된 id로 접근 시 notFound() 대신 에러 페이지가 뜸. try/catch로 감싸 notFound() 처리 권장 (Minor, 2026-09-03 리뷰)
- related-products 도입 시 좋은 패턴 재사용 확인됨: updateRelatedProductsSortOrder가 Promise.all N+1 대신 upsert 배치 사용, RelatedProductsTable의 DnD가 GripVertical에서만 드래그 시작되도록 제한 + snapshot 롤백 패턴 적용 — 과거 리뷰에서 지적된 Major 이슈들(N+1, DnD 경쟁 조건)이 신규 기능에서 올바르게 반영됨 (2026-09-03 확인)

## 스택 확정 사항

- Supabase SSR 클라이언트 3종 분리: client.ts (브라우저), server.ts (Server Component/Route), middleware.ts (Edge). admin.ts는 service_role key + cache: no-store 전역 적용 (2026-07-20 추가)
- 상태 관리: Recoil (authAtom, userAtom, uiAtom + authSelector)
- UI: shadcn/ui (style: default, baseColor: neutral) + Tailwind CSS v4
- 로그인 페이지는 현재 인라인 스타일 — shadcn/ui 컴포넌트로 교체 예정
