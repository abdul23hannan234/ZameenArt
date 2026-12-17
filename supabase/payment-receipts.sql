-- Run in Supabase Dashboard > SQL Editor.
-- Private receipt images plus a record of the payment amount/account selected.

create table if not exists public.payment_receipts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id) on delete cascade,
  architect_id uuid references auth.users(id) on delete set null,
  payment_account_id text,
  payment_method text,
  account_title text,
  amount_paid numeric(12, 2) not null check (amount_paid > 0),
  receipt_path text not null,
  created_at timestamptz not null default now()
);

alter table public.payment_receipts enable row level security;
grant select, insert, delete on public.payment_receipts to authenticated;

drop policy if exists "Clients can submit own payment receipts" on public.payment_receipts;
create policy "Clients can submit own payment receipts"
  on public.payment_receipts
  for insert
  to authenticated
  with check (auth.uid() = client_id);

drop policy if exists "Clients can read own payment receipts" on public.payment_receipts;
create policy "Clients can read own payment receipts"
  on public.payment_receipts
  for select
  to authenticated
  using (auth.uid() = client_id);

drop policy if exists "Clients can remove own unsubmitted payment receipts" on public.payment_receipts;
create policy "Clients can remove own unsubmitted payment receipts"
  on public.payment_receipts
  for delete
  to authenticated
  using (auth.uid() = client_id);

insert into storage.buckets (id, name, public)
values ('payment-receipts', 'payment-receipts', false)
on conflict (id) do update set public = false;

drop policy if exists "Clients can upload own payment receipt images" on storage.objects;
create policy "Clients can upload own payment receipt images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Clients can read own payment receipt images" on storage.objects;
create policy "Clients can read own payment receipt images"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Clients can remove own payment receipt images" on storage.objects;
create policy "Clients can remove own payment receipt images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
