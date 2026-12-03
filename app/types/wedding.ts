export type AppRole = "admin" | "usher";
export type DayInvited = "Day 1" | "Day 2" | "Both";
export type EventDay = "Day 1" | "Day 2";
export type RsvpStatus = "pending" | "confirmed" | "declined";
export type AccessCardStatus = "active" | "revoked";
export type CheckInMethod = "qr" | "access_code" | "manual";

export interface StaffProfile {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  is_active: boolean;
  can_view_activity: boolean;
  assigned_gate: string | null;
  created_at?: string;
}

export interface AccessCard {
  id: string;
  guest_id: string;
  access_code: string;
  qr_token: string;
  status: AccessCardStatus;
  issued_at: string;
  revoked_at: string | null;
  revoked_reason: string | null;
}

export interface CheckInRecord {
  id: string;
  guest_id: string;
  access_card_id: string;
  event_day: EventDay;
  checked_in_at: string;
  checked_in_by: string;
  method: CheckInMethod;
  gate: string | null;
}

export interface GuestWithRelations {
  id: string;
  full_name: string;
  day_invited: DayInvited;
  day1_time: string | null;
  email: string | null;
  phone: string | null;
  table_assignment: string | null;
  party_size: number;
  kids: number | null;
  rsvp_status: RsvpStatus;
  dietary_notes: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  access_cards: AccessCard[];
  check_ins: CheckInRecord[];
}

export interface SystemSettings {
  id: number;
  wedding_title: string;
  active_event_day: EventDay;
  day_1_label: string;
  day_2_label: string;
  require_confirmed_rsvp: boolean;
  allow_usher_activity_feed: boolean;
  updated_at: string;
}

export interface LookupAccessCardResult {
  found: boolean;
  guest_id: string | null;
  full_name: string | null;
  day_invited: DayInvited | null;
  day1_time: string | null;
  table_assignment: string | null;
  party_size: number | null;
  rsvp_status: RsvpStatus | null;
  access_card_id: string | null;
  access_code: string | null;
  card_status: AccessCardStatus | null;
  active_event_day: EventDay;
  already_checked_in: boolean;
  checked_in_at: string | null;
  checked_in_by_name: string | null;
  eligible: boolean;
  status_reason: string;
}

export interface PerformCheckInResult {
  success: boolean;
  message: string;
  guest_name: string | null;
  event_day: EventDay | null;
  checked_in_at: string | null;
}

export interface RecentCheckInItem {
  id: string;
  guest_name: string;
  day_invited: DayInvited;
  table_assignment: string | null;
  event_day: EventDay;
  checked_in_at: string;
  method: CheckInMethod;
  gate: string | null;
  usher_name: string;
}
