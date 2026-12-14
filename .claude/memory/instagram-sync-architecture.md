---
name: 인스타그램(@tintsanta) 연동 — 동기화 아키텍처 결정
description: Instagram Graph API로 브랜드 계정 게시물을 가져와 DB에 캐싱하고 REST로 서빙하는 구조 (구현 예정, 아직 미착수)
type: project
---

## 배경

카페24 스토어프론트(`skin-skin3/product/detail.html` 등)에 `@tintsanta` 브랜드 계정의 인스타그램 게시물(이미지+캡션)을 노출하고 싶다는 요구에서 시작. 액세스 토큰이 프론트에 노출되면 안 되므로, 이 CMS API(`deartintsanta-cms-api.vercel.app`)가 중간 계층 역할을 한다.

## 핵심 결정 — 라이브 프록시 금지, 주기 동기화 + DB 캐싱

카페24 프론트가 Instagram Graph API를 매 요청마다 직접(또는 이 CMS를 통해) 실시간 호출하는 구조는 **채택하지 않는다.** 대신:

```
[Instagram Graph API] --(주기적 동기화)--> [Supabase DB] --(REST)--> [카페24 스킨 프론트]
```

**Why:**
- Rate Limit — 트래픽 늘면 실시간 호출 구조는 바로 한도 초과로 전체 섹션이 죽음
- 속도 — 게시물은 게시 후 거의 안 바뀌는 정적 데이터라 매번 라이브 호출할 이유 없음
- 토큰 만료 격리 — 장기 토큰(60일)이 만료돼도 이미 저장된 데이터는 계속 노출되고, 갱신은 여유 있게 처리 가능
- 외부 장애 격리 — Meta 서버 장애가 스토어프론트에 즉시 전파되지 않음

**How to apply:** Instagram 게시물뿐 아니라 외부 API에서 가져오는 모든 콘텐츠(리뷰 등)는 이 패턴(주기 동기화 → 자체 DB → REST 서빙)을 기본으로 한다. 실시간 프록시는 데이터가 초 단위로 바뀌어야 하는 경우에만 예외적으로 고려.

## 동기화 설계

| 항목 | 결정 | 이유 |
|---|---|---|
| 빈도 | 하루 1회 (Vercel Cron) | 브랜드 계정 특성상 실시간성 불필요, Rate Limit 절약 |
| 트리거 | Vercel Cron(자동) + 관리자 "지금 동기화" 버튼(수동) 병행 | Cron은 안전망, 버튼은 즉시 반영용. 둘 다 동일한 동기화 함수 호출 |
| 토큰 갱신 | 동기화 함수 맨 앞에서 만료일 체크 → 만료 10일 이하 남으면 `refresh_access_token` 선행 호출 후 진행 | 별도 잡으로 분리하면 잊어버리기 쉬움. 하나의 잡에 통합 |
| 저장 방식 | 매번 최신 N개(12~20) 게시물 전체를 `instagram_media_id` 기준 upsert | 게시물 수가 적어 증분 diff 로직 불필요, 멱등성 확보 |

## 구현 시 참고 (조사 완료, 코드 미작성)

- 신규 테이블: `deartintsanta_instagram_posts` (`deartintsanta_` 프리픽스 컨벤션 준수)
- `deartintsanta_content_api_configs`에 config row 추가하면 `/api/v1/instagram-posts`, `/api/public/instagram-posts` 조회 API는 자동 노출됨 (기존 제네릭 리소스 패턴, [related-products 사례](supabase_schema.md) 참고)
- 쓰기(upsert)는 `src/libs/supabase/queries/instagram-posts.admin.ts`에서 `createAdminClient()`(service_role) 사용 — anon key로는 RLS에 막힘
- Instagram API 호출 로직은 `src/libs/instagram/`(신규 디렉토리)에 분리: `client.ts`(API 래퍼), `sync.ts`(동기화+토큰갱신 로직)
- 동기화 트리거: `vercel.json`에 `crons` 필드 추가 + `/api/cron/instagram-sync/route.ts` (Vercel Cron 시크릿 또는 `X-API-Key`로 보호)
- 관리자 수동 버튼: 기존 `ApiToggleButton` 패턴(Server Action + `useTransition` optimistic UI) 재사용 가능
- 신규 환경변수 필요: `META_APP_ID`, `META_APP_SECRET`, `INSTAGRAM_ACCESS_TOKEN`(장기 토큰 초기값), `INSTAGRAM_BUSINESS_ACCOUNT_ID` — `.env.example`에도 추가할 것

## 사용하는 Instagram API 연동 방식

Meta 앱 `deartintsanta-sync` (App ID: `4371676419759471`) 생성 완료. **classic Instagram Graph API(Facebook 로그인 기반, `graph.facebook.com`)** 경로로 데이터 확보 성공 — Facebook 페이지 "Dear Tint Santa"에 `@tintsanta` 인스타그램 비즈니스 계정을 연결하고, `instagram_basic` + `pages_show_list` + `pages_read_engagement` 권한으로 `/{page-id}?fields=instagram_business_account` → `/{ig-user-id}/media?fields=caption,media_url,permalink,timestamp` 순서로 조회하면 원하는 데이터(캡션+이미지)를 가져올 수 있음을 Graph API 탐색기에서 확인 완료.

**주의:** 이 경로는 Facebook 페이지 연결이 필수 전제조건이며, `me/accounts`가 빈 배열을 반환하는 문제를 오래 겪었음 — 원인은 Business Integration 설정(페이지별 앱 접근 허용 체크)과 토큰 재발급 타이밍 이슈였을 가능성이 높음(정확한 최종 해결 지점은 기록 못 함). 향후 재현 시 다음을 먼저 확인: ① 페이지의 "페이지 액세스 관리"에 해당 계정이 관리자로 등록되어 있는지, ② Facebook 설정 > 비즈니스 통합에서 앱이 해당 페이지에 체크되어 있는지, ③ 토큰을 그 설정 확정 이후에 새로 발급했는지.

## 상태

**설계만 완료, 코드 미착수.** 다음 세션에서 이어서 구현 예정: 마이그레이션 SQL → `libs/instagram/` 클라이언트+동기화 로직 → REST 등록 → 관리자 동기화 버튼 → Vercel Cron 등록.
