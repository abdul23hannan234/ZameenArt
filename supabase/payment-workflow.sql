-- Manual payment workflow: client pays the admin externally, uploads proof;
-- admin approves/refunds/pays out externally and stores the transfer proof.

alter table public.payment_receipts
  add column if not exists project_request_id uuid,
  add column if not exists verification_status text not null default 'pending';

-- Keep the receipt/request association logical because the client uploads the
-- receipt before inserting the request, with cleanup on a failed request.
alter table public.payment_receipts
  drop constraint if exists payment_receipts_project_request_id_fkey;

alter table public.payment_receipts
  drop constraint if exists payment_receipts_verification_status_check;
alter table public.payment_receipts
  add constraint payment_receipts_verification_status_check
  check (verification_status in ('pending', 'approved', 'rejected'));

alter table public.project_requests
  add column if not exists payment_status text not null default 'approved';
alter table public.project_requests
  drop constraint if exists project_requests_payment_status_check;
alter table public.project_requests
  add constraint project_requests_payment_status_check
  check (payment_status in ('awaiting_admin_review', 'approved', 'refund_pending', 'refunded', 'paid_out'));

create or replace function public.guard_project_payment_status()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is not null
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    if tg_op = 'INSERT' then
      new.payment_status := 'awaiting_admin_review';
    elsif new.payment_status is distinct from old.payment_status
      and not (
        auth.uid() = new.architect_id
        and old.payment_status = 'approved'
        and new.payment_status = 'refund_pending'
      ) then
      raise exception 'Only admins can change the payment review status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_project_payment_status on public.project_requests;
create trigger guard_project_payment_status
before insert or update on public.project_requests
for each row execute function public.guard_project_payment_status();

create or replace function public.guard_client_receipt_review_status()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is not null
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    if tg_op = 'INSERT' then
      new.verification_status := 'pending';
    elsif new.verification_status is distinct from old.verification_status then
      raise exception 'Only admins can verify a client payment receipt';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_client_receipt_review_status on public.payment_receipts;
create trigger guard_client_receipt_review_status
before insert or update on public.payment_receipts
for each row execute function public.guard_client_receipt_review_status();

create index if not exists payment_receipts_project_request_idx
  on public.payment_receipts (project_request_id);
create index if not exists project_requests_payment_status_idx
  on public.project_requests (payment_status, status);

alter table public.payment_receipts enable row level security;
grant select, update on public.payment_receipts to authenticated;

drop policy if exists "Authenticated users can view architect receiving accounts" on public.architect_payment_accounts;
drop policy if exists "Architects and admins can view receiving accounts" on public.architect_payment_accounts;
create policy "Architects and admins can view receiving accounts"
  on public.architect_payment_accounts for select to authenticated
  using (
    auth.uid() = architect_id
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Architects can view their client payment receipts" on public.payment_receipts;
create policy "Architects can view their client payment receipts"
  on public.payment_receipts for select to authenticated
  using (auth.uid() = architect_id);

drop policy if exists "Admins can review client payment receipts" on public.payment_receipts;
create policy "Admins can review client payment receipts"
  on public.payment_receipts for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can approve client payment receipts" on public.payment_receipts;
create policy "Admins can approve client payment receipts"
  on public.payment_receipts for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Verify the receipt and release its request to the architect atomically.
create or replace function public.review_project_payment_receipt(
  p_receipt_id uuid,
  p_approved boolean
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_request_id uuid;
  v_updated_count integer;
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Admin access is required to review payment receipts';
  end if;

  select receipt.project_request_id
    into v_request_id
    from public.payment_receipts as receipt
    where receipt.id = p_receipt_id
      and receipt.verification_status = 'pending'
    for update;

  if v_request_id is null then
    raise exception 'Pending payment receipt was not found';
  end if;

  update public.payment_receipts
    set verification_status = case when p_approved then 'approved' else 'rejected' end
    where id = p_receipt_id;

  update public.project_requests
    set payment_status = case when p_approved then 'approved' else 'refund_pending' end
    where id = v_request_id;
  get diagnostics v_updated_count = row_count;

  if v_updated_count = 0 then
    raise exception 'The project request linked to this receipt was not found';
  end if;

  return v_request_id;
end;
$$;

grant execute on function public.review_project_payment_receipt(uuid, boolean) to authenticated;

drop policy if exists "Admins can view uploaded client payment receipt images" on storage.objects;
create policy "Admins can view uploaded client payment receipt images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

alter table public.project_requests enable row level security;
grant select, update on public.project_requests to authenticated;

-- Keep requests readable by their client and assigned architect, while the
-- restrictive policy below blocks architects from seeing payment-pending rows.
drop policy if exists "Clients can view own project requests" on public.project_requests;
create policy "Clients can view own project requests"
  on public.project_requests for select to authenticated
  using (auth.uid() = client_id);

drop policy if exists "Architects can view assigned project requests" on public.project_requests;
create policy "Architects can view assigned project requests"
  on public.project_requests for select to authenticated
  using (auth.uid() = architect_id);

drop policy if exists "Hide payment-pending requests from architects" on public.project_requests;
create policy "Hide payment-pending requests from architects"
  on public.project_requests as restrictive for select to authenticated
  using (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    or auth.uid() = client_id
    or (
      auth.uid() = architect_id
      and payment_status <> 'awaiting_admin_review'
    )
  );

drop policy if exists "Admins can review and update payment workflow requests" on public.project_requests;
create policy "Admins can review and update payment workflow requests"
  on public.project_requests for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create table if not exists public.architect_payouts (
  id uuid primary key default gen_random_uuid(),
  project_request_id uuid not null unique references public.project_requests(id) on delete cascade,
  client_id uuid not null references auth.users(id) on delete cascade,
  architect_id uuid not null references auth.users(id) on delete cascade,
  gross_amount numeric(12, 2) not null check (gross_amount >= 0),
  commission_rate numeric(5, 2) not null default 5 check (commission_rate between 0 and 100),
  commission_amount numeric(12, 2) not null check (commission_amount >= 0),
  net_amount numeric(12, 2) not null check (net_amount >= 0),
  payout_provider text,
  payout_account_title text,
  payout_account_number text,
  payout_iban text,
  receipt_path text not null,
  paid_by uuid not null references auth.users(id),
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.architect_payouts enable row level security;
revoke all on public.architect_payouts from anon, authenticated;
grant select, insert on public.architect_payouts to authenticated;

drop policy if exists "Project parties and admins can view architect payouts" on public.architect_payouts;
drop policy if exists "Architects and admins can view architect payouts" on public.architect_payouts;
create policy "Architects and admins can view architect payouts"
  on public.architect_payouts for select to authenticated
  using (
    auth.uid() = architect_id
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Admins can record architect payouts" on public.architect_payouts;
create policy "Admins can record architect payouts"
  on public.architect_payouts for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and paid_by = auth.uid());

create table if not exists public.payment_refunds (
  id uuid primary key default gen_random_uuid(),
  project_request_id uuid not null unique references public.project_requests(id) on delete cascade,
  payment_receipt_id uuid not null references public.payment_receipts(id) on delete cascade,
  client_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  receipt_path text not null,
  refunded_by uuid not null references auth.users(id),
  refunded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.payment_refunds enable row level security;
revoke all on public.payment_refunds from anon, authenticated;
grant select, insert on public.payment_refunds to authenticated;

drop policy if exists "Clients and admins can view payment refunds" on public.payment_refunds;
create policy "Clients and admins can view payment refunds"
  on public.payment_refunds for select to authenticated
  using (auth.uid() = client_id or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can record payment refunds" on public.payment_refunds;
create policy "Admins can record payment refunds"
  on public.payment_refunds for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and refunded_by = auth.uid());

insert into storage.buckets (id, name, public)
values ('settlement-receipts', 'settlement-receipts', false)
on conflict (id) do update set public = false;

drop policy if exists "Admins can upload settlement receipts" on storage.objects;
create policy "Admins can upload settlement receipts"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'settlement-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Project parties and admins can read settlement receipts" on storage.objects;
drop policy if exists "Architects clients and admins can read settlement receipts" on storage.objects;
create policy "Architects clients and admins can read settlement receipts"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'settlement-receipts'
    and (
      (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
      or exists (select 1 from public.architect_payouts p where p.receipt_path = name and p.architect_id = auth.uid())
      or exists (select 1 from public.payment_refunds r where r.receipt_path = name and r.client_id = auth.uid())
    )
  );

notify pgrst, 'reload schema';
