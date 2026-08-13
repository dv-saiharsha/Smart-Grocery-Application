create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reviewer_name text not null default '',
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create index product_reviews_product_id_idx on public.product_reviews (product_id);

-- Stamp reviewer_name from the profile server-side so it can't be spoofed
-- and the client doesn't need a separate profiles lookup to write a review.
create or replace function public.stamp_review_reviewer_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select full_name into new.reviewer_name from public.profiles where id = new.user_id;
  return new;
end;
$$;

create trigger product_reviews_stamp_reviewer_name
  before insert on public.product_reviews
  for each row execute function public.stamp_review_reviewer_name();

-- Keep products.rating / products.reviews_count as maintained aggregates.
create or replace function public.refresh_product_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_product_id uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p
  set
    rating = coalesce((select round(avg(rating)::numeric, 2) from public.product_reviews where product_id = target_product_id), 0),
    reviews_count = (select count(*) from public.product_reviews where product_id = target_product_id)
  where p.id = target_product_id;
  return null;
end;
$$;

create trigger product_reviews_refresh_rating
  after insert or update or delete on public.product_reviews
  for each row execute function public.refresh_product_rating();

-- RLS: reviews are public to read, writable only by their author
alter table public.product_reviews enable row level security;

create policy "Reviews are publicly readable"
  on public.product_reviews for select
  to anon, authenticated
  using (true);

create policy "Users create their own reviews"
  on public.product_reviews for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users update their own reviews"
  on public.product_reviews for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users delete their own reviews"
  on public.product_reviews for delete
  to authenticated
  using (user_id = auth.uid() or public.is_admin());
