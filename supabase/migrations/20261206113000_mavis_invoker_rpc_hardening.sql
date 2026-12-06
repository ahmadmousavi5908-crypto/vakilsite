-- Prefer invoker-security RPCs with explicit RLS policies for admin intake access.
-- The private schema remains unexposed through the Supabase Data API.
GRANT USAGE ON SCHEMA mavis_private TO authenticated;
GRANT SELECT, DELETE ON TABLE mavis_private.client_intake_requests TO authenticated;

CREATE POLICY client_intake_admin_read
  ON mavis_private.client_intake_requests
  FOR SELECT
  TO authenticated
  USING (public.is_site_admin());

CREATE POLICY client_intake_admin_delete
  ON mavis_private.client_intake_requests
  FOR DELETE
  TO authenticated
  USING (public.is_site_admin());

CREATE OR REPLACE FUNCTION public.get_client_intake_requests(p_limit integer DEFAULT 50)
RETURNS TABLE (
  id uuid,
  name text,
  phone text,
  legal_area text,
  city text,
  consent_at timestamptz,
  consent_version text,
  created_at timestamptz,
  expires_at timestamptz
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_site_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT request.id, request.name, request.phone, request.legal_area, request.city,
         request.consent_at, request.consent_version, request.created_at, request.expires_at
  FROM mavis_private.client_intake_requests AS request
  ORDER BY request.created_at DESC
  LIMIT v_limit;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_client_intake_requests(integer)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_client_intake_requests(integer)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_client_intake_request(p_request_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_site_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  DELETE FROM mavis_private.client_intake_requests
  WHERE id = p_request_id;

  RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION public.delete_client_intake_request(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_client_intake_request(uuid)
  TO authenticated;

-- The public wrappers only delegate to private SECURITY DEFINER functions,
-- which perform their own is_site_admin() check. Keep the wrappers invoker-security.
GRANT EXECUTE ON FUNCTION mavis_private.consume_editorial_ai_limit() TO authenticated;
GRANT EXECUTE ON FUNCTION mavis_private.consume_source_discovery_limit() TO authenticated;

CREATE OR REPLACE FUNCTION public.consume_mavis_editorial_ai_limit()
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $function$
  SELECT pg_catalog.jsonb_build_object(
    'allowed', rate_limit.allowed,
    'remaining', rate_limit.remaining,
    'retry_after_seconds', rate_limit.retry_after_seconds
  )
  FROM mavis_private.consume_editorial_ai_limit() AS rate_limit;
$function$;

CREATE OR REPLACE FUNCTION public.consume_mavis_source_discovery_limit()
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $function$
  SELECT pg_catalog.jsonb_build_object(
    'allowed', rate_limit.allowed,
    'retry_after_seconds', rate_limit.retry_after_seconds
  )
  FROM mavis_private.consume_source_discovery_limit() AS rate_limit;
$function$;
