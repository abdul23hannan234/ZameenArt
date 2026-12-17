-- Run in Supabase Dashboard > SQL Editor.
-- MyProfile saves the architect's project list as JSON in public_profile.portfolio.

-- Profile and portfolio image URLs are shared with other app users, so this
-- bucket must allow public reads. Uploads still require authenticated policies.
insert into storage.buckets (id, name, public)
values ('public-profile', 'public-profile', true)
on conflict (id) do update set public = true;

alter table public.public_profile
  add column if not exists portfolio jsonb not null default '[]'::jsonb;

alter table public.public_profile enable row level security;

-- Let an authenticated user create/update only their own public profile row.
drop policy if exists "Users can insert own public profile" on public.public_profile;
create policy "Users can insert own public profile"
  on public.public_profile
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own public profile" on public.public_profile;
create policy "Users can update own public profile"
  on public.public_profile
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Existing public-profile SELECT policies are left intact so public profile
-- screens can continue reading visible portfolios.
