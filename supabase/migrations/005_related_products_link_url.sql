-- deartintsanta_related_products에 link_url 추가
-- 이미지(갤러리)를 클릭했을 때 이동할 외부/내부 링크
-- Supabase Dashboard > SQL Editor에서 실행 (이미 원격 프로젝트에는 적용됨)

alter table public.deartintsanta_related_products
  add column link_url text;
