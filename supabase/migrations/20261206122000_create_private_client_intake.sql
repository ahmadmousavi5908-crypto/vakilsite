-- Store only the five owner-approved intake fields plus consent/retention metadata.
-- No case narrative, documents, file references, or third-party details are accepted.
CREATE SCHEMA IF NOT EXISTS mavis_private;

CREATE TABLE IF NOT EXISTS mavis_private.client_intake_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 80 AND name !~ '[[:cntrl:]]'),
  phone text NOT NULL CHECK (phone ~ '^\+?[0-9]{8,15}$'),
  legal_area text NOT NULL CHECK (legal_area IN (
    'criminal-law',
    'family-law',
    'property-law',
    'contracts-and-obligations',
    'claims-and-enforcement',
    'registration-law',
    'labor-social-security',
    'administrative-law',
    'tax-law',
    'insurance-liability',
    'commercial-law',
    'inheritance-estate',
    'legal-consultation'
  )),
  city text NOT NULL CHECK (char_length(btrim(city)) BETWEEN 2 AND 80 AND city !~ '[[:cntrl:]]'),
  consent_at timestamptz NOT NULL DEFAULT now(),
  consent_version text NOT NULL CHECK (consent_version = '2026-12-06'),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '90 days')
);

CREATE INDEX IF NOT EXISTS client_intake_requests_created_at_idx
  ON mavis_private.client_intake_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS client_intake_requests_expires_at_idx
  ON mavis_private.client_intake_requests (expires_at);

CREATE TABLE IF NOT EXISTS mavis_private.client_intake_rate_limits (
  ip_hash text PRIMARY KEY CHECK (ip_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz NOT NULL,
  request_count integer NOT NULL CHECK (request_count BETWEEN 1 AND 4),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS client_intake_rate_limits_expires_at_idx
  ON mavis_private.client_intake_rate_limits (expires_at);

ALTER TABLE mavis_private.client_intake_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE mavis_private.client_intake_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON SCHEMA mavis_private FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA mavis_private TO service_role;

REVOKE ALL ON TABLE
  mavis_private.client_intake_requests,
  mavis_private.client_intake_rate_limits
FROM PUBLIC, anon, authenticated, service_role;

GRANT INSERT ON TABLE mavis_private.client_intake_requests TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE mavis_private.client_intake_rate_limits TO service_role;

COMMENT ON TABLE mavis_private.client_intake_requests IS
  'Minimal consent-based contact requests. No case narrative or documents. Automatically deleted after 90 days.';
COMMENT ON TABLE mavis_private.client_intake_rate_limits IS
  'Short-lived SHA-256 IP hashes used only for intake rate limiting; no raw IP addresses.';

CREATE OR REPLACE FUNCTION public.submit_public_client_intake(
  p_name text,
  p_phone text,
  p_legal_area text,
  p_city text,
  p_consent boolean,
  p_consent_version text,
  p_ip_hash text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_count integer;
  v_window_started_at timestamptz;
  v_retry_after integer;
BEGIN
  IF p_consent IS DISTINCT FROM true
    OR p_consent_version IS DISTINCT FROM '2026-12-06'
    OR p_ip_hash !~ '^[0-9a-f]{64}$'
    OR pg_catalog.char_length(pg_catalog.btrim(p_name)) NOT BETWEEN 2 AND 80
    OR p_name ~ '[[:cntrl:]]'
    OR p_phone !~ '^\+?[0-9]{8,15}$'
    OR p_legal_area NOT IN (
      'criminal-law','family-law','property-law','contracts-and-obligations',
      'claims-and-enforcement','registration-law','labor-social-security',
      'administrative-law','tax-law','insurance-liability','commercial-law',
      'inheritance-estate','legal-consultation'
    )
    OR pg_catalog.char_length(pg_catalog.btrim(p_city)) NOT BETWEEN 2 AND 80
    OR p_city ~ '[[:cntrl:]]'
  THEN
    RAISE EXCEPTION 'Invalid client intake payload' USING ERRCODE = '22023';
  END IF;

  INSERT INTO mavis_private.client_intake_rate_limits AS current_counter
    (ip_hash, window_started_at, request_count, expires_at)
  VALUES
    (p_ip_hash, v_now, 1, v_now + interval '1 day')
  ON CONFLICT (ip_hash) DO UPDATE
  SET
    window_started_at = CASE
      WHEN current_counter.window_started_at <= v_now - interval '15 minutes'
      THEN v_now
      ELSE current_counter.window_started_at
    END,
    request_count = CASE
      WHEN current_counter.window_started_at <= v_now - interval '15 minutes'
      THEN 1
      ELSE pg_catalog.least(current_counter.request_count + 1, 4)
    END,
    expires_at = v_now + interval '1 day'
  RETURNING request_count, window_started_at
  INTO v_count, v_window_started_at;

  IF v_count > 3 THEN
    v_retry_after := pg_catalog.greatest(
      1,
      pg_catalog.ceil(extract(epoch FROM (v_window_started_at + interval '15 minutes' - v_now)))::integer
    );
    RETURN pg_catalog.jsonb_build_object(
      'accepted', false,
      'retry_after_seconds', v_retry_after
    );
  END IF;

  INSERT INTO mavis_private.client_intake_requests
    (name, phone, legal_area, city, consent_version)
  VALUES
    (pg_catalog.btrim(p_name), p_phone, p_legal_area, pg_catalog.btrim(p_city), p_consent_version);

  RETURN pg_catalog.jsonb_build_object('accepted', true);
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_public_client_intake(text, text, text, text, boolean, text, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_public_client_intake(text, text, text, text, boolean, text, text)
  TO service_role;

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
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_limit integer := pg_catalog.least(pg_catalog.greatest(pg_catalog.coalesce(p_limit, 50), 1), 100);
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
SECURITY DEFINER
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

CREATE OR REPLACE FUNCTION mavis_private.cleanup_expired_client_intake()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_deleted_requests integer;
  v_deleted_limits integer;
BEGIN
  DELETE FROM mavis_private.client_intake_requests
  WHERE expires_at <= pg_catalog.clock_timestamp();
  GET DIAGNOSTICS v_deleted_requests = ROW_COUNT;

  DELETE FROM mavis_private.client_intake_rate_limits
  WHERE expires_at <= pg_catalog.clock_timestamp();
  GET DIAGNOSTICS v_deleted_limits = ROW_COUNT;

  RETURN v_deleted_requests + v_deleted_limits;
END;
$function$;

REVOKE ALL ON FUNCTION mavis_private.cleanup_expired_client_intake()
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION mavis_private.cleanup_expired_client_intake()
  TO postgres;

-- Supabase Cron runs the expiry cleanup daily; the table's expires_at values
-- ensure the retention policy is explicit even between scheduled runs.
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

SELECT cron.schedule(
  'mavis-client-intake-retention-90d',
  '0 2 * * *',
  'SELECT mavis_private.cleanup_expired_client_intake();'
);
