-- Let an assigned architect record completion only after saved progress reaches
-- 100%. This is called after ViewProject persists the completed progress row.
-- Run after project-progress.sql and payment-workflow.sql.

-- Repair approved projects that were marked complete in progress but whose
-- project_requests row never received the completed status due to RLS.
update public.project_requests as request
   set status = 'completed',
       work_status = 'completed',
       work_completed_at = coalesce(request.work_completed_at, now()),
       completed_at = coalesce(request.completed_at, now())
  from public.project_progress as progress
 where progress.project_id = request.id
   and progress.architect_id = request.architect_id
   and request.payment_status = 'approved'
   and request.status in ('accepted', 'completed')
   and (
     progress.status = 'completed'
     or progress.progress_percent >= 100
     or progress.state ->> 'status' = 'completed'
     or progress.state ->> 'projectDone' = 'true'
   )
   and (
     request.status <> 'completed'
     or request.work_status is distinct from 'completed'
     or request.work_completed_at is null
     or request.completed_at is null
   );

create or replace function public.complete_architect_project(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_architect_id uuid;
  v_project_status text;
  v_payment_status text;
  v_progress_percent integer;
  v_progress_status text;
begin
  if auth.uid() is null then
    raise exception 'Sign in as the assigned architect to complete this project';
  end if;

  select request.architect_id, request.status, request.payment_status
    into v_architect_id, v_project_status, v_payment_status
    from public.project_requests as request
   where request.id = p_project_id
   for update;

  if not found or v_architect_id is distinct from auth.uid() then
    raise exception 'This project is not assigned to your account';
  end if;

  if (v_project_status is distinct from 'accepted' and v_project_status is distinct from 'completed')
    or (v_project_status is distinct from 'completed' and v_payment_status is distinct from 'approved') then
    raise exception 'Only an approved, active project can be marked complete';
  end if;

  select progress.progress_percent, progress.status
    into v_progress_percent, v_progress_status
    from public.project_progress as progress
   where progress.project_id = p_project_id
     and progress.architect_id = auth.uid();

  if not found or coalesce(v_progress_percent, 0) < 100 or v_progress_status is distinct from 'completed' then
    raise exception 'Save all project work at 100% before completing it';
  end if;

  update public.project_requests
     set status = 'completed',
         work_status = 'completed',
         work_completed_at = coalesce(work_completed_at, now()),
         completed_at = coalesce(completed_at, now())
   where id = p_project_id;
end;
$$;

revoke all on function public.complete_architect_project(uuid) from public, anon;
grant execute on function public.complete_architect_project(uuid) to authenticated;
