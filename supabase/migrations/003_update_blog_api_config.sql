-- deartintsanta_content_api_configs의 blog 리소스 설정 업데이트
-- 스키마 변경(title/slug/tags/excerpt 제거)에 맞춰 select_columns 및 필터 수정
-- Supabase Dashboard > SQL Editor에서 실행

UPDATE public.deartintsanta_content_api_configs
SET
  table_name        = 'deartintsanta_posts',
  filter_column     = 'status',
  filter_value      = 'published',
  filter_is_bool    = false,
  identifier_column = 'id',
  identifier_type   = 'uuid',
  order_column      = 'sort_order',
  order_direction   = 'asc',
  select_columns    = 'id,content,images,status,published_at,sort_order,created_at,updated_at',
  is_enabled        = true
WHERE resource_slug = 'blog';
