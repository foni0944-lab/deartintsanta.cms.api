-- 연관상품(related-products) REST API 설정 등록
-- /api/v1/related-products, /api/public/related-products 및 /api-docs에 노출
-- Supabase Dashboard > SQL Editor에서 실행 (이미 원격 프로젝트에는 적용됨)

insert into public.deartintsanta_content_api_configs
  (resource_slug, label, table_name, is_enabled, filter_column, filter_value, filter_is_bool, identifier_column, identifier_type, order_column, order_direction, select_columns)
values
  ('related-products', '연관상품', 'deartintsanta_related_products', true, null, null, false, 'id', 'uuid', 'sort_order', 'asc', 'id,images,link_url,sort_order,created_at,updated_at');
