-- Replace the insecure user_metadata role check that triggers Supabase Advisor CRITICAL.
-- This checks the role stored in public.profiles instead.
create or replace function public.is_current_user_client()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'client'
  );
$$;

revoke all on function public.is_current_user_client() from public, anon;
grant execute on function public.is_current_user_client() to authenticated;

drop policy if exists "Users can record other architect profile views"
  on public.architect_profile_views;
create policy "Users can record other architect profile views"
  on public.architect_profile_views for insert to authenticated
  with check (
    auth.uid() = viewer_id
    and architect_id <> auth.uid()
    and public.is_current_user_client()
  );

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
