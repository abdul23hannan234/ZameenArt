-- Link client payment receipts to their project request so architect earnings
-- can show accurate per-project totals and received/pending amounts.
alter table public.payment_receipts
  add column if not exists project_request_id uuid;

-- Client flow inserts the receipt before creating its linked request so it can
-- clean up the receipt if request creation fails; keep this reference logical.
alter table public.payment_receipts
  drop constraint if exists payment_receipts_project_request_id_fkey;

create index if not exists payment_receipts_architect_project_idx
  on public.payment_receipts (architect_id, project_request_id);

grant select on public.payment_receipts to authenticated;

drop policy if exists "Architects can view receipts for their payments"
  on public.payment_receipts;
create policy "Architects can view receipts for their payments"
  on public.payment_receipts
  for select
  to authenticated
  using (auth.uid() = architect_id);
