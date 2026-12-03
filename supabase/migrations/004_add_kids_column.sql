-- ============================================================================
-- Migration 004: Add kids column to guests table
-- Day 1 guests remain NULL (nil); Day 2 / Both guests can record kids count
-- during RSVP confirmation.
-- ============================================================================

ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS kids integer NULL CHECK (kids IS NULL OR kids >= 0);

NOTIFY pgrst, 'reload schema';
