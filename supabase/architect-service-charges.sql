-- Run in Supabase Dashboard > SQL Editor.
-- Architect pricing captured during profile completion.
alter table public.architect_profile
  add column if not exists architecture_fee numeric(12, 2),
  add column if not exists interior_design_fee numeric(12, 2),
  add column if not exists exterior_design_fee numeric(12, 2),
  add column if not exists commission_rate numeric(5, 2);

-- Public service prices live on public_profile so clients can read them.
-- Commission remains only on architect_profile and is never copied here.
alter table public.public_profile
  add column if not exists architecture_fee numeric(12, 2),
  add column if not exists interior_design_fee numeric(12, 2),
  add column if not exists exterior_design_fee numeric(12, 2);

-- Allow live price updates on architect profile screens.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'public_profile'
    ) then
    execute 'alter publication supabase_realtime add table public.public_profile';
  end if;
end;
$$;

-- Only the admin assigns commission. Keep existing admin-assigned rates,
-- while removing the default so new architect profiles remain unassigned.
alter table public.architect_profile
  alter column commission_rate drop default,
  alter column commission_rate drop not null;

alter table public.architect_profile
  drop constraint if exists architect_profile_commission_rate_check;

alter table public.architect_profile
  add constraint architect_profile_commission_rate_check
  check (commission_rate is null or commission_rate between 0 and 100);

-- To set a rate in Supabase SQL Editor, replace the UUID and percentage:
-- update public.architect_profile set commission_rate = 15 where id = 'ARCHITECT-USER-UUID';

-- Prevent architects from inserting/changing their own commission through the app.
-- Supabase SQL Editor runs as the database administrator and can still assign it.
create or replace function public.guard_architect_commission_rate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    if tg_op = 'INSERT' and new.commission_rate is not null then
      raise exception 'Only an admin can assign an architect commission rate';
    elsif tg_op = 'UPDATE' and new.commission_rate is distinct from old.commission_rate then
      raise exception 'Only an admin can change an architect commission rate';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_architect_commission_rate on public.architect_profile;
create trigger guard_architect_commission_rate
before insert or update on public.architect_profile
for each row execute function public.guard_architect_commission_rate();
