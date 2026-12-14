-- Allow invited guests to confirm or decline their RSVP by exact full name.
-- The function returns the same guest details used by the public RSVP page,
-- while keeping direct anonymous table updates disabled.
DROP FUNCTION IF EXISTS public.respond_to_guest_rsvp(text, public.rsvp_status_enum);

CREATE OR REPLACE FUNCTION public.respond_to_guest_rsvp(
  p_full_name text,
  p_rsvp_status public.rsvp_status_enum
)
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
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_clean text := trim(COALESCE(p_full_name, ''));
  v_guest_id uuid;
BEGIN
  IF v_clean = '' OR p_rsvp_status NOT IN ('confirmed', 'declined') THEN
    RETURN QUERY SELECT
      false, NULL::text, NULL::public.day_invited_enum, NULL::text,
      NULL::public.rsvp_status_enum, NULL::text, NULL::text;
    RETURN;
  END IF;

  SELECT g.id INTO v_guest_id
  FROM public.guests AS g
  WHERE lower(trim(g.full_name)) = lower(v_clean)
  ORDER BY g.created_at, g.id
  LIMIT 1;

  IF v_guest_id IS NULL THEN
    RETURN QUERY SELECT
      false, NULL::text, NULL::public.day_invited_enum, NULL::text,
      NULL::public.rsvp_status_enum, NULL::text, NULL::text;
    RETURN;
  END IF;

  UPDATE public.guests AS g
  SET rsvp_status = p_rsvp_status,
      updated_at = now()
  WHERE g.id = v_guest_id;

  RETURN QUERY
  SELECT
    true,
    g.full_name,
    g.day_invited,
    g.day1_time,
    g.rsvp_status,
    ac.access_code,
    ac.qr_token
  FROM public.guests AS g
  LEFT JOIN public.access_cards AS ac
    ON ac.guest_id = g.id AND ac.status = 'active'
  WHERE g.id = v_guest_id
  ORDER BY ac.issued_at DESC NULLS LAST
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.respond_to_guest_rsvp(text, public.rsvp_status_enum) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.respond_to_guest_rsvp(text, public.rsvp_status_enum) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
