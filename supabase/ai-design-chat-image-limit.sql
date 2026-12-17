-- Allow one chat-based image revision per authenticated user in a rolling 24-hour window.
create table if not exists public.ai_design_chat_image_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now()
);

create index if not exists ai_design_chat_image_usage_user_time_idx
  on public.ai_design_chat_image_usage (user_id, requested_at desc);

create table if not exists public.ai_design_chat_image_locks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  touched_at timestamptz not null default now()
);

alter table public.ai_design_chat_image_usage enable row level security;
alter table public.ai_design_chat_image_locks enable row level security;

revoke all on public.ai_design_chat_image_usage from public, anon, authenticated;
revoke all on public.ai_design_chat_image_locks from public, anon, authenticated;

create or replace function public.claim_ai_design_chat_image()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  last_request_at timestamptz;
  retry_after_seconds integer;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.ai_design_chat_image_locks (user_id, touched_at)
  values (current_user_id, now())
  on conflict (user_id) do update set touched_at = excluded.touched_at;

  delete from public.ai_design_chat_image_usage
  where user_id = current_user_id
    and requested_at <= now() - interval '24 hours';

  select max(requested_at)
    into last_request_at
  from public.ai_design_chat_image_usage
  where user_id = current_user_id
    and requested_at > now() - interval '24 hours';

  if last_request_at is not null then
    retry_after_seconds := greatest(
      1,
      ceil(extract(epoch from (last_request_at + interval '24 hours' - now())))::integer
    );
    return jsonb_build_object(
      'allowed', false,
      'retry_after_seconds', retry_after_seconds
    );
  end if;

  insert into public.ai_design_chat_image_usage (user_id)
  values (current_user_id);

  return jsonb_build_object('allowed', true, 'retry_after_seconds', 0);
end;
$$;

revoke all on function public.claim_ai_design_chat_image() from public, anon;
grant execute on function public.claim_ai_design_chat_image() to authenticated;
