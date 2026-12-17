-- Per-template download, save, and share totals.
-- Run in Supabase Dashboard > SQL Editor after the templates table exists.

create table if not exists public.template_action_counts (
  template_id uuid primary key references public.templates(id) on delete cascade,
  download_count bigint not null default 0 check (download_count >= 0),
  save_count bigint not null default 0 check (save_count >= 0),
  share_count bigint not null default 0 check (share_count >= 0),
  updated_at timestamptz not null default now()
);

alter table public.template_action_counts enable row level security;
revoke all on public.template_action_counts from anon, authenticated;
grant select on public.template_action_counts to authenticated;

drop policy if exists "Admins can read template action counts" on public.template_action_counts;
create policy "Admins can read template action counts"
  on public.template_action_counts
  for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Individual audit rows let admins see who performed each action and when.
create table if not exists public.template_action_events (
  id bigint generated always as identity primary key,
  template_id uuid not null references public.templates(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  action text not null check (action in ('download', 'save', 'share')),
  created_at timestamptz not null default now()
);
create index if not exists template_action_events_created_at_idx
  on public.template_action_events (created_at desc);
create index if not exists template_action_events_template_id_idx
  on public.template_action_events (template_id, created_at desc);
alter table public.template_action_events enable row level security;
revoke all on public.template_action_events from anon, authenticated;
grant select on public.template_action_events to authenticated;
drop policy if exists "Admins can read template action events" on public.template_action_events;
create policy "Admins can read template action events"
  on public.template_action_events for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create or replace function public.record_template_action(
  p_template_id uuid,
  p_action text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in is required to record template activity.';
  end if;

  if p_action is null or p_action not in ('download', 'save', 'share') then
    raise exception 'Unsupported template action.';
  end if;

  insert into public.template_action_events (template_id, user_id, user_email, action)
  select template.id, auth.uid(), auth.jwt() ->> 'email', p_action
  from public.templates as template
  where template.id = p_template_id and template.is_active = true;

  if not found then
    raise exception 'Template was not found or is inactive.';
  end if;

  insert into public.template_action_counts as counts (
    template_id,
    download_count,
    save_count,
    share_count,
    updated_at
  )
  select
    template.id,
    case when p_action = 'download' then 1 else 0 end,
    case when p_action = 'save' then 1 else 0 end,
    case when p_action = 'share' then 1 else 0 end,
    now()
  from public.templates as template
  where template.id = p_template_id
    and template.is_active = true
  on conflict (template_id) do update set
    download_count = counts.download_count + excluded.download_count,
    save_count = counts.save_count + excluded.save_count,
    share_count = counts.share_count + excluded.share_count,
    updated_at = now();

end;
$$;

revoke all on function public.record_template_action(uuid, text) from public, anon;
grant execute on function public.record_template_action(uuid, text) to authenticated;

-- Run this query as an admin in SQL Editor to view the totals.
select
  template.id,
  template.title,
  template.style,
  coalesce(counts.download_count, 0) as downloads,
  coalesce(counts.save_count, 0) as saves,
  coalesce(counts.share_count, 0) as shares
from public.templates as template
left join public.template_action_counts as counts on counts.template_id = template.id
order by template.created_at desc;
