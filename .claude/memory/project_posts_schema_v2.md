---
name: deartintsanta_posts 스키마 v2 (패션 이미지 전용)
description: posts 테이블을 title/slug/tags 없는 이미지 중심 패션 포스트 스키마로 재설계한 내역
type: project
---
deartintsanta_posts 테이블을 패션 이미지 전용으로 경량화했다 (2026-07-21).

**최종 컬럼**: id, content (TEXT, optional), images (TEXT[]), status, published_at, author_id, sort_order, created_at, updated_at

**제거된 컬럼**: title, slug, excerpt, tags, cover_image_url, items, staff_height

**Why:** 패션 브랜드 CMS로서 텍스트 메타데이터 없이 이미지 그리드만 올리는 구조로 전환.

**How to apply:** posts 관련 작업 시 title/slug/tags/cover_image_url 필드는 없다고 가정한다.

## 파일 구조
- `supabase/migrations/002_posts_fashion_fields.sql` — DROP+CREATE 멱등 마이그레이션
- `supabase/migrations/003_update_blog_api_config.sql` — content_api_configs blog 설정 업데이트
- `src/types/post.ts` — Post / PostFormInput 타입 (슬림)
- `src/libs/supabase/queries/posts.admin.ts` — 어드민 CRUD
- `src/libs/supabase/queries/posts.server.ts` — 공개 API 조회 (getPublishedPostById)
- `src/libs/supabase/queries/posts.storage.ts` — 파일 업로드 유틸 (현재 미사용, Server Action으로 대체됨)
- `src/components/admin/PostForm/index.tsx` — 이미지 업로드 폼 (갤러리 그리드, 4:5 비율)
- `src/app/(admin)/blog/actions.ts` — uploadPostImageAction (admin client로 RLS 우회)

## 이미지 업로드 패턴
- Supabase Storage 버킷 이름: `posts` (Public)
- 업로드는 Server Action(`uploadPostImageAction`) 경유 → admin client → RLS 우회
- `{ kind: 'url' | 'file' }` 유니온으로 기존 URL과 새 파일 혼합 관리

## content_api_configs blog 설정
- table_name: deartintsanta_posts
- filter_column: status / filter_value: published / filter_is_bool: false
- identifier_column: id / identifier_type: uuid
- select_columns: id,content,images,status,published_at,sort_order,created_at,updated_at
