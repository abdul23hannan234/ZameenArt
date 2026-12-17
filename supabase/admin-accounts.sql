-- Admin receiving accounts shown to clients before they pay externally.
create table if not exists public.admin_accounts (
  id uuid primary key default gen_random_uuid(),
  account_title text not null,
  bank_name text not null,
  account_number text,
  iban text,
  branch_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_accounts enable row level security;
revoke all on public.admin_accounts from anon, authenticated;
grant select, insert, update, delete on public.admin_accounts to authenticated;

drop policy if exists "Authenticated users can read active admin accounts" on public.admin_accounts;
drop policy if exists "Admins can read all admin accounts" on public.admin_accounts;
drop policy if exists "Admins can insert admin accounts" on public.admin_accounts;
drop policy if exists "Admins can update admin accounts" on public.admin_accounts;
drop policy if exists "Admins can delete admin accounts" on public.admin_accounts;

create policy "Authenticated users can read active admin accounts"
  on public.admin_accounts for select to authenticated
  using (is_active = true);

create policy "Admins can read all admin accounts"
  on public.admin_accounts for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can insert admin accounts"
  on public.admin_accounts for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can update admin accounts"
  on public.admin_accounts for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can delete admin accounts"
  on public.admin_accounts for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

notify pgrst, 'reload schema';
