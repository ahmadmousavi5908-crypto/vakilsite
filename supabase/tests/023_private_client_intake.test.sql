BEGIN;

SELECT plan(11);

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
    AND NOT has_table_privilege('authenticated', 'mavis_private.client_intake_requests', 'SELECT')
    AND NOT has_table_privilege('anon', 'mavis_private.client_intake_rate_limits', 'SELECT')
    AND NOT has_table_privilege('authenticated', 'mavis_private.client_intake_rate_limits', 'SELECT'),
  'Anonymous and authenticated roles cannot read private intake tables'
);

SELECT ok(
  has_table_privilege('service_role', 'mavis_private.client_intake_requests', 'INSERT')
    AND NOT has_table_privilege('service_role', 'mavis_private.client_intake_requests', 'SELECT'),
  'Server role can insert intake requests but cannot read them directly'
);

SELECT ok(
  has_table_privilege('service_role', 'mavis_private.client_intake_rate_limits', 'SELECT')
    AND has_table_privilege('service_role', 'mavis_private.client_intake_rate_limits', 'INSERT')
    AND has_table_privilege('service_role', 'mavis_private.client_intake_rate_limits', 'UPDATE'),
  'Server role has only the required rate-limit table capabilities'
);

SELECT ok(
  NOT has_function_privilege('anon', 'public.submit_public_client_intake(text,text,text,text,boolean,text,text)', 'EXECUTE')
    AND NOT has_function_privilege('authenticated', 'public.submit_public_client_intake(text,text,text,text,boolean,text,text)', 'EXECUTE')
    AND has_function_privilege('service_role', 'public.submit_public_client_intake(text,text,text,text,boolean,text,text)', 'EXECUTE'),
  'Only the server role can execute the public intake writer'
);

SELECT ok(
  NOT (SELECT prosecdef FROM pg_proc WHERE oid = 'public.submit_public_client_intake(text,text,text,text,boolean,text,text)'::regprocedure),
  'The intake writer runs as invoker, not definer'
);

SELECT ok(
  (SELECT prosecdef FROM pg_proc WHERE oid = 'public.get_client_intake_requests(integer)'::regprocedure)
    AND has_function_privilege('authenticated', 'public.get_client_intake_requests(integer)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.get_client_intake_requests(integer)', 'EXECUTE')
    AND position('is_site_admin' IN pg_get_functiondef('public.get_client_intake_requests(integer)'::regprocedure)) > 0,
  'Only authenticated administrators can read requests through a guarded function'
);

SELECT ok(
  (SELECT prosecdef FROM pg_proc WHERE oid = 'public.delete_client_intake_request(uuid)'::regprocedure)
    AND has_function_privilege('authenticated', 'public.delete_client_intake_request(uuid)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.delete_client_intake_request(uuid)', 'EXECUTE')
    AND position('is_site_admin' IN pg_get_functiondef('public.delete_client_intake_request(uuid)'::regprocedure)) > 0,
  'Only authenticated administrators can delete a request through a guarded function'
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'mavis_private'
      AND table_name = 'client_intake_requests'
      AND column_name IN ('case_details', 'summary', 'documents', 'file_url', 'reference_number')
  ),
  'The intake table has no case narrative or document fields'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM cron.job
    WHERE jobname = 'mavis-client-intake-retention-90d'
      AND command = 'SELECT mavis_private.cleanup_expired_client_intake();'
  ),
  'A daily scheduled job deletes expired requests and rate-limit hashes'
);

SELECT * FROM finish();

ROLLBACK;
