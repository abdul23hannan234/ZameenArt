-- Complaints against an architect account, independent of any project.
create table if not exists public.profile_complaints (
  id uuid primary key default gen_random_uuid(),
  complainant_id uuid not null references auth.users(id) on delete cascade,
  respondent_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in (
    'missed_deadline',
    'work_quality',
    'scope_disagreement',
    'payment_issue',
    'communication',
    'unprofessional_behavior',
    'other'
  )),
  details text not null check (char_length(btrim(details)) between 10 and 2000),
  status text not null default 'submitted'
    check (status in ('submitted', 'under_review', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_complaints_distinct_accounts check (complainant_id <> respondent_id)
);

create index if not exists profile_complaints_respondent_created_idx
  on public.profile_complaints (respondent_id, created_at desc);
create index if not exists profile_complaints_complainant_created_idx
  on public.profile_complaints (complainant_id, created_at desc);

alter table public.profile_complaints enable row level security;
grant select, insert, update on public.profile_complaints to authenticated;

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

drop policy if exists "Complaint parties and admins can view profile complaints" on public.profile_complaints;
create policy "Complaint parties and admins can view profile complaints"
  on public.profile_complaints for select to authenticated
  using (
    auth.uid() = complainant_id
    or auth.uid() = respondent_id
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Clients can report architect profiles" on public.profile_complaints;
create policy "Clients can report architect profiles"
  on public.profile_complaints for insert to authenticated
  with check (
    auth.uid() = complainant_id
    and status = 'submitted'
    and public.is_current_user_client()
    and exists (
      select 1 from public.available_architects as architect
      where architect.id = profile_complaints.respondent_id
    )
  );

drop policy if exists "Admins can update profile complaints" on public.profile_complaints;
create policy "Admins can update profile complaints"
  on public.profile_complaints for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Send an in-app notification to every admin for each new profile complaint.
create or replace function public.notify_admin_of_profile_complaint()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  complainant_name text;
  respondent_name text;
begin
  select nullif(trim(concat_ws(' ', account.full_name, account.surname)), '')
    into complainant_name
  from public.users as account
  where account.id = new.complainant_id;

  select coalesce(
    nullif(profile.display_name, ''),
    nullif(trim(concat_ws(' ', account.full_name, account.surname)), ''),
    'an architect'
  )
    into respondent_name
  from public.public_profile as profile
  left join public.users as account on account.id = profile.id
  where profile.id = new.respondent_id;

  complainant_name := coalesce(complainant_name, 'A client');
  respondent_name := coalesce(respondent_name, 'an architect');

  insert into public.notifications (user_id, type, title, body, data)
  select
    admin_user.id,
    'profile_complaint',
    'New Account Complaint',
    format('%s submitted a complaint about %s. Reason: %s. %s', complainant_name, respondent_name, new.reason, new.details),
    jsonb_build_object(
      'complaint_id', new.id,
      'complainant_id', new.complainant_id,
      'respondent_id', new.respondent_id,
      'profile_id', new.respondent_id,
      'reason', new.reason,
      'details', new.details,
      'from', complainant_name
    )
  from auth.users as admin_user
  where admin_user.raw_app_meta_data ->> 'role' = 'admin';

  return new;
end;
$$;

drop trigger if exists profile_complaints_notify_admin on public.profile_complaints;
create trigger profile_complaints_notify_admin
  after insert on public.profile_complaints
  for each row execute function public.notify_admin_of_profile_complaint();

notify pgrst, 'reload schema';

notify pgrst, 'reload schema';
