-- Extensions
create extension if not exists pgcrypto with schema extensions;

-- Enum types shared across the schema
create type public.user_role as enum ('customer', 'seller', 'admin');

create type public.order_status as enum (
  'pending',
  'confirmed',
  'preparing',
  'packed',
  'out_for_delivery',
  'delivered',
  'cancelled'
);

create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');

create type public.delivery_option as enum ('standard', 'express', 'scheduled');

create type public.issue_status as enum ('open', 'in_progress', 'resolved');

create type public.discount_type as enum ('flat', 'percent');

-- Shared updated_at trigger function, reused by every table below
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
