-- Chat users need to see the other participant's display name and avatar.
-- Keep sensitive profile fields (phone, CNIC, banking data) out of this view.
-- Run in Supabase SQL Editor.

create or replace view public.chat_profiles
with (security_invoker = false)
as
select u.id, u.full_name, u.surname, p.avatar_url
from public.users as u
left join public.profiles as p on p.id = u.id;

grant select on public.chat_profiles to authenticated;
