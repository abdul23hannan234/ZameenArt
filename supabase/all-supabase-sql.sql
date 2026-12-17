-- Combined SQL for Supabase Dashboard > SQL Editor.
-- Review and run in the listed order. Existing Supabase Edge Functions remain separate.

-- ============================================================
-- Admin bank accounts
-- ============================================================

-- Accounts entered in the admin Bank page are shown on the client
-- Admin Accounts screen. Admin role must be assigned in trusted
-- app_metadata by a server/admin process; never trust user_metadata.

create table if not exists public.admin_accounts (
  id uuid primary key default gen_random_uuid(),
  account_title text not null,
  bank_name text not null,
  account_number text,
  iban text,
  branch_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_accounts enable row level security;
revoke all on public.admin_accounts from anon, authenticated;
grant select, insert, update, delete on public.admin_accounts to authenticated;

drop policy if exists "Authenticated users can read active admin accounts" on public.admin_accounts;
drop policy if exists "Admins can manage admin accounts" on public.admin_accounts;
drop policy if exists "Admins can read all admin accounts" on public.admin_accounts;
drop policy if exists "Admins can insert admin accounts" on public.admin_accounts;
drop policy if exists "Admins can update admin accounts" on public.admin_accounts;
drop policy if exists "Admins can delete admin accounts" on public.admin_accounts;

create policy "Authenticated users can read active admin accounts"
  on public.admin_accounts
  for select
  to authenticated
  using (is_active = true);

create policy "Admins can read all admin accounts"
  on public.admin_accounts
  for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can insert admin accounts"
  on public.admin_accounts
  for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can update admin accounts"
  on public.admin_accounts
  for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can delete admin accounts"
  on public.admin_accounts
  for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ============================================================
-- Source: profiles-setup.sql
-- ============================================================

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



-- ============================================================
-- Source: chat-profiles.sql
-- ============================================================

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



-- ============================================================
-- Source: portfolio-setup.sql
-- ============================================================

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



-- ============================================================
-- Source: project-progress.sql
-- ============================================================

-- Migrates the legacy project_progress(project_key, state, client_id) table
-- to the fields used by the current architect/client project screens.

alter table public.project_progress
  add column if not exists project_id uuid,
  add column if not exists architect_id uuid,
  add column if not exists project_name text not null default 'Project',
  add column if not exists progress_percent integer not null default 0,
  add column if not exists status text not null default 'in_progress',
  add column if not exists started_at text,
  add column if not exists last_updated_at text,
  add column if not exists tasks jsonb not null default '[]'::jsonb,
  add column if not exists updates jsonb not null default '[]'::jsonb,
  add column if not exists photos jsonb not null default '[]'::jsonb,
  add column if not exists notes jsonb not null default '{}'::jsonb,
  add column if not exists task_images jsonb not null default '{}'::jsonb;

alter table public.project_progress
  add column if not exists project_key text,
  add column if not exists state jsonb not null default '{}'::jsonb;

-- Preserve/migrate old JSON records when project_key contains a project UUID.
update public.project_progress as progress
set project_id = request.id,
    client_id = coalesce(nullif(progress.client_id, ''), request.client_id::text),
    architect_id = request.architect_id,
    project_name = coalesce(
      nullif(progress.state ->> 'project_name', ''),
      nullif(progress.state ->> 'projectName', ''),
      request.project_type,
      'Project'
    ),
    progress_percent = case
      when coalesce(progress.state ->> 'progress_percent', progress.state ->> 'progress') ~ '^\d+$'
        then least(100, greatest(0, coalesce(progress.state ->> 'progress_percent', progress.state ->> 'progress')::integer))
      else progress.progress_percent
    end,
    status = case
      when progress.state ->> 'status' = 'completed' or progress.state ->> 'projectDone' = 'true'
        then 'completed'
      else progress.status
    end,
    started_at = coalesce(progress.state ->> 'started_at', progress.state ->> 'startedAt', progress.started_at),
    last_updated_at = coalesce(progress.state ->> 'last_updated_at', progress.state ->> 'lastUpdated', progress.last_updated_at),
    tasks = coalesce(progress.state -> 'tasks', progress.tasks, '[]'::jsonb),
    updates = coalesce(progress.state -> 'updates', progress.updates, '[]'::jsonb),
    photos = coalesce(progress.state -> 'photos', progress.photos, '[]'::jsonb),
    notes = coalesce(progress.state -> 'notes', progress.notes, '{}'::jsonb),
    task_images = coalesce(progress.state -> 'task_images', progress.state -> 'taskImages', progress.task_images, '{}'::jsonb)
from public.project_requests as request
where progress.project_key = request.id::text
  and progress.project_id is null;

create unique index if not exists project_progress_project_id_uidx
  on public.project_progress(project_id);

alter table public.project_progress enable row level security;

drop policy if exists "Project parties can read progress" on public.project_progress;
create policy "Project parties can read progress"
  on public.project_progress for select to authenticated
  using ((select auth.uid()) = architect_id or (select auth.uid())::text = client_id);

drop policy if exists "Assigned architect can create progress" on public.project_progress;
create policy "Assigned architect can create progress"
  on public.project_progress for insert to authenticated
  with check (
    (select auth.uid()) = architect_id
    and exists (
      select 1 from public.project_requests as request
      where request.id = project_progress.project_id
        and request.architect_id = (select auth.uid())
        and request.client_id::text = project_progress.client_id
        and request.status in ('accepted', 'completed')
    )
  );

drop policy if exists "Assigned architect can update progress" on public.project_progress;
create policy "Assigned architect can update progress"
  on public.project_progress for update to authenticated
  using ((select auth.uid()) = architect_id)
  with check (
    (select auth.uid()) = architect_id
    and exists (
      select 1 from public.project_requests as request
      where request.id = project_progress.project_id
        and request.architect_id = (select auth.uid())
        and request.client_id::text = project_progress.client_id
        and request.status in ('accepted', 'completed')
    )
  );

grant select, insert, update on public.project_progress to authenticated;

create or replace function public.touch_project_progress_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists project_progress_touch_updated_at on public.project_progress;
create trigger project_progress_touch_updated_at
  before update on public.project_progress
  for each row execute function public.touch_project_progress_updated_at();

create or replace function public.create_project_progress_for_accepted_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status in ('accepted', 'completed') and new.architect_id is not null then
    insert into public.project_progress (project_key, state, project_id, client_id, architect_id, project_name)
    values (new.id::text, '{}'::jsonb, new.id, new.client_id::text, new.architect_id, coalesce(new.project_type, 'Project'))
    on conflict (project_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists project_requests_create_progress on public.project_requests;
create trigger project_requests_create_progress
  after insert or update on public.project_requests
  for each row execute function public.create_project_progress_for_accepted_request();

-- Backfill accepted/completed projects that do not have a progress row yet.
insert into public.project_progress (project_key, state, project_id, client_id, architect_id, project_name)
select request.id::text, '{}'::jsonb, request.id, request.client_id::text, request.architect_id,
       coalesce(request.project_type, 'Project')
from public.project_requests as request
where request.status in ('accepted', 'completed') and request.architect_id is not null
on conflict (project_id) do nothing;

-- Enable live updates for the client screen.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'project_progress'
  ) then
    alter publication supabase_realtime add table public.project_progress;
  end if;
end;
$$;

insert into storage.buckets (id, name, public)
values ('project-progress', 'project-progress', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Project parties can view progress images" on storage.objects;
create policy "Project parties can view progress images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'project-progress'
    and exists (
      select 1 from public.project_requests as request
      where request.id::text = (storage.foldername(storage.objects.name))[1]
        and (request.client_id = (select auth.uid()) or request.architect_id = (select auth.uid()))
    )
  );

drop policy if exists "Assigned architect can upload progress images" on storage.objects;
create policy "Assigned architect can upload progress images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'project-progress'
    and exists (
      select 1 from public.project_requests as request
      where request.id::text = (storage.foldername(storage.objects.name))[1]
        and request.architect_id = (select auth.uid())
    )
  );

drop policy if exists "Assigned architect can update progress images" on storage.objects;
create policy "Assigned architect can update progress images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'project-progress'
    and exists (
      select 1 from public.project_requests as request
      where request.id::text = (storage.foldername(storage.objects.name))[1]
        and request.architect_id = (select auth.uid())
    )
  );

drop policy if exists "Assigned architect can delete progress images" on storage.objects;
create policy "Assigned architect can delete progress images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'project-progress'
    and exists (
      select 1 from public.project_requests as request
      where request.id::text = (storage.foldername(storage.objects.name))[1]
        and request.architect_id = (select auth.uid())
    )
  );



-- ============================================================
-- Source: push-notifications.sql
-- ============================================================

-- Paste into Supabase Dashboard > SQL Editor > New query and run.
-- Stores one Expo push token per device. Push tokens are private to their owner.
create table if not exists public.expo_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null unique,
  device_type text not null check (device_type in ('ios', 'android')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.expo_push_tokens enable row level security;
revoke all on public.expo_push_tokens from anon;
grant select, insert, update, delete on public.expo_push_tokens to authenticated;

drop policy if exists "Users manage their own Expo push tokens" on public.expo_push_tokens;
create policy "Users manage their own Expo push tokens"
on public.expo_push_tokens
for all to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Service role (used only inside the Edge Function) delivers notifications.
-- Users can read/update/delete their own in-app notification rows.
alter table public.notifications enable row level security;
grant select, update, delete on public.notifications to authenticated;

drop policy if exists "Users read their own notifications" on public.notifications;
create policy "Users read their own notifications"
on public.notifications for select to authenticated
using (auth.uid() = user_id);

-- Enable live INSERT events so the open app can show a top-of-screen banner.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

drop policy if exists "Users update their own notifications" on public.notifications;
create policy "Users update their own notifications"
on public.notifications for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users delete their own notifications" on public.notifications;
create policy "Users delete their own notifications"
on public.notifications for delete to authenticated
using (auth.uid() = user_id);

-- Enable incoming chat messages for the app-level banner.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;



-- ============================================================
-- Source: client-names.sql
-- ============================================================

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


-- ============================================================
-- Source: template-client-read.sql
-- ============================================================

-- Keep database rows private to signed-in app users. Public links are served
-- individually by the share-template Edge Function using private share tokens.
grant select on public.templates, public.template_images to authenticated;

drop policy if exists "Clients can read active templates" on public.templates;
create policy "Clients can read active templates"
  on public.templates
  for select
  to authenticated
  using (is_active = true);

drop policy if exists "Clients can read images for active templates" on public.template_images;
create policy "Clients can read images for active templates"
  on public.template_images
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.templates as template
      where template.id = template_images.template_id
        and template.is_active = true
    )
  );

-- Source: template-public-share.sql
-- ============================================================

create table if not exists public.template_public_shares (
  share_token uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists template_public_shares_template_id_idx
  on public.template_public_shares (template_id);

alter table public.template_public_shares enable row level security;
revoke all on table public.template_public_shares from public, anon, authenticated;

create or replace function public.create_template_public_share(p_template_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_share_token uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to create a design share link.' using errcode = '42501';
  end if;

  insert into public.template_public_shares (template_id, created_by)
  select template.id, auth.uid()
  from public.templates as template
  where template.id = p_template_id
    and template.is_active = true
  returning share_token into v_share_token;

  if v_share_token is null then
    raise exception 'This design is unavailable to share.' using errcode = 'P0002';
  end if;

  return v_share_token;
end;
$$;

revoke all on function public.create_template_public_share(uuid) from public, anon;
grant execute on function public.create_template_public_share(uuid) to authenticated;

