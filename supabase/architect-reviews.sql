-- Client feedback for completed architect projects.
-- Run this file in Supabase SQL Editor after deploying the app changes.

create table if not exists public.architect_reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project_requests(id) on delete cascade,
  client_id uuid not null,
  architect_id uuid not null,
  project_name text not null default 'Project',
  project_type text,
  location text,
  rating integer not null check (rating between 1 and 5),
  review text not null default '',
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Add fields when this table was created by an older partial migration.
alter table public.architect_reviews
  add column if not exists project_id uuid references public.project_requests(id) on delete cascade,
  add column if not exists client_id uuid,
  add column if not exists architect_id uuid,
  add column if not exists project_name text not null default 'Project',
  add column if not exists project_type text,
  add column if not exists location text,
  add column if not exists rating integer,
  add column if not exists review text not null default '',
  add column if not exists completed_at timestamptz not null default now(),
  add column if not exists created_at timestamptz not null default now();

create unique index if not exists architect_reviews_project_id_uidx
  on public.architect_reviews(project_id);
create index if not exists architect_reviews_architect_completed_idx
  on public.architect_reviews(architect_id, completed_at desc);

alter table public.architect_reviews enable row level security;
drop policy if exists "Anyone can view architect reviews" on public.architect_reviews;
drop policy if exists "Architects and admins can view architect reviews" on public.architect_reviews;
drop policy if exists "Project parties and admins can view architect reviews" on public.architect_reviews;
create policy "Project parties and admins can view architect reviews"
  on public.architect_reviews for select to authenticated
  using (
    (select auth.uid()) = client_id
    or (select auth.uid()) = architect_id
    or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- Writes go through the function below, which derives project ownership and
-- architect/project details from the trusted project request row.
drop policy if exists "Clients can add reviews for completed projects" on public.architect_reviews;
drop policy if exists "Clients can update their project reviews" on public.architect_reviews;
revoke all on public.architect_reviews from public, anon, authenticated;
grant select (id, project_id, architect_id, project_name, project_type, location, rating, review, completed_at, created_at)
  on public.architect_reviews to authenticated;

create or replace function public.submit_architect_review(
  p_project_id uuid,
  p_rating integer,
  p_review text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_request public.project_requests%rowtype;
  saved_review_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in before submitting a review';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5';
  end if;

  -- First bind the request to the signed-in client. Completion can be recorded
  -- either on project_requests (the canonical status) or on the architect's
  -- protected progress row while the completion RPC is syncing the request.
  select * into current_request
  from public.project_requests as request
  where request.id = p_project_id
    and request.client_id = auth.uid();

  if not found then
    raise exception 'Only the project client can review this project';
  end if;

  if current_request.status is distinct from 'completed'
     and not exists (
       select 1
       from public.project_progress as progress
       where progress.project_id = current_request.id
         and progress.client_id = auth.uid()::text
         and progress.architect_id = current_request.architect_id
         and (
           progress.status = 'completed'
           or progress.progress_percent >= 100
           or progress.state ->> 'status' = 'completed'
           or progress.state ->> 'projectDone' = 'true'
         )
     ) then
    raise exception 'Project work must be completed before it can be reviewed';
  end if;
  if current_request.architect_id is null then
    raise exception 'This project has no assigned architect';
  end if;

  insert into public.architect_reviews (
    project_id, client_id, architect_id, project_name, project_type,
    rating, review, completed_at
  )
  select
    current_request.id,
    current_request.client_id,
    current_request.architect_id,
    coalesce(nullif(progress.project_name, ''), current_request.project_type, 'Project'),
    current_request.project_type,
    p_rating,
    left(coalesce(p_review, ''), 1000),
    now()
  from (select 1) as seed
  left join public.project_progress as progress
    on progress.project_id = current_request.id
  on conflict (project_id) do update
    set rating = excluded.rating,
        review = excluded.review,
        completed_at = now()
    where architect_reviews.client_id = auth.uid()
  returning id into saved_review_id;

  if saved_review_id is null then
    raise exception 'This project review belongs to another client';
  end if;

  return saved_review_id;
end;
$$;

revoke all on function public.submit_architect_review(uuid, integer, text) from public, anon;
grant execute on function public.submit_architect_review(uuid, integer, text) to authenticated;

-- Migrate reviews already stored in project_progress.state.client_review.
insert into public.architect_reviews (
  project_id, client_id, architect_id, project_name, project_type,
  rating, review, completed_at
)
select
  request.id,
  request.client_id,
  request.architect_id,
  coalesce(nullif(progress.project_name, ''), request.project_type, 'Project'),
  request.project_type,
  (progress.state -> 'client_review' ->> 'rating')::integer,
  coalesce(progress.state -> 'client_review' ->> 'text', ''),
  coalesce(
    nullif(progress.state -> 'client_review' ->> 'submitted_at', '')::timestamptz,
    now()
  )
from public.project_progress as progress
join public.project_requests as request on request.id = progress.project_id
where request.status = 'completed'
  and request.architect_id is not null
  and progress.state ? 'client_review'
  and jsonb_typeof(progress.state -> 'client_review') = 'object'
  and (progress.state -> 'client_review' ->> 'rating') ~ '^[1-5]$'
on conflict (project_id) do nothing;
