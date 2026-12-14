# MEMORY.md — statkit.cms.api

- [프로젝트 개요](project-overview.md) — 기술 스택, 목적, 현재 구현 상태
- [아키텍처](architecture.md) — 인증 3중 레이어, Recoil 상태 구조, Supabase 클라이언트 분리(admin.ts 포함), Path Alias
- [데이터 접근 규칙](data-access-rules.md) — queries/ 디렉토리 전용, Server Action은 뮤테이션만, 읽기는 Server Component에서 직접 import (절대 규칙)
- [개발 환경 설정](dev-setup.md) — yarn 전용, 명령어, Git 훅, 환경변수, Supabase 스키마
- [주요 구현 인사이트](conversation-insights.md) — isMock 패턴(service_role 예외), Recoil 번들링 함정, Server Component+Client Component 분리 패턴, 사이드바 external 링크, 다크 모드, 메인 컬러(블랙)
- [Supabase 테이블 스키마 (DDL)](supabase_schema.md) — profiles·posts 테이블 DDL, 트리거, RLS, 실행 순서
- [CORS 설정](cors-setup.md) — middleware.ts 단일 관리, CORS_ALLOWED_ORIGINS 환경변수, OPTIONS 경로 필터, 핵심 규칙 6가지
- [공개 API 인증 패턴](public-api-auth-pattern.md) — 브라우저 클라이언트에서 API 키를 숨기는 Origin 화이트리스트 방식, /api/public/ 경로, ALLOWED_ORIGINS 환경변수
- [posts 스키마 v2 (패션 이미지 전용)](project_posts_schema_v2.md) — title/slug/tags 제거, images[] 중심 구조, Server Action 업로드 패턴 (admin client로 RLS 우회)
- [로그인 리다이렉트 버그 수정](signin-redirect-fix.md) — Next.js 14 programmatic Server Action 호출 시 redirect() 무시 문제, 올바른 패턴 (success 반환 + router.replace)
- [인스타그램 연동 동기화 아키텍처](instagram-sync-architecture.md) — @tintsanta 게시물 주기 동기화+DB 캐싱 설계 (구현 예정), Vercel Cron 하루 1회 + 수동 버튼, 토큰 자동 갱신, classic Instagram Graph API 경로 확인 완료
- [Supabase 새 프로젝트 전환](project_supabase_new_project.md) — sagtmqpozbchwamesncg, deartintsanta_* 테이블, GRANT 필수(42501), 새 API 키, Vercel 환경변수·미해결 항목
