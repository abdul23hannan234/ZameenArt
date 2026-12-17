-- Safe, focused fix for the locally identified mutable search_path warnings.
-- Only changes routine configuration; it does not change tables, RLS policies,
-- grants, app behavior, or screen/navigation flows.
do $fix_search_path$
declare
  routine record;
begin
  for routine in
    select p.oid::regprocedure as signature
    from pg_proc as p
    join pg_namespace as n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      and p.proname = any (array[
        'get_architect_joined_at',
        'is_current_user_client',
        'get_architect_profile_view_count',
        'notify_admin_of_profile_complaint',
        'claim_ai_design_chat_image',
        'claim_ai_design_generation'
      ])
  loop
    execute format('alter function %s set search_path = %L', routine.signature, '');
  end loop;
end;
$fix_search_path$;
