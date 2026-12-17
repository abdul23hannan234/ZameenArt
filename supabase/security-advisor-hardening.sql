-- Transactional hardening for the Security Advisor warning classes shown in
-- the project's dashboard: Auth RLS Initialization Plan, Function Search Path
-- Mutable, and RLS Policy Always True. RLS initialization warnings are fixed
-- by evaluating auth.uid()/auth.jwt() once per statement.
--
-- No table data is changed. Grants/policies change only for architect_reviews
-- and project_progress to keep the existing app access flow explicit.

begin;

-- Architect reviews are private feedback: only the reviewed architect and
-- trusted admins may read rows. Replace any old public SELECT policy without
-- changing the review submission function or its ownership checks.
do $review_access$
declare
  policy_row record;
begin
  if to_regclass('public.architect_reviews') is not null then
    for policy_row in
      select policyname
      from pg_policies
      where schemaname = 'public'
        and tablename = 'architect_reviews'
        and cmd in ('SELECT', 'ALL')
    loop
      execute format('DROP POLICY %I ON public.architect_reviews', policy_row.policyname);
    end loop;

    execute 'ALTER TABLE public.architect_reviews ENABLE ROW LEVEL SECURITY';
    execute 'REVOKE ALL ON public.architect_reviews FROM public, anon, authenticated';
    execute 'REVOKE SELECT (id, project_id, client_id, architect_id, project_name, project_type, location, rating, review, completed_at, created_at) ON public.architect_reviews FROM public, anon, authenticated';
    execute 'GRANT SELECT (id, project_id, architect_id, project_name, project_type, location, rating, review, completed_at, created_at) ON public.architect_reviews TO authenticated';
    execute $policy$
      CREATE POLICY "Architects and admins can view architect reviews"
      ON public.architect_reviews FOR SELECT TO authenticated
      USING (
        auth.uid() = architect_id
        OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
      )
    $policy$;
  end if;
end;
$review_access$;

-- Stop API roles from creating objects in public, and pin functions that have
-- no explicit path. public resolves the same app objects as the normal Supabase
-- session; pg_temp is last so a caller cannot shadow those objects with temp
-- tables inside a SECURITY DEFINER routine.
revoke create on schema public from public, anon, authenticated;

do $function_paths$
declare
  function_row record;
begin
  for function_row in
    select n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as identity_args
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      and not exists (
        select 1
        from unnest(coalesce(p.proconfig, array[]::text[])) as setting
        where setting like 'search_path=%'
      )
  loop
    execute format(
      'ALTER FUNCTION %I.%I(%s) SET search_path = public, pg_temp',
      function_row.nspname,
      function_row.proname,
      function_row.identity_args
    );
  end loop;
end;
$function_paths$;

-- Replace any permissive/always-true project_progress policy with the app's
-- existing workflow: clients and assigned architects can read; only the
-- assigned architect can create/update progress for an accepted project.
do $project_progress_access$
declare
  policy_row record;
begin
  if to_regclass('public.project_progress') is not null then
    for policy_row in
      select policyname
      from pg_policies
      where schemaname = 'public' and tablename = 'project_progress'
    loop
      execute format('DROP POLICY %I ON public.project_progress', policy_row.policyname);
    end loop;

    execute 'ALTER TABLE public.project_progress ENABLE ROW LEVEL SECURITY';
    execute 'REVOKE ALL ON public.project_progress FROM public, anon, authenticated';
    execute 'GRANT SELECT, INSERT, UPDATE ON public.project_progress TO authenticated';
    execute $policy$
      CREATE POLICY "Project parties can read progress"
      ON public.project_progress FOR SELECT TO authenticated
      USING (
        (select auth.uid()) = architect_id
        OR (select auth.uid())::text = client_id
      )
    $policy$;
    execute $policy$
      CREATE POLICY "Assigned architect can create progress"
      ON public.project_progress FOR INSERT TO authenticated
      WITH CHECK (
        (select auth.uid()) = architect_id
        AND EXISTS (
          SELECT 1
          FROM public.project_requests AS request
          WHERE request.id = project_progress.project_id
            AND request.architect_id = (select auth.uid())
            AND request.client_id::text = project_progress.client_id
            AND request.status IN ('accepted', 'completed')
        )
      )
    $policy$;
    execute $policy$
      CREATE POLICY "Assigned architect can update progress"
      ON public.project_progress FOR UPDATE TO authenticated
      USING ((select auth.uid()) = architect_id)
      WITH CHECK (
        (select auth.uid()) = architect_id
        AND EXISTS (
          SELECT 1
          FROM public.project_requests AS request
          WHERE request.id = project_progress.project_id
            AND request.architect_id = (select auth.uid())
            AND request.client_id::text = project_progress.client_id
            AND request.status IN ('accepted', 'completed')
        )
      )
    $policy$;
  end if;
end;
$project_progress_access$;

do $hardening$
declare
  policy_row record;
  policy_roles text;
  using_expression text;
  check_expression text;
  using_clause text;
  check_clause text;
begin
  for policy_row in
    select *
    from pg_policies
    where schemaname in ('public', 'storage')
      and (
        coalesce(qual, '') ~* 'auth[.]uid[[:space:]]*[(][[:space:]]*[)]'
        or coalesce(with_check, '') ~* 'auth[.]uid[[:space:]]*[(][[:space:]]*[)]'
        or coalesce(qual, '') ~* 'auth[.]jwt[[:space:]]*[(][[:space:]]*[)]'
        or coalesce(with_check, '') ~* 'auth[.]jwt[[:space:]]*[(][[:space:]]*[)]'
      )
  loop
    select string_agg(
      case when role_name = 'public' then 'public' else quote_ident(role_name) end,
      ', ' order by role_name
    )
    into policy_roles
    from unnest(policy_row.roles) as role_name;

    using_expression := policy_row.qual;
    check_expression := policy_row.with_check;

    if using_expression is not null then
      using_expression := regexp_replace(
        using_expression,
        '[(][[:space:]]*select[[:space:]]+auth[.]uid[[:space:]]*[(][[:space:]]*[)][[:space:]]*(as[[:space:]]+uid)?[[:space:]]*[)]',
        '__AUTH_UID_INITPLAN__',
        'gi'
      );
      using_expression := regexp_replace(
        using_expression,
        '[(][[:space:]]*select[[:space:]]+auth[.]jwt[[:space:]]*[(][[:space:]]*[)][[:space:]]*(as[[:space:]]+jwt)?[[:space:]]*[)]',
        '__AUTH_JWT_INITPLAN__',
        'gi'
      );
      using_expression := regexp_replace(
        using_expression,
        'auth[.]uid[[:space:]]*[(][[:space:]]*[)]',
        '(select auth.uid())',
        'gi'
      );
      using_expression := replace(using_expression, '__AUTH_UID_INITPLAN__', '(select auth.uid())');
      using_expression := replace(using_expression, '__AUTH_JWT_INITPLAN__', '(select auth.jwt())');
      using_expression := regexp_replace(
        using_expression,
        'auth[.]jwt[[:space:]]*[(][[:space:]]*[)]',
        '(select auth.jwt())',
        'gi'
      );
      using_clause := format(' USING (%s)', using_expression);
    else
      using_clause := '';
    end if;

    if check_expression is not null then
      check_expression := regexp_replace(
        check_expression,
        '[(][[:space:]]*select[[:space:]]+auth[.]uid[[:space:]]*[(][[:space:]]*[)][[:space:]]*(as[[:space:]]+uid)?[[:space:]]*[)]',
        '__AUTH_UID_INITPLAN__',
        'gi'
      );
      check_expression := regexp_replace(
        check_expression,
        '[(][[:space:]]*select[[:space:]]+auth[.]jwt[[:space:]]*[(][[:space:]]*[)][[:space:]]*(as[[:space:]]+jwt)?[[:space:]]*[)]',
        '__AUTH_JWT_INITPLAN__',
        'gi'
      );
      check_expression := regexp_replace(
        check_expression,
        'auth[.]uid[[:space:]]*[(][[:space:]]*[)]',
        '(select auth.uid())',
        'gi'
      );
      check_expression := replace(check_expression, '__AUTH_UID_INITPLAN__', '(select auth.uid())');
      check_expression := replace(check_expression, '__AUTH_JWT_INITPLAN__', '(select auth.jwt())');
      check_expression := regexp_replace(
        check_expression,
        'auth[.]jwt[[:space:]]*[(][[:space:]]*[)]',
        '(select auth.jwt())',
        'gi'
      );
      check_clause := format(' WITH CHECK (%s)', check_expression);
    else
      check_clause := '';
    end if;

    execute format(
      'DROP POLICY %I ON %I.%I',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename
    );
    execute format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s%s%s',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename,
      lower(policy_row.permissive),
      policy_row.cmd,
      coalesce(policy_roles, 'public'),
      using_clause,
      check_clause
    );
  end loop;
end;
$hardening$;

commit;

notify pgrst, 'reload schema';
