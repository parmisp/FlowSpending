-- Run once in the Supabase SQL Editor before enabling account saving.
create table public.plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.plans enable row level security;
revoke all on public.plans from anon;
grant select, insert, update on public.plans to authenticated;
create policy "Read own plan" on public.plans for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Insert own plan" on public.plans for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Update own plan" on public.plans for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
