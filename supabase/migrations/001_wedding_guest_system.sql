-- ============================================================================
-- Ope 2027 Wedding Guest Management & Check-In System
-- Supabase Migration: Schema, RLS Policies, and Secure RPC Functions
-- ============================================================================

-- 1. Private schema for internal authorization helpers (not exposed via Data API)
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;

-- 2. Enums
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'usher');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.day_invited_enum AS ENUM ('Day 1', 'Day 2', 'Both');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.rsvp_status_enum AS ENUM ('pending', 'confirmed', 'declined');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.access_card_status_enum AS ENUM ('active', 'revoked');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. Tables

-- Staff profiles (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role public.app_role NOT NULL DEFAULT 'usher',
  is_active boolean NOT NULL DEFAULT true,
  can_view_activity boolean NOT NULL DEFAULT true,
  assigned_gate text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Wedding guests (sensitive contact details are strictly admin-only via RLS)
CREATE TABLE IF NOT EXISTS public.guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  day_invited public.day_invited_enum NOT NULL DEFAULT 'Both',
  email text,
  phone text,
  table_assignment text,
  party_size integer NOT NULL DEFAULT 1 CHECK (party_size >= 1),
  rsvp_status public.rsvp_status_enum NOT NULL DEFAULT 'pending',
  dietary_notes text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Access cards (tickets containing QR token + manual access code)
CREATE TABLE IF NOT EXISTS public.access_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id uuid NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  access_code text NOT NULL UNIQUE,
  qr_token text NOT NULL UNIQUE,
  status public.access_card_status_enum NOT NULL DEFAULT 'active',
  issued_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_reason text,
  issued_by uuid REFERENCES auth.users(id)
);

-- At most one active access card per guest
CREATE UNIQUE INDEX IF NOT EXISTS idx_access_cards_one_active_per_guest
  ON public.access_cards (guest_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_access_cards_code_upper
  ON public.access_cards (upper(access_code));

CREATE INDEX IF NOT EXISTS idx_access_cards_qr_token
  ON public.access_cards (qr_token);

-- Check-in records
CREATE TABLE IF NOT EXISTS public.check_ins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id uuid NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  access_card_id uuid NOT NULL REFERENCES public.access_cards(id) ON DELETE RESTRICT,
  event_day text NOT NULL CHECK (event_day IN ('Day 1', 'Day 2')),
  checked_in_at timestamptz NOT NULL DEFAULT now(),
  checked_in_by uuid NOT NULL REFERENCES auth.users(id),
  method text NOT NULL CHECK (method IN ('qr', 'access_code', 'manual')),
  gate text,
  CONSTRAINT uq_check_ins_guest_day UNIQUE (guest_id, event_day)
);

CREATE INDEX IF NOT EXISTS idx_check_ins_checked_in_at
  ON public.check_ins (checked_in_at DESC);

-- Singleton system settings
CREATE TABLE IF NOT EXISTS public.system_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  wedding_title text NOT NULL DEFAULT 'Ope 2027',
  active_event_day text NOT NULL DEFAULT 'Day 1' CHECK (active_event_day IN ('Day 1', 'Day 2')),
  day_1_label text NOT NULL DEFAULT 'Day 1 — Traditional Engagement',
  day_2_label text NOT NULL DEFAULT 'Day 2 — White Wedding & Reception',
  require_confirmed_rsvp boolean NOT NULL DEFAULT false,
  allow_usher_activity_feed boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

INSERT INTO public.system_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 4. Updated-at trigger
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_staff_profiles_updated_at ON public.staff_profiles;
CREATE TRIGGER trg_staff_profiles_updated_at
  BEFORE UPDATE ON public.staff_profiles
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_guests_updated_at ON public.guests;
CREATE TRIGGER trg_guests_updated_at
  BEFORE UPDATE ON public.guests
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_system_settings_updated_at ON public.system_settings;
CREATE TRIGGER trg_system_settings_updated_at
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 5. Internal Authorization Helpers (in private schema)
CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'admin'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION private.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_profiles
    WHERE id = (SELECT auth.uid())
      AND is_active = true
  );
$$;

-- Helper to generate human-friendly unambiguous access codes (e.g. OPE-7K9M-2P4X)
CREATE OR REPLACE FUNCTION private.generate_access_code()
RETURNS text
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  raw_hex text;
  code text := 'OPE-';
  i integer;
  idx integer;
BEGIN
  raw_hex := md5(gen_random_uuid()::text || clock_timestamp()::text);
  FOR i IN 1..8 LOOP
    idx := (get_byte(decode(raw_hex, 'hex'), (i - 1) % 16) % length(chars)) + 1;
    code := code || substr(chars, idx, 1);
    IF i = 4 THEN
      code := code || '-';
    END IF;
  END LOOP;
  RETURN code;
END;
$$;

-- Helper to generate opaque QR token
CREATE OR REPLACE FUNCTION private.generate_qr_token()
RETURNS text
LANGUAGE sql
SET search_path = ''
AS $$
  SELECT 'ope27_' || replace(gen_random_uuid()::text, '-', '');
$$;

-- 6. Enable Row Level Security on all public tables
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies

-- staff_profiles: Users can read their own profile; Admins can read/manage all
DROP POLICY IF EXISTS "Staff can read own profile" ON public.staff_profiles;
CREATE POLICY "Staff can read own profile"
  ON public.staff_profiles FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()) OR private.is_admin());

DROP POLICY IF EXISTS "Admins can insert staff profiles" ON public.staff_profiles;
CREATE POLICY "Admins can insert staff profiles"
  ON public.staff_profiles FOR INSERT
  TO authenticated
  WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "Admins can update staff profiles" ON public.staff_profiles;
CREATE POLICY "Admins can update staff profiles"
  ON public.staff_profiles FOR UPDATE
  TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "Admins can delete staff profiles" ON public.staff_profiles;
CREATE POLICY "Admins can delete staff profiles"
  ON public.staff_profiles FOR DELETE
  TO authenticated
  USING (private.is_admin());

-- guests: Strictly Admin-only! Ushers cannot query guests directly.
DROP POLICY IF EXISTS "Admins can select guests" ON public.guests;
CREATE POLICY "Admins can select guests"
  ON public.guests FOR SELECT
  TO authenticated
  USING (private.is_admin());

DROP POLICY IF EXISTS "Admins can insert guests" ON public.guests;
CREATE POLICY "Admins can insert guests"
  ON public.guests FOR INSERT
  TO authenticated
  WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "Admins can update guests" ON public.guests;
CREATE POLICY "Admins can update guests"
  ON public.guests FOR UPDATE
  TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "Admins can delete guests" ON public.guests;
CREATE POLICY "Admins can delete guests"
  ON public.guests FOR DELETE
  TO authenticated
  USING (private.is_admin());

-- access_cards: Strictly Admin-only! Ushers cannot list or manage access cards.
DROP POLICY IF EXISTS "Admins can select access_cards" ON public.access_cards;
CREATE POLICY "Admins can select access_cards"
  ON public.access_cards FOR SELECT
  TO authenticated
  USING (private.is_admin());

DROP POLICY IF EXISTS "Admins can insert access_cards" ON public.access_cards;
CREATE POLICY "Admins can insert access_cards"
  ON public.access_cards FOR INSERT
  TO authenticated
  WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "Admins can update access_cards" ON public.access_cards;
CREATE POLICY "Admins can update access_cards"
  ON public.access_cards FOR UPDATE
  TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "Admins can delete access_cards" ON public.access_cards;
CREATE POLICY "Admins can delete access_cards"
  ON public.access_cards FOR DELETE
  TO authenticated
  USING (private.is_admin());

-- check_ins: Admins have full read/write; Ushers interact only via secure RPCs
DROP POLICY IF EXISTS "Admins can select check_ins" ON public.check_ins;
CREATE POLICY "Admins can select check_ins"
  ON public.check_ins FOR SELECT
  TO authenticated
  USING (private.is_admin());

DROP POLICY IF EXISTS "Admins can insert check_ins" ON public.check_ins;
CREATE POLICY "Admins can insert check_ins"
  ON public.check_ins FOR INSERT
  TO authenticated
  WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "Admins can delete check_ins" ON public.check_ins;
CREATE POLICY "Admins can delete check_ins"
  ON public.check_ins FOR DELETE
  TO authenticated
  USING (private.is_admin());

-- system_settings: Active staff can read; Admins can update
DROP POLICY IF EXISTS "Active staff can read system_settings" ON public.system_settings;
CREATE POLICY "Active staff can read system_settings"
  ON public.system_settings FOR SELECT
  TO authenticated
  USING (private.is_active_staff());

DROP POLICY IF EXISTS "Admins can update system_settings" ON public.system_settings;
CREATE POLICY "Admins can update system_settings"
  ON public.system_settings FOR UPDATE
  TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

-- 8. Secure RPC Functions (callable by authenticated users with strict checks)

-- Get current user's staff profile
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  role public.app_role,
  is_active boolean,
  can_view_activity boolean,
  assigned_gate text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    sp.id,
    sp.email,
    sp.full_name,
    sp.role,
    sp.is_active,
    sp.can_view_activity,
    sp.assigned_gate
  FROM public.staff_profiles sp
  WHERE sp.id = (SELECT auth.uid());
$$;

-- Admin-only: Create guest and automatically issue an active access card
CREATE OR REPLACE FUNCTION public.create_guest_with_card(
  p_full_name text,
  p_day_invited public.day_invited_enum DEFAULT 'Both',
  p_rsvp_status public.rsvp_status_enum DEFAULT 'pending',
  p_email text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_table_assignment text DEFAULT NULL,
  p_party_size integer DEFAULT 1,
  p_dietary_notes text DEFAULT NULL,
  p_notes text DEFAULT NULL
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
    full_name, day_invited, rsvp_status, email, phone,
    table_assignment, party_size, dietary_notes, notes
  )
  VALUES (
    trim(p_full_name), p_day_invited, p_rsvp_status, nullif(trim(p_email), ''), nullif(trim(p_phone), ''),
    nullif(trim(p_table_assignment), ''), GREATEST(COALESCE(p_party_size, 1), 1),
    nullif(trim(p_dietary_notes), ''), nullif(trim(p_notes), '')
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

-- Admin-only: Reissue access card (revokes any existing active card, creates a fresh one)
CREATE OR REPLACE FUNCTION public.reissue_access_card(p_guest_id uuid)
RETURNS TABLE (
  access_card_id uuid,
  access_code text,
  qr_token text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_card_id uuid;
  v_code text;
  v_token text;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin privileges required';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.guests WHERE id = p_guest_id) THEN
    RAISE EXCEPTION 'Guest not found';
  END IF;

  UPDATE public.access_cards
  SET
    status = 'revoked',
    revoked_at = now(),
    revoked_reason = 'Reissued by administrator'
  WHERE guest_id = p_guest_id
    AND status = 'active';

  v_code := private.generate_access_code();
  v_token := private.generate_qr_token();

  INSERT INTO public.access_cards (guest_id, access_code, qr_token, status, issued_by)
  VALUES (p_guest_id, v_code, v_token, 'active', (SELECT auth.uid()))
  RETURNING id INTO v_card_id;

  RETURN QUERY SELECT v_card_id, v_code, v_token;
END;
$$;

-- Admin-only: Revoke an access card
CREATE OR REPLACE FUNCTION public.revoke_access_card(
  p_card_id uuid,
  p_reason text DEFAULT 'Revoked by administrator'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin privileges required';
  END IF;

  UPDATE public.access_cards
  SET
    status = 'revoked',
    revoked_at = now(),
    revoked_reason = COALESCE(nullif(trim(p_reason), ''), 'Revoked by administrator')
  WHERE id = p_card_id
    AND status = 'active';
END;
$$;

-- Admin-only: Provision usher staff profile after auth.users creation
CREATE OR REPLACE FUNCTION public.provision_usher_profile(
  p_user_id uuid,
  p_email text,
  p_full_name text,
  p_assigned_gate text DEFAULT NULL,
  p_can_view_activity boolean DEFAULT true
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin privileges required';
  END IF;

  INSERT INTO public.staff_profiles (
    id, email, full_name, role, is_active, can_view_activity, assigned_gate
  )
  VALUES (
    p_user_id, lower(trim(p_email)), trim(p_full_name), 'usher', true,
    COALESCE(p_can_view_activity, true), nullif(trim(p_assigned_gate), '')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    assigned_gate = EXCLUDED.assigned_gate,
    can_view_activity = EXCLUDED.can_view_activity,
    is_active = true;
END;
$$;

-- Active Staff (Admin & Usher): Lookup access card by QR token or Access Code
-- Returns ONLY minimal entry verification info (no email, phone, dietary, or notes)
CREATE OR REPLACE FUNCTION public.lookup_access_card(
  p_query text,
  p_event_day text DEFAULT NULL
)
RETURNS TABLE (
  found boolean,
  guest_id uuid,
  full_name text,
  day_invited public.day_invited_enum,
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
      false, NULL::uuid, NULL::text, NULL::public.day_invited_enum, NULL::text,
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
      false, NULL::uuid, NULL::text, NULL::public.day_invited_enum, NULL::text,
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
      true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.table_assignment,
      v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
      v_card.card_status, v_event_day, (v_checkin IS NOT NULL), v_checkin.checked_in_at,
      v_checkin.usher_name, false, 'This access card has been revoked';
    RETURN;
  END IF;

  IF v_checkin IS NOT NULL THEN
    RETURN QUERY SELECT
      true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.table_assignment,
      v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
      v_card.card_status, v_event_day, true, v_checkin.checked_in_at,
      v_checkin.usher_name, false, 'Guest is already checked in for ' || v_event_day;
    RETURN;
  END IF;

  IF v_card.day_invited <> 'Both' AND v_card.day_invited::text <> v_event_day THEN
    RETURN QUERY SELECT
      true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.table_assignment,
      v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
      v_card.card_status, v_event_day, false, NULL::timestamptz,
      NULL::text, false, 'Guest is invited for ' || v_card.day_invited::text || ' only';
    RETURN;
  END IF;

  IF v_require_rsvp AND v_card.rsvp_status <> 'confirmed' THEN
    RETURN QUERY SELECT
      true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.table_assignment,
      v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
      v_card.card_status, v_event_day, false, NULL::timestamptz,
      NULL::text, false, 'RSVP status is ' || v_card.rsvp_status::text || ' (confirmed RSVP required)';
    RETURN;
  END IF;

  RETURN QUERY SELECT
    true, v_card.guest_id, v_card.full_name, v_card.day_invited, v_card.table_assignment,
    v_card.party_size, v_card.rsvp_status, v_card.card_id, v_card.access_code,
    v_card.card_status, v_event_day, false, NULL::timestamptz,
    NULL::text, true, 'Verified & eligible for ' || v_event_day;
END;
$$;

-- Active Staff (Admin & Usher): Perform atomic check-in
CREATE OR REPLACE FUNCTION public.perform_check_in(
  p_query text,
  p_method text DEFAULT 'access_code',
  p_event_day text DEFAULT NULL
)
RETURNS TABLE (
  success boolean,
  message text,
  guest_name text,
  event_day text,
  checked_in_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_staff record;
  v_lookup record;
  v_now timestamptz;
BEGIN
  IF NOT private.is_active_staff() THEN
    RAISE EXCEPTION 'Forbidden: Active staff account required';
  END IF;

  SELECT id, assigned_gate INTO v_staff
  FROM public.staff_profiles
  WHERE id = (SELECT auth.uid());

  SELECT * INTO v_lookup
  FROM public.lookup_access_card(p_query, p_event_day)
  LIMIT 1;

  IF NOT v_lookup.found THEN
    RETURN QUERY SELECT false, v_lookup.status_reason, NULL::text, v_lookup.active_event_day, NULL::timestamptz;
    RETURN;
  END IF;

  IF NOT v_lookup.eligible THEN
    RETURN QUERY SELECT false, v_lookup.status_reason, v_lookup.full_name, v_lookup.active_event_day, v_lookup.checked_in_at;
    RETURN;
  END IF;

  INSERT INTO public.check_ins (
    guest_id, access_card_id, event_day, checked_in_by, method, gate
  )
  VALUES (
    v_lookup.guest_id,
    v_lookup.access_card_id,
    v_lookup.active_event_day,
    v_staff.id,
    CASE WHEN p_method IN ('qr', 'access_code', 'manual') THEN p_method ELSE 'access_code' END,
    v_staff.assigned_gate
  )
  RETURNING public.check_ins.checked_in_at INTO v_now;

  RETURN QUERY SELECT
    true,
    'Checked in successfully',
    v_lookup.full_name,
    v_lookup.active_event_day,
    v_now;
EXCEPTION
  WHEN unique_violation THEN
    RETURN QUERY SELECT
      false,
      'Guest was just checked in for ' || COALESCE(p_event_day, 'this event day'),
      v_lookup.full_name,
      v_lookup.active_event_day,
      now();
END;
$$;

-- Active Staff (Admin & permitted Ushers): View recent check-in activity (minimal fields only)
CREATE OR REPLACE FUNCTION public.get_recent_checkins(p_limit integer DEFAULT 30)
RETURNS TABLE (
  id uuid,
  guest_name text,
  day_invited public.day_invited_enum,
  table_assignment text,
  event_day text,
  checked_in_at timestamptz,
  method text,
  gate text,
  usher_name text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_is_admin boolean;
  v_can_view boolean;
  v_global_allow boolean;
BEGIN
  IF NOT private.is_active_staff() THEN
    RAISE EXCEPTION 'Forbidden: Active staff account required';
  END IF;

  v_is_admin := private.is_admin();

  IF NOT v_is_admin THEN
    SELECT sp.can_view_activity INTO v_can_view
    FROM public.staff_profiles sp
    WHERE sp.id = (SELECT auth.uid());

    SELECT s.allow_usher_activity_feed INTO v_global_allow
    FROM public.system_settings s
    WHERE s.id = 1;

    IF NOT (COALESCE(v_can_view, false) AND COALESCE(v_global_allow, false)) THEN
      RETURN;
    END IF;
  END IF;

  RETURN QUERY
  SELECT
    ci.id,
    g.full_name AS guest_name,
    g.day_invited,
    g.table_assignment,
    ci.event_day,
    ci.checked_in_at,
    ci.method,
    ci.gate,
    COALESCE(sp.full_name, 'Staff') AS usher_name
  FROM public.check_ins ci
  JOIN public.guests g ON g.id = ci.guest_id
  LEFT JOIN public.staff_profiles sp ON sp.id = ci.checked_in_by
  ORDER BY ci.checked_in_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 30), 1), 100);
END;
$$;

-- Grant execute on public RPCs to authenticated users
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.access_cards TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.check_ins TO authenticated;
GRANT SELECT, UPDATE ON public.system_settings TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_guest_with_card(text, public.day_invited_enum, public.rsvp_status_enum, text, text, text, integer, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reissue_access_card(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_access_card(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.provision_usher_profile(uuid, text, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_access_card(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.perform_check_in(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_recent_checkins(integer) TO authenticated;
