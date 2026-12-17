-- Backfill Admin progress markers from the app's canonical project status.
-- Safe to run repeatedly.

update public.project_requests as request
set architect_request_status = 'sent',
    architect_sent_at = coalesce(
      request.architect_sent_at,
      request.accepted_at,
      request.updated_at,
      request.created_at
    ),
    architect_response_status = 'accepted',
    architect_response_at = coalesce(
      request.architect_response_at,
      request.accepted_at,
      request.updated_at,
      request.created_at
    )
where request.status in ('accepted', 'completed')
  and (
    request.architect_request_status <> 'sent'
    or request.architect_response_status <> 'accepted'
  );

update public.project_requests as request
set status = 'completed',
    work_status = 'completed',
    completed_at = coalesce(
      request.completed_at,
      progress.updated_at,
      request.updated_at,
      request.created_at
    ),
    work_completed_at = coalesce(
      request.work_completed_at,
      progress.updated_at,
      request.updated_at,
      request.created_at
    )
from public.project_progress as progress
where progress.project_id = request.id
  and (progress.status = 'completed' or progress.progress_percent >= 100)
  and (request.status <> 'completed' or request.work_status <> 'completed');

update public.project_requests as request
set work_status = 'completed',
    work_completed_at = coalesce(
      request.work_completed_at,
      request.completed_at,
      request.updated_at,
      request.created_at
    )
where request.status = 'completed'
  and request.work_status <> 'completed';
