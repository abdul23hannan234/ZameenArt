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
