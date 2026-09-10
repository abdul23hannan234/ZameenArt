-- Run this once in Supabase Dashboard > SQL Editor > New query.
-- It creates the application profile table used by Signup, Login and SelectID.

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

-- These policies let a logged-in person access only their own profile.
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

-- Also create a profile automatically for every new Auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, surname, phone)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'surname',
    new.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Give already-created Auth users a profile too. Safe to run repeatedly.
insert into public.profiles (id, full_name, surname, phone)
select
  id,
  raw_user_meta_data ->> 'full_name',
  raw_user_meta_data ->> 'surname',
  raw_user_meta_data ->> 'phone'
from auth.users
on conflict (id) do nothing;
