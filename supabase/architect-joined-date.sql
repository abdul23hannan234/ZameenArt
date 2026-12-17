-- Read an architect's original Supabase Auth signup date for the public profile.
create or replace function public.get_architect_joined_at(target_architect_id uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select account.created_at
  from auth.users as account
  where account.id = target_architect_id
    and exists (
      select 1
      from public.available_architects as architect
      where architect.id = target_architect_id
    );
$$;

revoke all on function public.get_architect_joined_at(uuid) from public, anon;
grant execute on function public.get_architect_joined_at(uuid) to authenticated;
