-- Pantry tracking: what a user already has at home, with expiry dates that
-- drive "running low" and "expiring soon" smart-list suggestions.
create table public.pantry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  name text not null,
  quantity numeric(10, 2) not null default 1 check (quantity >= 0),
  unit text not null default 'unit',
  purchased_at date not null default current_date,
  expires_at date,
  low_stock_threshold numeric(10, 2) not null default 1 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pantry_items_user_id_idx on public.pantry_items (user_id);
create index pantry_items_expires_at_idx on public.pantry_items (user_id, expires_at);

create trigger pantry_items_set_updated_at
  before update on public.pantry_items
  for each row execute function public.set_updated_at();

alter table public.pantry_items enable row level security;

create policy "Users manage their own pantry"
  on public.pantry_items for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Named saved lists (e.g. "Weekly staples") plus their items.
create table public.saved_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index saved_lists_user_id_idx on public.saved_lists (user_id);

create trigger saved_lists_set_updated_at
  before update on public.saved_lists
  for each row execute function public.set_updated_at();

create table public.saved_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.saved_lists (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (list_id, product_id)
);

create index saved_list_items_list_id_idx on public.saved_list_items (list_id);

alter table public.saved_lists enable row level security;

create policy "Users manage their own saved lists"
  on public.saved_lists for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

alter table public.saved_list_items enable row level security;

create policy "Users manage items in their own lists"
  on public.saved_list_items for all
  to authenticated
  using (exists (select 1 from public.saved_lists l where l.id = list_id and l.user_id = auth.uid()))
  with check (exists (select 1 from public.saved_lists l where l.id = list_id and l.user_id = auth.uid()));

-- Recommendations: products the caller buys often but has not ordered recently,
-- padded out with featured catalogue items for new users with no history.
create or replace function public.get_recommended_products(p_limit integer default 8)
returns setof public.products
language sql
stable
security definer
set search_path = public
as $$
  with history as (
    select
      oi.product_id,
      count(*) as times_ordered,
      max(o.created_at) as last_ordered_at
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where o.user_id = auth.uid()
      and o.status <> 'cancelled'
      and oi.product_id is not null
    group by oi.product_id
  ),
  ranked as (
    select p.id
    from public.products p
    join history h on h.product_id = p.id
    where p.stock > 0
    order by h.times_ordered desc, h.last_ordered_at asc
    limit p_limit
  ),
  filler as (
    select p.id
    from public.products p
    where p.is_featured
      and p.stock > 0
      and p.id not in (select id from ranked)
    order by p.rating desc
    limit p_limit
  )
  select p.*
  from public.products p
  where p.id in (select id from ranked union select id from filler)
  limit p_limit;
$$;

-- Pantry items at or below their threshold, or expiring within p_days.
create or replace function public.get_pantry_alerts(p_days integer default 5)
returns table (
  id uuid,
  name text,
  quantity numeric,
  unit text,
  expires_at date,
  product_id uuid,
  alert text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    pi.id,
    pi.name,
    pi.quantity,
    pi.unit,
    pi.expires_at,
    pi.product_id,
    case
      when pi.expires_at is not null and pi.expires_at < current_date then 'expired'
      when pi.expires_at is not null and pi.expires_at <= current_date + p_days then 'expiring_soon'
      else 'running_low'
    end as alert
  from public.pantry_items pi
  where pi.user_id = auth.uid()
    and (
      pi.quantity <= pi.low_stock_threshold
      or (pi.expires_at is not null and pi.expires_at <= current_date + p_days)
    )
  order by pi.expires_at nulls last, pi.quantity;
$$;
