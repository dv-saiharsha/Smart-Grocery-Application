create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.order_status not null default 'pending',
  payment_method text not null,
  payment_status public.payment_status not null default 'pending',
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  tax_amount numeric(10, 2) not null default 0 check (tax_amount >= 0),
  delivery_fee numeric(10, 2) not null default 0 check (delivery_fee >= 0),
  discount_amount numeric(10, 2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  delivery_option public.delivery_option not null default 'standard',
  shipping_address jsonb not null,
  billing_address jsonb,
  notes text,
  tracking_number text,
  estimated_delivery_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_user_id_idx on public.orders (user_id);
create index orders_status_idx on public.orders (status);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Order items — product_name/product_image are denormalized at creation time
-- so order history survives product edits/deletion. total_price is derived,
-- never trusted from the client (the checkout flow never sends it).
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  product_image text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  total_price numeric(10, 2) generated always as (quantity * unit_price) stored
);

create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);

-- Deduct stock when an order is placed. Runs as SECURITY DEFINER because the
-- purchasing customer has no UPDATE grant on products (only sellers/admins do);
-- the existing products.stock >= 0 check constraint still applies inside this
-- definer context, so an over-sold item aborts the whole insert.
create or replace function public.deduct_product_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining integer;
begin
  if new.product_id is null then
    return new;
  end if;

  update public.products
  set stock = stock - new.quantity
  where id = new.product_id
  returning stock into remaining;

  if remaining is null then
    raise exception 'Product % no longer exists', new.product_id;
  elsif remaining < 0 then
    raise exception 'Insufficient stock for %', new.product_name
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger order_items_deduct_stock
  after insert on public.order_items
  for each row execute function public.deduct_product_stock();

-- Restore stock if an order transitions into 'cancelled'.
create or replace function public.restock_on_order_cancel()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.products p
    set stock = p.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = new.id
      and oi.product_id = p.id;
  end if;
  return new;
end;
$$;

create trigger orders_restock_on_cancel
  after update on public.orders
  for each row execute function public.restock_on_order_cancel();

-- Guard rails for customer-initiated order updates. Financial totals, identity and
-- payment_status are never writable from the client: only the payments Edge Function
-- (service_role), an admin, or a migration/seed running as the DB owner may change them.
-- A customer may do exactly one thing: cancel their own still-cancellable order.
create or replace function public.protect_order_fields()
returns trigger
language plpgsql
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '');
begin
  if jwt_role = 'service_role'
    or current_user in ('postgres', 'supabase_admin')
    or public.is_admin()
  then
    return new;
  end if;

  if new.status = 'cancelled' and old.status <> 'cancelled' then
    if old.status not in ('pending', 'confirmed') then
      raise exception 'Orders can only be cancelled while pending or confirmed';
    end if;
    -- A cancelled paid order is refunded; anything else keeps its payment state.
    new.payment_status := case
      when old.payment_status = 'paid' then 'refunded'::public.payment_status
      else old.payment_status
    end;
  elsif new.status <> old.status then
    raise exception 'Order status transitions are managed server-side';
  elsif new.payment_status <> old.payment_status then
    raise exception 'Payment status is set by the payment processor, not the client';
  end if;

  if new.order_number <> old.order_number
    or new.user_id <> old.user_id
    or new.subtotal <> old.subtotal
    or new.tax_amount <> old.tax_amount
    or new.delivery_fee <> old.delivery_fee
    or new.discount_amount <> old.discount_amount
    or new.total_amount <> old.total_amount
  then
    raise exception 'Not permitted to modify financial fields directly';
  end if;

  return new;
end;
$$;

create trigger orders_protect_fields
  before update on public.orders
  for each row execute function public.protect_order_fields();

-- RLS: orders — customers see/manage only their own; admins see/manage all
alter table public.orders enable row level security;

create policy "Users view their own orders"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Deliberately no client INSERT policy: orders are only ever created through
-- public.place_order(), which prices the basket server-side. A direct insert
-- would let a client name its own total_amount.

create policy "Users update their own orders"
  on public.orders for update
  to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- RLS: order_items — visible/insertable only through an owned (or admin) order
alter table public.order_items enable row level security;

create policy "Users view items of their own orders"
  on public.order_items for select
  to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

-- Likewise no client INSERT policy: line items are written only by
-- public.place_order(). Allowing direct inserts would let a customer append
-- free items to an order that has already been priced.

create policy "Admins manage all order items"
  on public.order_items for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete order items"
  on public.order_items for delete
  to authenticated
  using (public.is_admin());
