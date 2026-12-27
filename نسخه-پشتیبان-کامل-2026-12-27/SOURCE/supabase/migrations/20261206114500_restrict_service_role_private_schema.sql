-- Keep the private MAVIS schema inaccessible to service_role directly.
-- The narrowly scoped public writer runs as its trusted migration owner and is
-- executable only by the server-side service_role key.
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
SECURITY DEFINER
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
      ELSE LEAST(current_counter.request_count + 1, 4)
    END,
    expires_at = v_now + interval '1 day'
  RETURNING request_count, window_started_at
  INTO v_count, v_window_started_at;

  IF v_count > 3 THEN
    v_retry_after := GREATEST(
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

REVOKE ALL ON SCHEMA mavis_private FROM service_role;
REVOKE ALL ON TABLE
  mavis_private.client_intake_requests,
  mavis_private.client_intake_rate_limits
FROM service_role;
