-- Store AI design chat messages per generated design and signed-in owner.
create table if not exists public.ai_design_chat_messages (
  id uuid primary key default gen_random_uuid(),
  design_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 6000),
  created_at timestamptz not null default now()
);


create index if not exists ai_design_chat_messages_design_created_idx
  on public.ai_design_chat_messages (design_id, created_at desc);

create index if not exists ai_design_chat_messages_user_created_idx
  on public.ai_design_chat_messages (user_id, created_at desc);

alter table public.ai_design_chat_messages enable row level security;

grant select, insert on public.ai_design_chat_messages to authenticated;

drop policy if exists "Users can read chat for their AI designs" on public.ai_design_chat_messages;
create policy "Users can read chat for their AI designs"
  on public.ai_design_chat_messages
  for select
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.ai_generated_designs as design
      where design.id = ai_design_chat_messages.design_id
        and design.user_id = auth.uid()
    )
  );


drop policy if exists "Users can add chat to their AI designs" on public.ai_design_chat_messages;
create policy "Users can add chat to their AI designs"
  on public.ai_design_chat_messages
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.ai_generated_designs as design
      where design.id = ai_design_chat_messages.design_id
        and design.user_id = auth.uid()
    )
  );

-- Separate rolling limit for chat-based image revisions: one per user per 24 hours.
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
