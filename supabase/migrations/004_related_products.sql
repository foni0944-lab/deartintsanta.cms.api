-- deartintsanta_related_products 테이블 (상품 이미지 전용 CRUD)
-- Supabase Dashboard > SQL Editor에서 실행 (이미 원격 프로젝트에는 적용됨)

create table public.deartintsanta_related_products (
  id          uuid        primary key default gen_random_uuid(),
  images      text[]      not null default '{}',
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index deartintsanta_related_products_sort_order_idx
  on public.deartintsanta_related_products(sort_order);

create trigger deartintsanta_related_products_updated_at
  before update on public.deartintsanta_related_products
  for each row execute procedure public.set_updated_at();

alter table public.deartintsanta_related_products enable row level security;

create policy "authenticated full access"
  on public.deartintsanta_related_products
  for all to authenticated
  using (true)
  with check (true);

create policy "service_role full access"
  on public.deartintsanta_related_products
  for all to service_role
  using (true)
  with check (true);
