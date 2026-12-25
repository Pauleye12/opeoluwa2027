-- ============================================================================
-- Migration 008: Allow day1_time to be stored for both 'Day 1' and 'Both'
-- ============================================================================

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
    CASE WHEN p_day_invited IN ('Day 1', 'Both') THEN nullif(trim(p_day1_time), '') ELSE NULL END,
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
