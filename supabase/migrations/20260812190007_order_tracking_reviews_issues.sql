-- Timeline of status changes shown on the track-order page.
create table public.order_tracking_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  description text not null,
  location text,
  occurred_at timestamptz not null default now()
);

create index order_tracking_events_order_id_idx on public.order_tracking_events (order_id, occurred_at);

-- Every order status change (including the initial insert) records an event,
-- so the client never has to fabricate a timeline.
create or replace function public.record_order_tracking_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.status = old.status then
    return null;
  end if;

  insert into public.order_tracking_events (order_id, status, description)
  values (
    new.id,
    new.status,
    case new.status
      when 'pending' then 'Order placed and awaiting confirmation'
      when 'confirmed' then 'Order confirmed'
      when 'preparing' then 'Your order is being prepared'
      when 'packed' then 'Order packed and ready for dispatch'
      when 'out_for_delivery' then 'Out for delivery'
      when 'delivered' then 'Delivered'
      when 'cancelled' then 'Order cancelled'
    end
  );
  return null;
end;
$$;

create trigger orders_record_tracking_event
  after insert or update of status on public.orders
  for each row execute function public.record_order_tracking_event();

alter table public.order_tracking_events enable row level security;

create policy "Users view tracking for their own orders"
  on public.order_tracking_events for select
  to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

-- Post-delivery rating and feedback for an order.
create table public.order_reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  feedback text,
  created_at timestamptz not null default now(),
  unique (order_id)
);

create index order_reviews_user_id_idx on public.order_reviews (user_id);

alter table public.order_reviews enable row level security;

create policy "Users view their own order reviews"
  on public.order_reviews for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "Users review their own orders"
  on public.order_reviews for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "Users update their own order reviews"
  on public.order_reviews for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Customer-reported problems with an order.
create table public.order_issues (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  issue_type text not null,
  description text not null,
  status public.issue_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index order_issues_order_id_idx on public.order_issues (order_id);
create index order_issues_status_idx on public.order_issues (status);

create trigger order_issues_set_updated_at
  before update on public.order_issues
  for each row execute function public.set_updated_at();

alter table public.order_issues enable row level security;

create policy "Users view their own issues"
  on public.order_issues for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "Users report issues on their own orders"
  on public.order_issues for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "Admins resolve issues"
  on public.order_issues for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
