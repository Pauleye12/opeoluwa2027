-- ============================================================================
-- Migration 005: Return active access_code and qr_token from verify_guest_rsvp_name
-- ============================================================================

DROP FUNCTION IF EXISTS public.verify_guest_rsvp_name(text);

CREATE OR REPLACE FUNCTION public.verify_guest_rsvp_name(p_full_name text)
RETURNS TABLE (
  matched boolean,
  guest_name text,
  day_invited public.day_invited_enum,
  day1_time text,
  rsvp_status public.rsvp_status_enum,
  access_code text,
  qr_token text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_clean text := trim(COALESCE(p_full_name, ''));
  v_guest record;
BEGIN
  IF v_clean = '' THEN
    RETURN QUERY SELECT
      false, NULL::text, NULL::public.day_invited_enum, NULL::text,
      NULL::public.rsvp_status_enum, NULL::text, NULL::text;
    RETURN;
  END IF;

  SELECT
    g.full_name,
    g.day_invited,
    g.day1_time,
    g.rsvp_status,
    ac.access_code,
    ac.qr_token
  INTO v_guest
  FROM public.guests g
  LEFT JOIN public.access_cards ac
    ON ac.guest_id = g.id AND ac.status = 'active'
  WHERE lower(trim(g.full_name)) = lower(v_clean)
  ORDER BY ac.issued_at DESC NULLS LAST
  LIMIT 1;

  IF v_guest IS NULL THEN
    RETURN QUERY SELECT
      false, NULL::text, NULL::public.day_invited_enum, NULL::text,
      NULL::public.rsvp_status_enum, NULL::text, NULL::text;
    RETURN;
  END IF;

  RETURN QUERY SELECT
    true,
    v_guest.full_name,
    v_guest.day_invited,
    v_guest.day1_time,
    v_guest.rsvp_status,
    v_guest.access_code,
    v_guest.qr_token;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_guest_rsvp_name(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
