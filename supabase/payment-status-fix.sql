-- Fix: PaymentReceipt inserts payment_status into project_requests.
-- Safe to run more than once in Supabase SQL Editor.

alter table public.project_requests
  add column if not exists payment_status text not null default 'approved';

alter table public.payment_receipts
  add column if not exists project_request_id uuid,
  add column if not exists verification_status text not null default 'pending';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'project_requests_payment_status_check'
      and conrelid = 'public.project_requests'::regclass
  ) then
    alter table public.project_requests
      add constraint project_requests_payment_status_check
      check (payment_status in (
        'awaiting_admin_review',
        'approved',
        'refund_pending',
        'refunded',
        'paid_out'
      ));
  end if;
end
$$;

-- Admin verification and request release happen in one database transaction.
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

-- Ask PostgREST/Supabase API to refresh its schema cache.
notify pgrst, 'reload schema';
