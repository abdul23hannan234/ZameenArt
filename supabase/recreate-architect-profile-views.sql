-- CAUTION: This drops all existing rows in architect_profile_views.
-- Run only if you want to reset the view count and recreate the table cleanly.
begin;

drop function if exists public.get_architect_profile_view_count(uuid);
drop table if exists public.architect_profile_views;

create table public.architect_profile_views (
  id uuid primary key default gen_random_uuid(),
  architect_id uuid not null references auth.users(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  constraint architect_profile_views_not_self check (architect_id <> viewer_id)
);

create index architect_profile_views_architect_viewed_idx
  on public.architect_profile_views (architect_id, viewed_at desc);

alter table public.architect_profile_views enable row level security;
grant select, insert on public.architect_profile_views to authenticated;

create or replace function public.is_current_user_client()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'client'
  );
$$;

revoke all on function public.is_current_user_client() from public, anon;
grant execute on function public.is_current_user_client() to authenticated;

create policy "Users can record other architect profile views"
  on public.architect_profile_views for insert to authenticated
  with check (
    auth.uid() = viewer_id
    and architect_id <> auth.uid()
    and public.is_current_user_client()
  );

create policy "Architects can view their profile view records"
  on public.architect_profile_views for select to authenticated
  using (auth.uid() = architect_id);

create or replace function public.get_architect_profile_view_count(target_architect_id uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)
  from public.architect_profile_views as page_view
  join public.profiles as viewer on viewer.id = page_view.viewer_id
  where page_view.architect_id = target_architect_id
    and viewer.role = 'client';
$$;

revoke all on function public.get_architect_profile_view_count(uuid) from public, anon;
grant execute on function public.get_architect_profile_view_count(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
