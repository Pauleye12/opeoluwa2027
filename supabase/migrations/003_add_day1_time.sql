-- ============================================================================
-- Migration 003: Add day1_time column to guests and update RPCs
-- ============================================================================

ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS day1_time text;

-- Drop old create_guest_with_card signature so we can add p_day1_time cleanly
DROP FUNCTION IF EXISTS public.create_guest_with_card(
  text,
  public.day_invited_enum,
  public.rsvp_status_enum,
  text,
  text,
  text,
  integer,
  text,
  text
);

CREATE OR REPLACE FUNCTION public.create_guest_with_card(
  p_full_name text,
  p_day_invited public.day_invited_enum DEFAULT 'Both',
  p_rsvp_status public.rsvp_status_enum DEFAULT 'pending',
  p_email text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_table_assignment text DEFAULT NULL,
  p_party_size integer DEFAULT 1,
  p_dietary_notes text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_day1_time text DEFAULT NULL
)
RETURNS TABLE (
  guest_id uuid,
  access_card_id uuid,
  access_code text,
  qr_token text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_guest_id uuid;
  v_card_id uuid;
  v_code text;
  v_token text;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin privileges required';
  END IF;

  INSERT INTO public.guests (
    full_name, day_invited, day1_time, rsvp_status, email, phone,
    table_assignment, party_size, dietary_notes, notes
  )
  VALUES (
    trim(p_full_name),
    p_day_invited,
    CASE WHEN p_day_invited = 'Day 1' THEN nullif(trim(p_day1_time), '') ELSE NULL END,
    p_rsvp_status,
    nullif(trim(p_email), ''),
    nullif(trim(p_phone), ''),
    nullif(trim(p_table_assignment), ''),
    GREATEST(COALESCE(p_party_size, 1), 1),
    nullif(trim(p_dietary_notes), ''),
    nullif(trim(p_notes), '')
  )
  RETURNING id INTO v_guest_id;

  v_code := private.generate_access_code();
  v_token := private.generate_qr_token();

  INSERT INTO public.access_cards (guest_id, access_code, qr_token, status, issued_by)
  VALUES (v_guest_id, v_code, v_token, 'active', (SELECT auth.uid()))
  RETURNING id INTO v_card_id;

  RETURN QUERY SELECT v_guest_id, v_card_id, v_code, v_token;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_guest_with_card(
  text, public.day_invited_enum, public.rsvp_status_enum, text, text, text, integer, text, text, text
) TO authenticated;

-- Update lookup_access_card to return day1_time
DROP FUNCTION IF EXISTS public.lookup_access_card(text, text);

CREATE OR REPLACE FUNCTION public.lookup_access_card(
  p_query text,
  p_event_day text DEFAULT NULL
)
RETURNS TABLE (
  found boolean,
  guest_id uuid,
  full_name text,
  day_invited public.day_invited_enum,
  day1_time text,
  table_assignment text,
  party_size integer,
  rsvp_status public.rsvp_status_enum,
  access_card_id uuid,
  access_code text,
  card_status public.access_card_status_enum,
  active_event_day text,
  already_checked_in boolean,
  checked_in_at timestamptz,
  checked_in_by_name text,
  eligible boolean,
  status_reason text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_clean text := trim(COALESCE(p_query, ''));
  v_event_day text;
  v_require_rsvp boolean;
  v_card record;
  v_checkin record;
BEGIN
  IF NOT private.is_active_staff() THEN
    RAISE EXCEPTION 'Forbidden: Active staff account required';
  END IF;

  SELECT
    COALESCE(p_event_day, s.active_event_day),
    s.require_confirmed_rsvp
  INTO v_event_day, v_require_rsvp
  FROM public.system_settings s
  WHERE s.id = 1;

  IF v_clean = '' THEN
    RETURN QUERY SELECT
      false, NULL::uuid, NULL::text, NULL::public.day_invited_enum, NULL::text, NULL::text,
      NULL::integer, NULL::public.rsvp_status_enum, NULL::uuid, NULL::text,
      NULL::public.access_card_status_enum, v_event_day, false, NULL::timestamptz,
      NULL::text, false, 'Please enter an access code or scan a QR code';
    RETURN;
  END IF;

  SELECT
    ac.id AS card_id,
    ac.access_code,
    ac.status AS card_status,
    g.id AS guest_id,
    g.full_name,
    g.day_invited,
    g.day1_time,
    g.table_assignment,
    g.party_size,
    g.rsvp_status
  INTO v_card
  FROM public.access_cards ac
  JOIN public.guests g ON g.id = ac.guest_id
  WHERE ac.qr_token = v_clean
     OR upper(ac.access_code) = upper(v_clean)
  ORDER BY ac.issued_at DESC
  LIMIT 1;

  IF v_card IS NULL THEN
    RETURN QUERY SELECT
      false, NULL::uuid, NULL::text, NULL::public.day_invited_enum, NULL::text, NULL::text,
      NULL::integer, NULL::public.rsvp_status_enum, NULL::uuid, NULL::text,
      NULL::public.access_card_status_enum, v_event_day, false, NULL::timestamptz,
      NULL::text, false, 'No matching access card found';
    RETURN;
  END IF;

  SELECT
    ci.checked_in_at,
    sp.full_name AS usher_name
  INTO v_checkin
  FROM public.check_ins ci
  LEFT JOIN public.staff_profiles sp ON sp.id = ci.checked_in_by
  WHERE ci.guest_id = v_card.guest_id
    AND ci.event_day = v_event_day
  LIMIT 1;

  IF v_card.card_status = 'revoked' THEN
    RETURN QUERY SELECT
      true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.day1_time, v_card.table_assignment,
      v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
      v_card.card_status, v_event_day, (v_checkin IS NOT NULL), v_checkin.checked_in_at,
      v_checkin.usher_name, false, 'This access card has been revoked';
    RETURN;
  END IF;

  IF v_checkin IS NOT NULL THEN
    RETURN QUERY SELECT
      true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.day1_time, v_card.table_assignment,
      v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
      v_card.card_status, v_event_day, true, v_checkin.checked_in_at,
      v_checkin.usher_name, false, 'Guest is already checked in for ' || v_event_day;
    RETURN;
  END IF;

  IF v_card.day_invited <> 'Both' AND v_card.day_invited::text <> v_event_day THEN
    RETURN QUERY SELECT
      true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.day1_time, v_card.table_assignment,
      v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
      v_card.card_status, v_event_day, false, NULL::timestamptz,
      NULL::text, false, 'Guest is invited for ' || v_card.day_invited::text || ' only';
    RETURN;
  END IF;

  IF v_require_rsvp AND v_card.rsvp_status <> 'confirmed' THEN
    RETURN QUERY SELECT
      true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.day1_time, v_card.table_assignment,
      v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
      v_card.card_status, v_event_day, false, NULL::timestamptz,
      NULL::text, false, 'RSVP status is ' || v_card.rsvp_status::text || ' (confirmed RSVP required)';
    RETURN;
  END IF;

  RETURN QUERY SELECT
    true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.day1_time, v_card.table_assignment,
    v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
    v_card.card_status, v_event_day, false, NULL::timestamptz,
    NULL::text, true, 'Verified & eligible for ' || v_event_day;
END;
$$;

GRANT EXECUTE ON FUNCTION public.lookup_access_card(text, text) TO authenticated;

-- Update verify_guest_rsvp_name to also return day1_time
DROP FUNCTION IF EXISTS public.verify_guest_rsvp_name(text);

CREATE OR REPLACE FUNCTION public.verify_guest_rsvp_name(p_full_name text)
RETURNS TABLE (
  matched boolean,
  guest_name text,
  day_invited public.day_invited_enum,
  day1_time text,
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
    RETURN QUERY SELECT false, NULL::text, NULL::public.day_invited_enum, NULL::text, NULL::public.rsvp_status_enum;
    RETURN;
  END IF;

  SELECT g.full_name, g.day_invited, g.day1_time, g.rsvp_status
  INTO v_guest
  FROM public.guests g
  WHERE lower(trim(g.full_name)) = lower(v_clean)
  LIMIT 1;

  IF v_guest IS NULL THEN
    RETURN QUERY SELECT false, NULL::text, NULL::public.day_invited_enum, NULL::text, NULL::public.rsvp_status_enum;
    RETURN;
  END IF;

  RETURN QUERY SELECT true, v_guest.full_name, v_guest.day_invited, v_guest.day1_time, v_guest.rsvp_status;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_guest_rsvp_name(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
