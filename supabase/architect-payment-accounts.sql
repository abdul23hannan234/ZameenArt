-- Architect receiving accounts for Easypaisa, JazzCash, and UBL.
-- Run in Supabase Dashboard > SQL Editor before using the architect account setup screen.

create table if not exists public.architect_payment_accounts (
  id uuid primary key default gen_random_uuid(),
  architect_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('Easypaisa', 'JazzCash', 'UBL')),
  account_title text not null,
  account_number text not null,
  iban text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep one current receiving account per architect. If older versions allowed
-- multiple accounts, retain the most recently updated one before adding the key.
with ranked_accounts as (
  select id,
    row_number() over (
      partition by architect_id
      order by updated_at desc nulls last, created_at desc nulls last, id desc
    ) as row_number
  from public.architect_payment_accounts
)
delete from public.architect_payment_accounts as account
using ranked_accounts
where account.id = ranked_accounts.id
  and ranked_accounts.row_number > 1;

create unique index if not exists architect_payment_accounts_one_per_architect_idx
  on public.architect_payment_accounts (architect_id);

alter table public.architect_payment_accounts enable row level security;
revoke all on public.architect_payment_accounts from anon, authenticated;
grant select, insert, update, delete on public.architect_payment_accounts to authenticated;

drop policy if exists "Authenticated users can view architect receiving accounts" on public.architect_payment_accounts;
drop policy if exists "Architects and admins can view receiving accounts" on public.architect_payment_accounts;
create policy "Architects and admins can view receiving accounts"
  on public.architect_payment_accounts
  for select
  to authenticated
  using (
    auth.uid() = architect_id
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Architects can add own receiving accounts" on public.architect_payment_accounts;
create policy "Architects can add own receiving accounts"
  on public.architect_payment_accounts
  for insert
  to authenticated
  with check (auth.uid() = architect_id);

drop policy if exists "Architects can update own receiving accounts" on public.architect_payment_accounts;
create policy "Architects can update own receiving accounts"
  on public.architect_payment_accounts
  for update
  to authenticated
  using (auth.uid() = architect_id)
  with check (auth.uid() = architect_id);

drop policy if exists "Architects can delete own receiving accounts" on public.architect_payment_accounts;
create policy "Architects can delete own receiving accounts"
  on public.architect_payment_accounts
  for delete
  to authenticated
  using (auth.uid() = architect_id);
