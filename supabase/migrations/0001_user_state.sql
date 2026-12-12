-- PickForMe: one row of saved preferences per user (favourites, lists, filters, history).
-- Run in the Supabase SQL editor or with `supabase db push`.

create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

-- Each signed-in user can only see and change their own row.
create policy "Users read their own state"
  on public.user_state for select
  using ((select auth.uid()) = user_id);

create policy "Users insert their own state"
  on public.user_state for insert
  with check ((select auth.uid()) = user_id);

create policy "Users update their own state"
  on public.user_state for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users delete their own state"
  on public.user_state for delete
  using ((select auth.uid()) = user_id);
