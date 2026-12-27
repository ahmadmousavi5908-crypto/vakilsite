BEGIN;

SELECT plan(16);

SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'mavis_private.client_intake_requests'::regclass),
  'Client intake requests table has RLS enabled'
);

SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'mavis_private.client_intake_rate_limits'::regclass),
  'Client intake rate-limit table has RLS enabled'
);

SELECT ok(
  NOT has_table_privilege('anon', 'mavis_private.client_intake_requests', 'SELECT')
    AND NOT has_table_privilege('anon', 'mavis_private.client_intake_rate_limits', 'SELECT')
    AND NOT has_table_privilege('anon', 'mavis_private.client_intake_requests', 'DELETE'),
  'Anonymous role has no direct access to private intake tables'
);

SELECT ok(
  has_table_privilege('authenticated', 'mavis_private.client_intake_requests', 'SELECT')
    AND has_table_privilege('authenticated', 'mavis_private.client_intake_requests', 'DELETE')
    AND NOT has_table_privilege('authenticated', 'mavis_private.client_intake_requests', 'INSERT')
    AND NOT has_table_privilege('authenticated', 'mavis_private.client_intake_requests', 'UPDATE')
    AND NOT has_table_privilege('authenticated', 'mavis_private.client_intake_rate_limits', 'SELECT'),
  'Authenticated role receives only RLS-governed admin read/delete access'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'mavis_private'
      AND tablename = 'client_intake_requests'
      AND policyname = 'client_intake_admin_read'
      AND cmd = 'SELECT'
      AND position('is_site_admin' IN qual) > 0
  ),
  'Private intake read policy requires site-admin role'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'mavis_private'
      AND tablename = 'client_intake_requests'
      AND policyname = 'client_intake_admin_delete'
      AND cmd = 'DELETE'
      AND position('is_site_admin' IN qual) > 0
  ),
  'Private intake delete policy requires site-admin role'
);

SELECT ok(
  NOT has_schema_privilege('service_role', 'mavis_private', 'USAGE'),
  'Server role cannot use the private MAVIS schema directly'
);

SELECT ok(
  NOT has_table_privilege('service_role', 'mavis_private.client_intake_requests', 'SELECT')
    AND NOT has_table_privilege('service_role', 'mavis_private.client_intake_requests', 'INSERT')
    AND NOT has_table_privilege('service_role', 'mavis_private.client_intake_requests', 'DELETE'),
  'Server role has no direct access to the intake requests table'
);

SELECT ok(
  NOT has_table_privilege('service_role', 'mavis_private.client_intake_rate_limits', 'SELECT')
    AND NOT has_table_privilege('service_role', 'mavis_private.client_intake_rate_limits', 'INSERT')
    AND NOT has_table_privilege('service_role', 'mavis_private.client_intake_rate_limits', 'UPDATE'),
  'Server role has no direct access to the rate-limit table'
);

SELECT ok(
  NOT has_function_privilege('anon', 'public.submit_public_client_intake(text,text,text,text,boolean,text,text)', 'EXECUTE')
    AND NOT has_function_privilege('authenticated', 'public.submit_public_client_intake(text,text,text,text,boolean,text,text)', 'EXECUTE')
    AND has_function_privilege('service_role', 'public.submit_public_client_intake(text,text,text,text,boolean,text,text)', 'EXECUTE'),
  'Only the server role can execute the intake writer'
);

SELECT ok(
  (SELECT prosecdef FROM pg_proc WHERE oid = 'public.submit_public_client_intake(text,text,text,text,boolean,text,text)'::regprocedure)
    AND COALESCE((SELECT proconfig FROM pg_proc WHERE oid = 'public.submit_public_client_intake(text,text,text,text,boolean,text,text)'::regprocedure), ARRAY[]::text[]) @> ARRAY['search_path=""'],
  'The narrowly scoped writer is SECURITY DEFINER with a pinned empty search_path'
);

SELECT ok(
  NOT (SELECT prosecdef FROM pg_proc WHERE oid = 'public.get_client_intake_requests(integer)'::regprocedure)
    AND has_function_privilege('authenticated', 'public.get_client_intake_requests(integer)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.get_client_intake_requests(integer)', 'EXECUTE')
    AND position('is_site_admin' IN pg_get_functiondef('public.get_client_intake_requests(integer)'::regprocedure)) > 0,
  'Admin read RPC is invoker-security and explicitly checks the admin role'
);

SELECT ok(
  NOT (SELECT prosecdef FROM pg_proc WHERE oid = 'public.delete_client_intake_request(uuid)'::regprocedure)
    AND has_function_privilege('authenticated', 'public.delete_client_intake_request(uuid)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.delete_client_intake_request(uuid)', 'EXECUTE')
    AND position('is_site_admin' IN pg_get_functiondef('public.delete_client_intake_request(uuid)'::regprocedure)) > 0,
  'Admin delete RPC is invoker-security and explicitly checks the admin role'
);

SELECT ok(
  NOT (SELECT prosecdef FROM pg_proc WHERE oid = 'public.consume_mavis_editorial_ai_limit()'::regprocedure)
    AND NOT (SELECT prosecdef FROM pg_proc WHERE oid = 'public.consume_mavis_source_discovery_limit()'::regprocedure)
    AND has_function_privilege('authenticated', 'mavis_private.consume_editorial_ai_limit()', 'EXECUTE')
    AND has_function_privilege('authenticated', 'mavis_private.consume_source_discovery_limit()', 'EXECUTE'),
  'Rate-limit wrappers are invoker-security and delegate to guarded private functions'
);

SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'mavis_private'
      AND table_name = 'client_intake_requests'
      AND column_name IN ('case_details', 'summary', 'documents', 'file_url', 'reference_number')
  ),
  'The intake table has no case narrative or document fields'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM cron.job
    WHERE jobname = 'mavis-client-intake-retention-90d'
      AND schedule = '0 * * * *'
  ),
  'Hourly Cron retention job is scheduled'
);

SELECT * FROM finish();

ROLLBACK;
