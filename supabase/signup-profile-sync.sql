-- Backfill existing Auth accounts and save every new signup into the app's
-- profile tables. Run in Supabase SQL Editor.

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

alter table public.profiles
  add column if not exists full_name text,
  add column if not exists surname text,
  add column if not exists phone text,
  add column if not exists role text,
  add column if not exists profile_completed boolean not null default false,
  add column if not exists experience text,
  add column if not exists bank_id text,
  add column if not exists cnic text,
  add column if not exists avatar_url text,
  add column if not exists degree_documents jsonb not null default '[]'::jsonb,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can create own profile" on public.profiles;
create policy "Users can create own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Preserve existing profile values and fill gaps from Auth metadata.
insert into public.profiles (id, full_name, surname, phone, role)
select
  account.id,
  nullif(trim(account.raw_user_meta_data ->> 'full_name'), ''),
  nullif(trim(account.raw_user_meta_data ->> 'surname'), ''),
  nullif(trim(account.raw_user_meta_data ->> 'phone'), ''),
  case lower(account.raw_user_meta_data ->> 'role')
    when 'client' then 'client'
    when 'architect' then 'architect'
    else null
  end
from auth.users as account
on conflict (id) do update set
  full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
  surname = coalesce(nullif(public.profiles.surname, ''), excluded.surname),
  phone = coalesce(nullif(public.profiles.phone, ''), excluded.phone),
  role = coalesce(public.profiles.role, excluded.role),
  updated_at = now();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := case lower(new.raw_user_meta_data ->> 'role')
    when 'client' then 'client'
    when 'architect' then 'architect'
    else null
  end;

  insert into public.profiles (id, full_name, surname, phone, role)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'surname'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    v_role
  )
  on conflict (id) do update set
    full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
    surname = coalesce(nullif(public.profiles.surname, ''), excluded.surname),
    phone = coalesce(nullif(public.profiles.phone, ''), excluded.phone),
    role = coalesce(public.profiles.role, excluded.role),
    updated_at = now();

  -- public.users is the legacy account table used by existing screens.
  -- Keep it in sync when it exists and the signup supplied a valid app role.
  if to_regclass('public.users') is not null and v_role is not null then
    execute $sync_users$
      insert into public.users (id, full_name, surname, phone, email, role)
      values ($1, $2, $3, $4, $5, $6)
      on conflict (id) do update set
        full_name = coalesce(nullif(public.users.full_name, ''), excluded.full_name),
        surname = coalesce(nullif(public.users.surname, ''), excluded.surname),
        phone = coalesce(nullif(public.users.phone, ''), excluded.phone),
        email = excluded.email,
        role = coalesce(public.users.role, excluded.role)
    $sync_users$
    using (
      new.id,
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'surname'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
      new.email,
      v_role
    );
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill the legacy account table for existing accounts with known roles.
do $$
begin
  if to_regclass('public.users') is not null then
    execute $sync_existing$
      insert into public.users (id, full_name, surname, phone, email, role)
      select
        account.id,
        coalesce(nullif(account.raw_user_meta_data ->> 'full_name', ''), profile.full_name),
        coalesce(nullif(account.raw_user_meta_data ->> 'surname', ''), profile.surname),
        coalesce(nullif(account.raw_user_meta_data ->> 'phone', ''), profile.phone),
        account.email,
        coalesce(profile.role, case lower(account.raw_user_meta_data ->> 'role')
          when 'client' then 'client'
          when 'architect' then 'architect'
          else null
        end)
      from auth.users as account
      left join public.profiles as profile on profile.id = account.id
      where coalesce(profile.role, lower(account.raw_user_meta_data ->> 'role')) in ('client', 'architect')
      on conflict (id) do update set
        full_name = coalesce(nullif(public.users.full_name, ''), excluded.full_name),
        surname = coalesce(nullif(public.users.surname, ''), excluded.surname),
        phone = coalesce(nullif(public.users.phone, ''), excluded.phone),
        email = coalesce(excluded.email, public.users.email),
        role = coalesce(public.users.role, excluded.role)
    $sync_existing$;
  end if;
end;
$$;
