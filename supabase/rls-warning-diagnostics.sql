-- Read-only diagnostics for Supabase Auth RLS Initialization Plan warnings.
-- This query reports the current RLS flags and policy expressions for the
-- tables observed in the Supabase dashboard. It does not modify any data,
-- grants, policies, or RLS settings.

with target_tables(table_name) as (
  values
    ('payment_accounts'),
    ('template_usage'),
    ('user_saved_template_designs'),
    ('payment_receipts'),
    ('architect_payment_accounts')
)
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as force_rls,
  p.policyname,
  p.permissive,
  p.roles,
  p.cmd as command,
  p.qual as using_expression,
  p.with_check as check_expression
from target_tables t
join pg_namespace n on n.nspname = 'public'
join pg_class c on c.relnamespace = n.oid and c.relname = t.table_name
left join pg_policies p on p.schemaname = n.nspname and p.tablename = c.relname
order by c.relname, p.policyname;

-- List any other public policies that call auth.uid() directly, which can
-- trigger the same performance advisor warning and should be reviewed before
-- changing them.
select
  schemaname,
  tablename,
  policyname,
  cmd as command,
  qual as using_expression,
  with_check as check_expression
from pg_policies
where schemaname = 'public'
  and (
    coalesce(qual, '') ~ 'auth[.]uid[[:space:]]*[(][[:space:]]*[)]'
    or coalesce(with_check, '') ~ 'auth[.]uid[[:space:]]*[(][[:space:]]*[)]'
  )
order by tablename, policyname;
