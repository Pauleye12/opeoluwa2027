-- ============================================================================
-- Migration 006: Generate 5-character access codes without 'OPE-' prefix
-- ============================================================================

CREATE OR REPLACE FUNCTION private.generate_access_code()
RETURNS text
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  raw_hex text;
  code text;
  i integer;
  idx integer;
BEGIN
  LOOP
    code := '';
    raw_hex := md5(gen_random_uuid()::text || clock_timestamp()::text);
    FOR i IN 1..5 LOOP
      idx := (get_byte(decode(raw_hex, 'hex'), (i - 1) % 16) % length(chars)) + 1;
      code := code || substr(chars, idx, 1);
    END LOOP;

    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.access_cards WHERE upper(access_code) = code
    );
  END LOOP;

  RETURN code;
END;
$$;
