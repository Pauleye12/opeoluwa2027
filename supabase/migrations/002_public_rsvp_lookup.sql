-- ============================================================================
-- Migration 002: Public RSVP Name Verification RPC
-- Allows unauthenticated wedding guests on the home page to verify their
-- exact full name without exposing the guests table to public SELECT.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.verify_guest_rsvp_name(p_full_name text)
RETURNS TABLE (
  matched boolean,
  guest_name text,
  day_invited public.day_invited_enum,
  rsvp_status public.rsvp_status_enum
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
    RETURN QUERY SELECT false, NULL::text, NULL::public.day_invited_enum, NULL::public.rsvp_status_enum;
    RETURN;
  END IF;

  SELECT g.full_name, g.day_invited, g.rsvp_status
  INTO v_guest
  FROM public.guests g
  WHERE lower(trim(g.full_name)) = lower(v_clean)
  LIMIT 1;

  IF v_guest IS NULL THEN
    RETURN QUERY SELECT false, NULL::text, NULL::public.day_invited_enum, NULL::public.rsvp_status_enum;
    RETURN;
  END IF;

  RETURN QUERY SELECT true, v_guest.full_name, v_guest.day_invited, v_guest.rsvp_status;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_guest_rsvp_name(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
