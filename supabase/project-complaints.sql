create table if not exists public.project_complaints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project_requests(id) on delete cascade,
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
  constraint project_complaints_distinct_parties
    check (complainant_id <> respondent_id)
);

create index if not exists project_complaints_project_created_idx
  on public.project_complaints (project_id, created_at desc);

alter table public.project_complaints enable row level security;

drop policy if exists "Project parties can view complaints" on public.project_complaints;
create policy "Project parties can view complaints"
  on public.project_complaints for select to authenticated
  using (
    auth.uid() = complainant_id
    or auth.uid() = respondent_id
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Project parties can submit complaints" on public.project_complaints;
create policy "Project parties can submit complaints"
  on public.project_complaints for insert to authenticated
  with check (
    auth.uid() = complainant_id
    and status = 'submitted'
    and exists (
      select 1
      from public.project_requests as request
      where request.id = project_complaints.project_id
        and request.status in ('accepted', 'completed')
        and (
          (request.client_id = auth.uid() and request.architect_id = project_complaints.respondent_id)
          or (request.architect_id = auth.uid() and request.client_id = project_complaints.respondent_id)
        )
      )
    )
  );

drop policy if exists "Admins can update complaints" on public.project_complaints;
create policy "Admins can update complaints"
  on public.project_complaints for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

grant select, insert, update on public.project_complaints to authenticated;
