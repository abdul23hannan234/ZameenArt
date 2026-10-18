-- Run this in Supabase Dashboard > SQL Editor > New query.
-- It repairs the profiles table and the trigger that runs after Auth sign-up.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  surname text,
  phone text,
  role text check (role in ('client', 'architect')),
  profile_completed boolean not null default false,
  experience text,
  bank_id text,
  cnic text,
  avatar_url text,
  degree_documents jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
on public.profiles for select to authenticated
using (auth.uid() = id);

drop policy if exists "Users can create own profile" on public.profiles;
create policy "Users can create own profile"
on public.profiles for insert to authenticated
with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- Re-create the function because an old/broken version causes
-- "Database error saving new user" during supabase.auth.signUp().
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, surname, phone, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'surname',
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'role'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Create profiles for any Auth users that already exist.
insert into public.profiles (id, full_name, surname, phone, role)
select
  id,
  raw_user_meta_data ->> 'full_name',
  raw_user_meta_data ->> 'surname',
  raw_user_meta_data ->> 'phone',
  raw_user_meta_data ->> 'role'
from auth.users
on conflict (id) do nothing;
