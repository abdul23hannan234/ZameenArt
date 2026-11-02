-- Paste into Supabase Dashboard > SQL Editor > New query and run.
-- Stores one Expo push token per device. Push tokens are private to their owner.
create table if not exists public.expo_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null unique,
  device_type text not null check (device_type in ('ios', 'android')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.expo_push_tokens enable row level security;
revoke all on public.expo_push_tokens from anon;
grant select, insert, update, delete on public.expo_push_tokens to authenticated;

drop policy if exists "Users manage their own Expo push tokens" on public.expo_push_tokens;
create policy "Users manage their own Expo push tokens"
on public.expo_push_tokens
for all to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Service role (used only inside the Edge Function) delivers notifications.
-- Users can read/update/delete their own in-app notification rows.
alter table public.notifications enable row level security;
grant select, update, delete on public.notifications to authenticated;

drop policy if exists "Users read their own notifications" on public.notifications;
create policy "Users read their own notifications"
on public.notifications for select to authenticated
using (auth.uid() = user_id);

-- Enable live INSERT events so the open app can show a top-of-screen banner.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

drop policy if exists "Users update their own notifications" on public.notifications;
create policy "Users update their own notifications"
on public.notifications for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users delete their own notifications" on public.notifications;
create policy "Users delete their own notifications"
on public.notifications for delete to authenticated
using (auth.uid() = user_id);

-- Enable incoming chat messages for the app-level banner.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
