-- Add durable client payment records and expose them to the matching architect.
-- Run in Supabase SQL Editor after payment-workflow.sql.

alter table public.payment_receipts
  add column if not exists amount_due numeric(12, 2),
  add column if not exists project_type text;

-- Preserve existing history when upgrading the table.
update public.payment_receipts
set amount_due = amount_paid
where amount_due is null;

update public.payment_receipts as receipt
set project_type = request.project_type
from public.project_requests as request
where receipt.project_request_id = request.id
  and receipt.project_type is null;

alter table public.payment_receipts
  alter column amount_due set not null;

alter table public.payment_receipts
  drop constraint if exists payment_receipts_amount_due_check;
alter table public.payment_receipts
  add constraint payment_receipts_amount_due_check
  check (amount_due > 0);

alter table public.payment_receipts enable row level security;
revoke all on public.payment_receipts from anon, authenticated;
grant select, insert, update on public.payment_receipts to authenticated;

drop policy if exists "Clients can remove own unsubmitted payment receipts" on public.payment_receipts;

drop policy if exists "Clients can submit own payment receipts" on public.payment_receipts;
create policy "Clients can submit own payment receipts"
  on public.payment_receipts for insert to authenticated
  with check (auth.uid() = client_id);

drop policy if exists "Clients can read own payment receipts" on public.payment_receipts;
create policy "Clients can read own payment receipts"
  on public.payment_receipts for select to authenticated
  using (auth.uid() = client_id);

drop policy if exists "Architects can view their client payment receipts" on public.payment_receipts;
create policy "Architects can view their client payment receipts"
  on public.payment_receipts for select to authenticated
  using (auth.uid() = architect_id);

-- The stored due amount and project label come from the saved request, never
-- from values a modified client could send. This flow requires full payment.
create or replace function public.prepare_payment_receipt_record()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client_id uuid;
  v_architect_id uuid;
  v_project_type text;
  v_requirements text;
  v_amount_match text[];
  v_amount_due numeric(12, 2);
begin
  if auth.uid() is null or auth.uid() <> new.client_id then
    raise exception 'A client can only submit their own payment receipt';
  end if;

  select request.client_id, request.architect_id, request.project_type, request.requirements
    into v_client_id, v_architect_id, v_project_type, v_requirements
    from public.project_requests as request
   where request.id = new.project_request_id;

  if not found
    or v_client_id is distinct from new.client_id
    or v_architect_id is distinct from new.architect_id then
    raise exception 'Payment receipt does not match the project request';
  end if;

  v_amount_match := regexp_match(
    coalesce(v_requirements, ''),
    'Total service amount:\s*PKR\s*([0-9,]+(?:\.[0-9]+)?)',
    'i'
  );
  if v_amount_match is null then
    raise exception 'The project request has no saved service amount';
  end if;

  v_amount_due := replace(v_amount_match[1], ',', '')::numeric(12, 2);
  if new.amount_paid is distinct from v_amount_due then
    raise exception 'The submitted payment amount does not match the project amount due';
  end if;

  new.project_type := v_project_type;
  new.amount_due := v_amount_due;
  new.verification_status := 'pending';
  return new;
end;
$$;

revoke all on function public.prepare_payment_receipt_record() from public, anon;
grant execute on function public.prepare_payment_receipt_record() to authenticated;

drop trigger if exists prepare_payment_receipt_record on public.payment_receipts;
create trigger prepare_payment_receipt_record
  before insert on public.payment_receipts
  for each row execute function public.prepare_payment_receipt_record();

-- Let each architect view only proof attached to their own payment rows.
drop policy if exists "Architects can view their clients payment receipt images" on storage.objects;
create policy "Architects can view their clients payment receipt images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'payment-receipts'
    and exists (
      select 1
        from public.payment_receipts as receipt
       where receipt.receipt_path = storage.objects.name
         and receipt.architect_id = auth.uid()
    )
  );
