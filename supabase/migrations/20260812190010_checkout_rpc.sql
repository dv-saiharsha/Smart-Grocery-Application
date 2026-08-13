-- Delivery pricing and tax live in the database so the cart page, the checkout
-- page and place_order() can never disagree about what an order costs.
create table public.delivery_options (
  id public.delivery_option primary key,
  name text not null,
  description text not null,
  price numeric(10, 2) not null check (price >= 0),
  sort_order integer not null default 0,
  is_active boolean not null default true
);

insert into public.delivery_options (id, name, description, price, sort_order) values
  ('express', 'Express Delivery', '30 minutes - 1 hour', 99, 1),
  ('standard', 'Standard Delivery', '2-4 hours', 49, 2),
  ('scheduled', 'Scheduled Delivery', 'Choose your time slot', 29, 3);

alter table public.delivery_options enable row level security;

create policy "Delivery options are publicly readable"
  on public.delivery_options for select
  to anon, authenticated
  using (is_active);

create policy "Admins manage delivery options"
  on public.delivery_options for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table public.store_settings (
  id boolean primary key default true check (id),
  tax_rate numeric(5, 4) not null default 0.08 check (tax_rate >= 0 and tax_rate < 1),
  currency text not null default 'INR',
  free_delivery_threshold numeric(10, 2),
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id) values (true);

create trigger store_settings_set_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();

alter table public.store_settings enable row level security;

create policy "Store settings are publicly readable"
  on public.store_settings for select
  to anon, authenticated
  using (true);

create policy "Admins manage store settings"
  on public.store_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Atomic checkout. Prices, tax, delivery fee and discount are all recomputed
-- from server state; the client only says *what* it wants and *where* to send it.
-- Everything happens in one transaction, so a failure part-way (out of stock,
-- deleted product) rolls the whole order back rather than leaving an orphan.
create or replace function public.place_order(
  p_items jsonb,
  p_shipping_address jsonb,
  p_payment_method text,
  p_delivery_option public.delivery_option default 'standard',
  p_billing_address jsonb default null,
  p_promo_code text default null,
  p_notes text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_subtotal numeric(10, 2) := 0;
  v_tax_rate numeric(5, 4);
  v_delivery_fee numeric(10, 2);
  v_discount numeric(10, 2) := 0;
  v_tax numeric(10, 2);
  v_total numeric(10, 2);
  v_order public.orders;
  v_promo record;
  v_matched integer;
  v_short text;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to place an order'
      using errcode = 'insufficient_privilege';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty';
  end if;

  select tax_rate into v_tax_rate from public.store_settings where id = true;

  select price into v_delivery_fee
  from public.delivery_options
  where id = p_delivery_option and is_active;

  if v_delivery_fee is null then
    raise exception 'Unavailable delivery option: %', p_delivery_option;
  end if;

  -- Lock every requested product row (ordered, to avoid deadlocks between
  -- concurrent checkouts) so two shoppers cannot oversell the same last unit.
  perform 1
  from public.products p
  where p.id in (
    select req.product_id
    from jsonb_to_recordset(p_items) as req(product_id uuid, quantity integer)
  )
  order by p.id
  for update;

  -- Price the basket from live catalogue rows, never from client-sent prices.
  select coalesce(sum(p.price * req.quantity), 0), count(*)
  into v_subtotal, v_matched
  from jsonb_to_recordset(p_items) as req(product_id uuid, quantity integer)
  join public.products p on p.id = req.product_id
  where req.quantity > 0;

  if v_matched <> jsonb_array_length(p_items) then
    raise exception 'One or more items are no longer available';
  end if;

  -- Named up-front so the shopper sees which item is short. The stock >= 0
  -- check constraint still backstops this if anything slips past.
  select string_agg(p.name, ', ') into v_short
  from jsonb_to_recordset(p_items) as req(product_id uuid, quantity integer)
  join public.products p on p.id = req.product_id
  where p.stock < req.quantity;

  if v_short is not null then
    raise exception 'Not enough stock for: %', v_short
      using errcode = 'check_violation';
  end if;

  if p_promo_code is not null and length(trim(p_promo_code)) > 0 then
    select * into v_promo from public.validate_promo_code(p_promo_code, v_subtotal);
    if not v_promo.valid then
      raise exception '%', v_promo.message;
    end if;
    v_discount := v_promo.discount_amount;

    update public.promo_codes
    set times_used = times_used + 1
    where lower(code) = lower(trim(p_promo_code));
  end if;

  v_tax := round((v_subtotal - v_discount) * v_tax_rate, 2);
  v_total := v_subtotal - v_discount + v_tax + v_delivery_fee;

  insert into public.orders (
    order_number, user_id, status, payment_method, payment_status,
    subtotal, tax_amount, delivery_fee, discount_amount, total_amount,
    delivery_option, shipping_address, billing_address, notes,
    estimated_delivery_date
  )
  values (
    'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
    v_user_id, 'pending', p_payment_method, 'pending',
    v_subtotal, v_tax, v_delivery_fee, v_discount, v_total,
    p_delivery_option, p_shipping_address, p_billing_address, p_notes,
    now() + interval '4 hours'
  )
  returning * into v_order;

  -- Names and images are snapshotted here so order history survives later
  -- catalogue edits. Stock deduction happens in the order_items insert trigger;
  -- an oversell raises there and aborts this whole function.
  insert into public.order_items (order_id, product_id, product_name, product_image, quantity, unit_price)
  select v_order.id, p.id, p.name, p.image_url, req.quantity, p.price
  from jsonb_to_recordset(p_items) as req(product_id uuid, quantity integer)
  join public.products p on p.id = req.product_id
  where req.quantity > 0;

  delete from public.cart_items where user_id = v_user_id;

  return v_order;
end;
$$;

revoke execute on function public.place_order(jsonb, jsonb, text, public.delivery_option, jsonb, text, text) from anon;
