-- ============================================================================
-- Migration 007: Secure RPC to update kids count on RSVP confirmation
-- Only updates confirmed guests invited for Day 2 or Both.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_guest_kids_count(
  p_full_name text,
  p_kids integer
)
RETURNS TABLE (
  updated boolean,
  kids integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_clean text := trim(COALESCE(p_full_name, ''));
  v_kids integer := GREATEST(COALESCE(p_kids, 0), 0);
  v_updated_kids integer;
BEGIN
  IF v_clean = '' THEN
    RETURN QUERY SELECT false, NULL::integer;
    RETURN;
  END IF;

  UPDATE public.guests g
  SET kids = v_kids
  WHERE lower(trim(g.full_name)) = lower(v_clean)
    AND g.day_invited IN ('Day 2', 'Both')
    AND g.rsvp_status = 'confirmed'
  RETURNING g.kids INTO v_updated_kids;

  IF v_updated_kids IS NULL THEN
    RETURN QUERY SELECT false, NULL::integer;
    RETURN;
  END IF;

  RETURN QUERY SELECT true, v_updated_kids;
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_guest_kids_count(text, integer) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
