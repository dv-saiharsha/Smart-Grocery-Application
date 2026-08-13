create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  discount_type public.discount_type not null default 'flat',
  discount_value numeric(10, 2) not null check (discount_value > 0),
  max_discount numeric(10, 2) check (max_discount is null or max_discount > 0),
  min_order_amount numeric(10, 2) not null default 0 check (min_order_amount >= 0),
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  times_used integer not null default 0 check (times_used >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index promo_codes_code_idx on public.promo_codes (lower(code));

-- Promo codes are validated server-side: the client sends a code + cart subtotal
-- and gets back the computed discount, so discount rules and inactive/expired
-- codes are never exposed to or decided by the browser.
create or replace function public.validate_promo_code(p_code text, p_subtotal numeric)
returns table (
  valid boolean,
  code text,
  discount_amount numeric,
  message text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  promo public.promo_codes;
  computed numeric(10, 2);
begin
  select * into promo
  from public.promo_codes
  where lower(promo_codes.code) = lower(trim(p_code))
  limit 1;

  if promo.id is null then
    return query select false, p_code, 0::numeric, 'Invalid promo code';
    return;
  end if;

  if not promo.is_active
    or promo.valid_from > now()
    or (promo.valid_until is not null and promo.valid_until < now())
  then
    return query select false, promo.code, 0::numeric, 'This promo code has expired';
    return;
  end if;

  if promo.usage_limit is not null and promo.times_used >= promo.usage_limit then
    return query select false, promo.code, 0::numeric, 'This promo code is no longer available';
    return;
  end if;

  if p_subtotal < promo.min_order_amount then
    return query select false, promo.code, 0::numeric,
      format('Minimum order of %s required', promo.min_order_amount);
    return;
  end if;

  computed := case promo.discount_type
    when 'flat' then promo.discount_value
    when 'percent' then round(p_subtotal * promo.discount_value / 100, 2)
  end;

  if promo.max_discount is not null then
    computed := least(computed, promo.max_discount);
  end if;
  computed := least(computed, p_subtotal);

  return query select true, promo.code, computed, 'Promo code applied';
end;
$$;

alter table public.promo_codes enable row level security;

-- No SELECT policy for customers: codes are only reachable through
-- validate_promo_code() above, which runs as SECURITY DEFINER.
create policy "Admins manage promo codes"
  on public.promo_codes for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Marketing offers rendered on the /offers page.
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  description text,
  code text,
  icon text,
  bg_gradient text,
  link text,
  category text,
  min_order numeric(10, 2),
  valid_until timestamptz,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index offers_active_idx on public.offers (is_active, sort_order);

create trigger offers_set_updated_at
  before update on public.offers
  for each row execute function public.set_updated_at();

alter table public.offers enable row level security;

create policy "Active offers are publicly readable"
  on public.offers for select
  to anon, authenticated
  using (is_active);

create policy "Admins manage offers"
  on public.offers for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Newsletter signups from the offers page.
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  subscribed_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

create policy "Anyone can subscribe"
  on public.newsletter_subscribers for insert
  to anon, authenticated
  with check (true);

create policy "Admins read subscribers"
  on public.newsletter_subscribers for select
  to authenticated
  using (public.is_admin());
