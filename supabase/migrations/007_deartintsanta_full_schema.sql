-- ============================================================
-- deartintsanta.cms.api — 새 Supabase 프로젝트용 전체 스키마
-- 프로젝트: sagtmqpozbchwamesncg
-- 기존 001~006 마이그레이션 중 현재 앱이 실제로 쓰는 테이블만 통합
--   deartintsanta_users / deartintsanta_content_api_configs
--   deartintsanta_posts / deartintsanta_related_products
-- 멱등: 재실행해도 안전 (테이블·정책·트리거 존재 시 건너뜀/교체)
-- Supabase Dashboard > SQL Editor에서 한 번에 실행
-- ============================================================


-- ------------------------------------------------------------
-- 1. 공통 트리거 함수
-- ------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ------------------------------------------------------------
-- 2. deartintsanta_users
--    role은 앱(UserCard)이 쓰는 한글 값('일반' | '관리자')
--    신규 가입자는 '일반'으로 생성 → 관리자는 아래 승격 SQL로 수동 지정
-- ------------------------------------------------------------

create table if not exists public.deartintsanta_users (
  id          uuid        primary key references auth.users(id) on delete cascade,
  email       text        not null unique,
  full_name   text,
  role        text        not null default '일반' check (role in ('일반', '관리자')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists deartintsanta_users_updated_at on public.deartintsanta_users;
create trigger deartintsanta_users_updated_at
  before update on public.deartintsanta_users
  for each row execute procedure public.set_updated_at();

alter table public.deartintsanta_users enable row level security;

drop policy if exists "users can view own row" on public.deartintsanta_users;
create policy "users can view own row"
  on public.deartintsanta_users for select
  to authenticated
  using (auth.uid() = id);

-- role 컬럼 자기 승격 방지: 본인 행 수정은 허용하되 role은 현재 값 유지
drop policy if exists "users can update own row" on public.deartintsanta_users;
create policy "users can update own row"
  on public.deartintsanta_users for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select u.role from public.deartintsanta_users u where u.id = auth.uid())
  );

drop policy if exists "service_role full access" on public.deartintsanta_users;
create policy "service_role full access"
  on public.deartintsanta_users for all
  to service_role
  using (true)
  with check (true);

-- 신규 가입 시 deartintsanta_users 자동 생성
create or replace function public.handle_new_deartintsanta_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.deartintsanta_users (id, email, full_name)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_deartintsanta_user();


-- ------------------------------------------------------------
-- 3. deartintsanta_posts
-- ------------------------------------------------------------

create table if not exists public.deartintsanta_posts (
  id           uuid        primary key default gen_random_uuid(),
  content      text,
  images       text[]      not null default '{}',
  status       text        not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  author_id    uuid,
  sort_order   integer,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists deartintsanta_posts_status_idx       on public.deartintsanta_posts(status);
create index if not exists deartintsanta_posts_sort_order_idx   on public.deartintsanta_posts(sort_order);
create index if not exists deartintsanta_posts_published_at_idx on public.deartintsanta_posts(published_at desc);

drop trigger if exists deartintsanta_posts_updated_at on public.deartintsanta_posts;
create trigger deartintsanta_posts_updated_at
  before update on public.deartintsanta_posts
  for each row execute procedure public.set_updated_at();

alter table public.deartintsanta_posts enable row level security;

drop policy if exists "published posts readable by all" on public.deartintsanta_posts;
create policy "published posts readable by all"
  on public.deartintsanta_posts for select
  using (status = 'published');

drop policy if exists "authenticated full access" on public.deartintsanta_posts;
create policy "authenticated full access"
  on public.deartintsanta_posts for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "service_role full access" on public.deartintsanta_posts;
create policy "service_role full access"
  on public.deartintsanta_posts for all
  to service_role
  using (true)
  with check (true);


-- ------------------------------------------------------------
-- 4. deartintsanta_related_products (link_url 포함)
-- ------------------------------------------------------------

create table if not exists public.deartintsanta_related_products (
  id          uuid        primary key default gen_random_uuid(),
  images      text[]      not null default '{}',
  link_url    text,
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists deartintsanta_related_products_sort_order_idx
  on public.deartintsanta_related_products(sort_order);

drop trigger if exists deartintsanta_related_products_updated_at on public.deartintsanta_related_products;
create trigger deartintsanta_related_products_updated_at
  before update on public.deartintsanta_related_products
  for each row execute procedure public.set_updated_at();

alter table public.deartintsanta_related_products enable row level security;

drop policy if exists "authenticated full access" on public.deartintsanta_related_products;
create policy "authenticated full access"
  on public.deartintsanta_related_products
  for all to authenticated
  using (true)
  with check (true);

drop policy if exists "service_role full access" on public.deartintsanta_related_products;
create policy "service_role full access"
  on public.deartintsanta_related_products
  for all to service_role
  using (true)
  with check (true);


-- ------------------------------------------------------------
-- 5. deartintsanta_content_api_configs (동적 REST API 토글)
-- ------------------------------------------------------------

create table if not exists public.deartintsanta_content_api_configs (
  id                uuid        primary key default gen_random_uuid(),
  resource_slug     text        not null unique,
  label             text        not null,
  table_name        text        not null,
  is_enabled        boolean     not null default false,
  filter_column     text,
  filter_value      text,
  filter_is_bool    boolean     not null default false,
  identifier_column text        not null default 'id',
  identifier_type   text        not null default 'uuid' check (identifier_type in ('uuid', 'text')),
  order_column      text        not null default 'created_at',
  order_direction   text        not null default 'desc' check (order_direction in ('asc', 'desc')),
  select_columns    text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

drop trigger if exists deartintsanta_content_api_configs_updated_at on public.deartintsanta_content_api_configs;
create trigger deartintsanta_content_api_configs_updated_at
  before update on public.deartintsanta_content_api_configs
  for each row execute procedure public.set_updated_at();

alter table public.deartintsanta_content_api_configs enable row level security;

drop policy if exists "admin full access" on public.deartintsanta_content_api_configs;
create policy "admin full access"
  on public.deartintsanta_content_api_configs
  for all to authenticated
  using (true)
  with check (true);

drop policy if exists "service_role full access" on public.deartintsanta_content_api_configs;
create policy "service_role full access"
  on public.deartintsanta_content_api_configs
  for all to service_role
  using (true)
  with check (true);

-- 초기 API 설정 (003 blog + 006 related-products 최종 상태)
insert into public.deartintsanta_content_api_configs
  (resource_slug, label, table_name, is_enabled,
   filter_column, filter_value, filter_is_bool,
   identifier_column, identifier_type,
   order_column, order_direction, select_columns)
values
  ('blog', '블로그', 'deartintsanta_posts', true,
   'status', 'published', false,
   'id', 'uuid', 'sort_order', 'asc',
   'id,content,images,status,published_at,sort_order,created_at,updated_at'),
  ('related-products', '연관상품', 'deartintsanta_related_products', true,
   null, null, false,
   'id', 'uuid', 'sort_order', 'asc',
   'id,images,link_url,sort_order,created_at,updated_at')
on conflict (resource_slug) do nothing;


-- ------------------------------------------------------------
-- 6. Storage 버킷 (이미지 업로드용, 공개 읽기)
--    blog/actions.ts → 'posts', related-products/actions.ts → 'products'
-- ------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('posts', 'posts', true), ('products', 'products', true)
on conflict (id) do nothing;


-- ------------------------------------------------------------
-- (선택) 최초 관리자 승격 — 가입 후 이메일을 바꿔서 실행
-- ------------------------------------------------------------
-- update public.deartintsanta_users set role = '관리자' where email = 'you@example.com';


-- ------------------------------------------------------------
-- 7. 테이블 권한 (GRANT)
--    새 Supabase 프로젝트는 SQL로 만든 테이블에 API 롤 권한을 자동 부여하지 않는다.
--    RLS는 "행" 접근 제어일 뿐, 테이블 권한이 없으면 service_role도 42501로 거부된다.
-- ------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

-- 서버(관리자 클라이언트): 전체 권한 (테이블당 한 문장씩)
grant all on public.deartintsanta_users to service_role;
grant all on public.deartintsanta_posts to service_role;
grant all on public.deartintsanta_related_products to service_role;
grant all on public.deartintsanta_content_api_configs to service_role;

-- 로그인 사용자: RLS 정책 범위 안에서 사용
grant select, update on public.deartintsanta_users to authenticated;
grant select, insert, update, delete on public.deartintsanta_posts to authenticated;
grant select, insert, update, delete on public.deartintsanta_related_products to authenticated;
grant select, insert, update, delete on public.deartintsanta_content_api_configs to authenticated;

-- 비로그인: 공개된 게시글 조회만 (RLS: status = 'published')
grant select on public.deartintsanta_posts to anon;

-- PostgREST 스키마 캐시 갱신
notify pgrst, 'reload schema';
