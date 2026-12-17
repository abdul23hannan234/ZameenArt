-- Enforce at most two AI design-generation requests per authenticated user
-- in any rolling 24-hour window. One request produces the full three-image set.

create table if not exists public.ai_design_generation_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now()
);

create index if not exists ai_design_generation_usage_user_time_idx
  on public.ai_design_generation_usage (user_id, requested_at desc);

create table if not exists public.ai_design_generation_locks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  touched_at timestamptz not null default now()
);

alter table public.ai_design_generation_usage enable row level security;
alter table public.ai_design_generation_locks enable row level security;

revoke all on public.ai_design_generation_usage from public, anon, authenticated;
revoke all on public.ai_design_generation_locks from public, anon, authenticated;

create or replace function public.claim_ai_design_generation()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  used_requests integer;
  first_request_at timestamptz;
  retry_after_seconds integer;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  -- Serialize concurrent requests for this user before checking the quota.
  insert into public.ai_design_generation_locks (user_id, touched_at)
  values (current_user_id, now())
  on conflict (user_id) do update set touched_at = excluded.touched_at;

  delete from public.ai_design_generation_usage
  where user_id = current_user_id
    and requested_at <= now() - interval '24 hours';

  select count(*)::integer, min(requested_at)
    into used_requests, first_request_at
  from public.ai_design_generation_usage
  where user_id = current_user_id
    and requested_at > now() - interval '24 hours';

  if used_requests >= 2 then
    retry_after_seconds := greatest(
      1,
      ceil(extract(epoch from (first_request_at + interval '24 hours' - now())))::integer
    );
    return jsonb_build_object(
      'allowed', false,
      'requests_used', used_requests,
      'retry_after_seconds', retry_after_seconds
    );
  end if;

  insert into public.ai_design_generation_usage (user_id)
  values (current_user_id);

  return jsonb_build_object(
    'allowed', true,
    'requests_used', used_requests + 1,
    'retry_after_seconds', 0
  );
end;
$$;

revoke all on function public.claim_ai_design_generation() from public, anon;
grant execute on function public.claim_ai_design_generation() to authenticated;
