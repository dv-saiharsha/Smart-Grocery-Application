-- Categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  created_at timestamptz not null default now()
);

-- Products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  original_price numeric(10, 2) check (original_price is null or original_price >= 0),
  image_url text,
  category_id uuid references public.categories (id) on delete set null,
  subcategory text,
  unit text not null default 'unit',
  stock integer not null default 0 check (stock >= 0),
  is_organic boolean not null default false,
  is_featured boolean not null default false,
  dietary_tags text[] not null default '{}',
  rating numeric(3, 2) not null default 0 check (rating >= 0 and rating <= 5),
  reviews_count integer not null default 0 check (reviews_count >= 0),
  seller_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index products_category_id_idx on public.products (category_id);
create index products_subcategory_idx on public.products (subcategory);
create index products_brand_idx on public.products (brand);
create index products_seller_id_idx on public.products (seller_id);
create index products_is_featured_idx on public.products (is_featured) where is_featured;
create index products_dietary_tags_idx on public.products using gin (dietary_tags);
create index products_search_idx on public.products
  using gin (to_tsvector('english', name || ' ' || coalesce(brand, '') || ' ' || coalesce(description, '')));

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- Role helper functions, reused by RLS policies across the schema.
-- SQL functions on the current user's own profiles row, which the
-- profiles SELECT policy already permits, so no SECURITY DEFINER needed.
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_seller()
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role in ('seller', 'admin')
  );
$$;

-- RLS: categories — public catalog, admin-managed
alter table public.categories enable row level security;

create policy "Categories are publicly readable"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "Admins manage categories"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- RLS: products — public catalog, sellers manage their own, admins manage all
alter table public.products enable row level security;

create policy "Products are publicly readable"
  on public.products for select
  to anon, authenticated
  using (true);

create policy "Sellers insert their own products"
  on public.products for insert
  to authenticated
  with check (public.is_admin() or (public.is_seller() and seller_id = auth.uid()));

create policy "Sellers update their own products"
  on public.products for update
  to authenticated
  using (public.is_admin() or seller_id = auth.uid())
  with check (public.is_admin() or seller_id = auth.uid());

create policy "Sellers delete their own products"
  on public.products for delete
  to authenticated
  using (public.is_admin() or seller_id = auth.uid());
