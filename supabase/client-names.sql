-- Paste into Supabase Dashboard > SQL Editor and run.
-- Adds a saved sender name to project requests and backfills older requests.

alter table public.project_requests
  add column if not exists client_name text;

update public.project_requests as request
set client_name = resolved.client_name
from public.users as account
left join public.public_profile as public_profile on public_profile.id = account.id
left join auth.users as auth_user on auth_user.id = account.id
cross join lateral (
  select coalesce(
    case
      when lower(btrim(concat_ws(' ', nullif(btrim(account.full_name), ''), nullif(btrim(account.surname), ''))))
        in ('client', 'a client', 'unknown') then null
      else nullif(btrim(concat_ws(' ', nullif(btrim(account.full_name), ''), nullif(btrim(account.surname), ''))), '')
    end,
    case
      when lower(btrim(public_profile.display_name)) in ('client', 'a client', 'unknown') then null
      else nullif(btrim(public_profile.display_name), '')
    end,
    case
      when lower(btrim(concat_ws(' ', nullif(btrim(auth_user.raw_user_meta_data ->> 'full_name'), ''), nullif(btrim(auth_user.raw_user_meta_data ->> 'surname'), ''))))
        in ('client', 'a client', 'unknown') then null
      else nullif(btrim(concat_ws(' ', nullif(btrim(auth_user.raw_user_meta_data ->> 'full_name'), ''), nullif(btrim(auth_user.raw_user_meta_data ->> 'surname'), ''))), '')
    end
  ) as client_name
) as resolved
where request.client_id = account.id
  and (
    request.client_name is null
    or btrim(request.client_name) = ''
    or lower(btrim(request.client_name)) in ('client', 'a client', 'unknown')
  )
  and resolved.client_name is not null;
