import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Edit3,
  LayoutDashboard,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Shield,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { Route } from "./+types/Admin";
import {
  createEphemeralClient,
  fetchMyStaffProfile,
  isSupabaseConfigured,
  supabase,
} from "~/lib/supabase";
import { AccessCardPreview } from "~/components/AccessCardPreview";
import { CheckInConsole } from "~/components/CheckInConsole";
import type {
  AccessCard,
  DayInvited,
  EventDay,
  GuestWithRelations,
  RsvpStatus,
  StaffProfile,
  SystemSettings,
} from "~/types/wedding";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Admin Dashboard — #TheRoyalO" }];
}

type AdminTab =
  | "overview"
  | "guests"
  | "cards"
  | "checkin"
  | "ushers"
  | "settings";

interface GuestFormState {
  id?: string;
  first_name: string;
  last_name: string;
  day_invited: DayInvited;
  day1_time: string;
  rsvp_status: RsvpStatus;
  table_assignment: string;
  party_size: number;
  email: string;
  phone: string;
  dietary_notes: string;
  notes: string;
}

const DAY1_TIME_SLOTS = ["12:00 PM", "2:00 PM"];

const emptyGuestForm: GuestFormState = {
  first_name: "",
  last_name: "",
  day_invited: "Both",
  day1_time: "",
  rsvp_status: "pending",
  table_assignment: "",
  party_size: 1,
  email: "",
  phone: "",
  dietary_notes: "",
  notes: "",
};

export default function Admin() {
  const navigate = useNavigate();

  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  const [guests, setGuests] = useState<GuestWithRelations[]>([]);
  const [staffList, setStaffList] = useState<StaffProfile[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Guest search & filters
  const [guestSearch, setGuestSearch] = useState("");
  const [dayFilter, setDayFilter] = useState<"All" | DayInvited>("All");
  const [rsvpFilter, setRsvpFilter] = useState<"All" | RsvpStatus>("All");

  // Modals
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [guestForm, setGuestForm] = useState<GuestFormState>(emptyGuestForm);
  const [savingGuest, setSavingGuest] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [csvText, setCsvText] = useState(
    "full_name,day_invited,rsvp_status,table_assignment,party_size,email,phone\nAdaeze Okafor,Both,confirmed,VIP 1,2,adaeze@example.com,+2348012345678\nTunde Bakare,Day 1,pending,Table 4,1,,",
  );
  const [importingCsv, setImportingCsv] = useState(false);

  const [cardModalGuest, setCardModalGuest] = useState<{
    guest: GuestWithRelations;
    card: AccessCard;
  } | null>(null);

  const [usherModalOpen, setUsherModalOpen] = useState(false);
  const [usherForm, setUsherForm] = useState({
    full_name: "",
    email: "",
    password: "",
    assigned_gate: "",
    can_view_activity: true,
  });
  const [creatingUsher, setCreatingUsher] = useState(false);

  const [savingSettings, setSavingSettings] = useState(false);

  const notify = (type: "ok" | "err", text: string) => {
    setBannerMsg({ type, text });
    setTimeout(() => setBannerMsg(null), 4500);
  };

  const loadAllData = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setDataLoading(true);
    try {
      const [guestsRes, staffRes, settingsRes] = await Promise.all([
        supabase
          .from("guests")
          .select("*, access_cards(*), check_ins(*)")
          .order("created_at", { ascending: false }),
        supabase
          .from("staff_profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("system_settings").select("*").eq("id", 1).single(),
      ]);

      if (guestsRes.data) {
        setGuests(guestsRes.data as GuestWithRelations[]);
      }
      if (staffRes.data) {
        setStaffList(staffRes.data as StaffProfile[]);
      }
      if (settingsRes.data) {
        setSettings(settingsRes.data as SystemSettings);
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      if (!isSupabaseConfigured) {
        setAuthLoading(false);
        return;
      }

      const staff = await fetchMyStaffProfile();
      if (!staff || !staff.is_active) {
        navigate("/login", { replace: true });
        return;
      }
      if (staff.role !== "admin") {
        navigate("/checkin", { replace: true });
        return;
      }

      setProfile(staff);
      setAuthLoading(false);
      await loadAllData();
    };
    void init();
  }, [navigate, loadAllData]);

  // Close modals on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGuestModalOpen(false);
        setImportModalOpen(false);
        setCardModalGuest(null);
        setUsherModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const stats = useMemo(() => {
    const totalGuests = guests.length;
    const totalHeadcount = guests.reduce(
      (sum, g) => sum + (g.party_size || 1),
      0,
    );
    const confirmedRsvps = guests.filter(
      (g) => g.rsvp_status === "confirmed",
    ).length;
    const pendingRsvps = guests.filter(
      (g) => g.rsvp_status === "pending",
    ).length;
    const declinedRsvps = guests.filter(
      (g) => g.rsvp_status === "declined",
    ).length;

    const day1Invited = guests.filter(
      (g) => g.day_invited === "Day 1" || g.day_invited === "Both",
    ).length;
    const day2Invited = guests.filter(
      (g) => g.day_invited === "Day 2" || g.day_invited === "Both",
    ).length;

    const day1CheckedIn = guests.filter((g) =>
      g.check_ins?.some((c) => c.event_day === "Day 1"),
    ).length;
    const day2CheckedIn = guests.filter((g) =>
      g.check_ins?.some((c) => c.event_day === "Day 2"),
    ).length;

    const activeCards = guests.filter((g) =>
      g.access_cards?.some((c) => c.status === "active"),
    ).length;

    return {
      totalGuests,
      totalHeadcount,
      confirmedRsvps,
      pendingRsvps,
      declinedRsvps,
      day1Invited,
      day2Invited,
      day1CheckedIn,
      day2CheckedIn,
      activeCards,
    };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const q = guestSearch.trim().toLowerCase();
    return guests.filter((g) => {
      if (dayFilter !== "All" && g.day_invited !== dayFilter) return false;
      if (rsvpFilter !== "All" && g.rsvp_status !== rsvpFilter) return false;
      if (!q) return true;
      const activeCode =
        g.access_cards?.find((c) => c.status === "active")?.access_code ?? "";
      return (
        g.full_name.toLowerCase().includes(q) ||
        (g.email ?? "").toLowerCase().includes(q) ||
        (g.phone ?? "").toLowerCase().includes(q) ||
        (g.table_assignment ?? "").toLowerCase().includes(q) ||
        activeCode.toLowerCase().includes(q)
      );
    });
  }, [guests, guestSearch, dayFilter, rsvpFilter]);

  const allCards = useMemo(() => {
    const list: { guest: GuestWithRelations; card: AccessCard }[] = [];
    for (const g of guests) {
      for (const c of g.access_cards ?? []) {
        list.push({ guest: g, card: c });
      }
    }
    return list.sort(
      (a, b) =>
        new Date(b.card.issued_at).getTime() -
        new Date(a.card.issued_at).getTime(),
    );
  }, [guests]);

  const allCheckIns = useMemo(() => {
    const list: {
      id: string;
      guestName: string;
      dayInvited: DayInvited;
      eventDay: EventDay;
      checkedInAt: string;
      method: string;
      gate: string | null;
    }[] = [];
    for (const g of guests) {
      for (const ci of g.check_ins ?? []) {
        list.push({
          id: ci.id,
          guestName: g.full_name,
          dayInvited: g.day_invited,
          eventDay: ci.event_day,
          checkedInAt: ci.checked_in_at,
          method: ci.method,
          gate: ci.gate,
        });
      }
    }
    return list.sort(
      (a, b) =>
        new Date(b.checkedInAt).getTime() - new Date(a.checkedInAt).getTime(),
    );
  }, [guests]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  };

  const openCreateGuest = () => {
    setGuestForm(emptyGuestForm);
    setGuestModalOpen(true);
  };

  const openEditGuest = (g: GuestWithRelations) => {
    const parts = g.full_name.trim().split(/\s+/);
    const first_name = parts[0] ?? "";
    const last_name = parts.slice(1).join(" ");
    setGuestForm({
      id: g.id,
      first_name,
      last_name,
      day_invited: g.day_invited,
      day1_time: g.day1_time ?? (g.day_invited === "Day 1" ? "12:00 PM" : ""),
      rsvp_status: g.rsvp_status,
      table_assignment: g.table_assignment ?? "",
      party_size: g.party_size ?? 1,
      email: g.email ?? "",
      phone: g.phone ?? "",
      dietary_notes: g.dietary_notes ?? "",
      notes: g.notes ?? "",
    });
    setGuestModalOpen(true);
  };

  const handleSaveGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    const combinedFullName = [
      guestForm.first_name.trim(),
      guestForm.last_name.trim(),
    ]
      .filter(Boolean)
      .join(" ");
    if (!combinedFullName) return;
    setSavingGuest(true);

    try {
      if (guestForm.id) {
        const { error } = await supabase
          .from("guests")
          .update({
            full_name: combinedFullName,
            day_invited: guestForm.day_invited,
            day1_time:
              guestForm.day_invited === "Day 1"
                ? guestForm.day1_time.trim() || null
                : null,
            rsvp_status: guestForm.rsvp_status,
            table_assignment: guestForm.table_assignment.trim() || null,
            party_size: Math.max(1, Number(guestForm.party_size) || 1),
            email: guestForm.email.trim() || null,
            phone: guestForm.phone.trim() || null,
            dietary_notes: guestForm.dietary_notes.trim() || null,
            notes: guestForm.notes.trim() || null,
          })
          .eq("id", guestForm.id);
        if (error) throw error;
        notify("ok", "Guest record updated.");
      } else {
        const { error } = await supabase.rpc("create_guest_with_card", {
          p_full_name: combinedFullName,
          p_day_invited: guestForm.day_invited,
          p_day1_time:
            guestForm.day_invited === "Day 1"
              ? guestForm.day1_time.trim() || null
              : null,
          p_rsvp_status: guestForm.rsvp_status,
          p_email: guestForm.email.trim() || null,
          p_phone: guestForm.phone.trim() || null,
          p_table_assignment: guestForm.table_assignment.trim() || null,
          p_party_size: Math.max(1, Number(guestForm.party_size) || 1),
          p_dietary_notes: guestForm.dietary_notes.trim() || null,
          p_notes: guestForm.notes.trim() || null,
        });
        if (error) throw error;
        notify("ok", "Guest created and access card issued.");
      }

      setGuestModalOpen(false);
      await loadAllData();
    } catch (err) {
      notify(
        "err",
        err instanceof Error ? err.message : "Failed to save guest.",
      );
    } finally {
      setSavingGuest(false);
    }
  };

  const handleDeleteGuest = async (guest: GuestWithRelations) => {
    if (
      !window.confirm(`Delete ${guest.full_name} and all their access cards?`)
    )
      return;
    const { error } = await supabase.from("guests").delete().eq("id", guest.id);
    if (error) {
      notify("err", error.message);
      return;
    }
    notify("ok", `${guest.full_name} removed.`);
    await loadAllData();
  };

  const handleQuickRsvp = async (guestId: string, status: RsvpStatus) => {
    const { error } = await supabase
      .from("guests")
      .update({ rsvp_status: status })
      .eq("id", guestId);
    if (error) {
      notify("err", error.message);
      return;
    }
    setGuests((prev) =>
      prev.map((g) => (g.id === guestId ? { ...g, rsvp_status: status } : g)),
    );
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      notify("err", "Provide a header row and at least one guest row.");
      return;
    }

    setImportingCsv(true);
    let createdCount = 0;

    try {
      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim());
        const row: Record<string, string> = {};
        headers.forEach((h, idx) => {
          row[h] = cols[idx] ?? "";
        });

        const fullName = row.full_name || row.name;
        if (!fullName) continue;

        const rawDay = (row.day_invited || "Both").toLowerCase();
        const dayInvited: DayInvited =
          rawDay === "day 1" || rawDay === "day1" || rawDay === "1"
            ? "Day 1"
            : rawDay === "day 2" || rawDay === "day2" || rawDay === "2"
              ? "Day 2"
              : "Both";

        const rawRsvp = (row.rsvp_status || "pending").toLowerCase();
        const rsvpStatus: RsvpStatus =
          rawRsvp === "confirmed" || rawRsvp === "declined"
            ? rawRsvp
            : "pending";

        const { error } = await supabase.rpc("create_guest_with_card", {
          p_full_name: fullName,
          p_day_invited: dayInvited,
          p_rsvp_status: rsvpStatus,
          p_email: row.email || null,
          p_phone: row.phone || null,
          p_table_assignment: row.table_assignment || row.table || null,
          p_party_size: Math.max(1, parseInt(row.party_size || "1", 10) || 1),
          p_dietary_notes: row.dietary_notes || null,
          p_notes: row.notes || null,
        });
        if (!error) createdCount++;
      }

      setImportModalOpen(false);
      notify("ok", `Imported ${createdCount} guest(s) with access cards.`);
      await loadAllData();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "CSV import failed.");
    } finally {
      setImportingCsv(false);
    }
  };

  const handleReissueCard = async (guestId: string) => {
    const { error } = await supabase.rpc("reissue_access_card", {
      p_guest_id: guestId,
    });
    if (error) {
      notify("err", error.message);
      return;
    }
    notify("ok", "Access card reissued. Previous card revoked.");
    await loadAllData();
  };

  const handleRevokeCard = async (cardId: string) => {
    if (
      !window.confirm(
        "Revoke this access card? The guest will not be able to check in with it.",
      )
    )
      return;
    const { error } = await supabase.rpc("revoke_access_card", {
      p_card_id: cardId,
      p_reason: "Revoked by administrator",
    });
    if (error) {
      notify("err", error.message);
      return;
    }
    notify("ok", "Access card revoked.");
    await loadAllData();
  };

  const handleCreateUsher = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUsher(true);
    try {
      const ephemeral = createEphemeralClient();
      const { data: signUpData, error: signUpError } =
        await ephemeral.auth.signUp({
          email: usherForm.email.trim(),
          password: usherForm.password,
        });

      if (signUpError) throw signUpError;
      if (!signUpData.user) {
        throw new Error("User account was not returned by Supabase Auth.");
      }

      const { error: rpcError } = await supabase.rpc(
        "provision_usher_profile",
        {
          p_user_id: signUpData.user.id,
          p_email: usherForm.email.trim(),
          p_full_name: usherForm.full_name.trim(),
          p_assigned_gate: usherForm.assigned_gate.trim() || null,
          p_can_view_activity: usherForm.can_view_activity,
        },
      );

      if (rpcError) throw rpcError;

      setUsherModalOpen(false);
      setUsherForm({
        full_name: "",
        email: "",
        password: "",
        assigned_gate: "",
        can_view_activity: true,
      });
      notify("ok", "Usher account created.");
      await loadAllData();
    } catch (err) {
      notify(
        "err",
        err instanceof Error ? err.message : "Failed to create usher.",
      );
    } finally {
      setCreatingUsher(false);
    }
  };

  const handleToggleStaffField = async (
    staff: StaffProfile,
    field: "is_active" | "can_view_activity",
  ) => {
    if (staff.id === profile?.id && field === "is_active") {
      notify("err", "You cannot deactivate your own admin account.");
      return;
    }
    const nextVal = !staff[field];
    const { error } = await supabase
      .from("staff_profiles")
      .update({ [field]: nextVal })
      .eq("id", staff.id);
    if (error) {
      notify("err", error.message);
      return;
    }
    setStaffList((prev) =>
      prev.map((s) => (s.id === staff.id ? { ...s, [field]: nextVal } : s)),
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    try {
      const { error } = await supabase
        .from("system_settings")
        .update({
          wedding_title: settings.wedding_title.trim(),
          active_event_day: settings.active_event_day,
          day_1_label: settings.day_1_label.trim(),
          day_2_label: settings.day_2_label.trim(),
          require_confirmed_rsvp: settings.require_confirmed_rsvp,
          allow_usher_activity_feed: settings.allow_usher_activity_feed,
          updated_by: profile?.id ?? null,
        })
        .eq("id", 1);
      if (error) throw error;
      notify("ok", "System settings saved.");
    } catch (err) {
      notify(
        "err",
        err instanceof Error ? err.message : "Failed to save settings.",
      );
    } finally {
      setSavingSettings(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5]">
        <p className="text-sm text-[#6E6A63]">
          Loading administrator workspace...
        </p>
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] p-6">
        <div className="max-w-lg rounded-3xl border border-[#E5DEC9] bg-white p-8 text-center shadow-xs">
          <h1 className="font-serif text-3xl font-semibold text-[#181715]">
            Supabase Setup Required
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#6E6A63]">
            Add <code>VITE_SUPABASE_URL</code> and{" "}
            <code>VITE_SUPABASE_ANON_KEY</code> to your <code>.env</code> file,
            run the SQL migration in{" "}
            <code>supabase/migrations/001_wedding_guest_system.sql</code>, and
            create your first admin user in Supabase Auth.
          </p>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] =
    [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "guests", label: "Guests", icon: Users },
      { id: "cards", label: "Access Cards", icon: CreditCard },
      { id: "checkin", label: "Check-In", icon: QrCode },
      { id: "ushers", label: "Ushers", icon: Shield },
      { id: "settings", label: "Settings", icon: SettingsIcon },
    ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#181715]">
      {/* Top Navigation */}
      <header className="no-print sticky top-0 z-30 border-b border-[#E5DEC9] bg-[#FAF8F5]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div>
            <p className="text-[10px]  tracking-[0.22em] text-[#8C6D46]">
              #TheRoyalO" • Admin Center
            </p>
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#181715]">
              Guest &amp; Access Control
            </h1>
          </div>

          <div className="flex items-center w-full justify-between gap-3">
            {/* <span className="hidden rounded-full border border-[#DFD5C5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#6B5233] sm:inline-flex">
              Active Event: {settings?.active_event_day ?? "Day 1"}
            </span> */}
            <button
              type="button"
              onClick={openCreateGuest}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#181715] px-4 py-2 text-xs font-medium text-[#FAF8F5] hover:bg-[#2C2A27]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Guest
            </button>
            {/* <button
              type="button"
              onClick={() => void loadAllData()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8CFC0] bg-white text-[#55514B] hover:bg-[#F3EFE8]"
              title="Refresh data"
            >
              <RefreshCw
                className={`h-4 w-4 ${dataLoading ? "animate-spin" : ""}`}
              />
            </button> */}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC0] bg-white px-4 py-2 text-xs font-medium text-[#181715] hover:bg-[#F3EFE8]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-3 sm:px-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                  active
                    ? "text-[#FAF8F5]"
                    : "text-[#5C5750] hover:text-[#181715]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-active-tab"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#181715]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Notification Banner */}
      <AnimatePresence>
        {bannerMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="no-print mx-auto mt-4 max-w-7xl px-4 sm:px-8"
          >
            <div
              className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
                bannerMsg.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {bannerMsg.text}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="no-print mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {/* OVERVIEW TAB */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <StatCard
                    label="Total Guests"
                    value={stats.totalGuests}
                    sub={`${stats.totalHeadcount} total seats`}
                    icon={Users}
                  />
                  <StatCard
                    label="Confirmed RSVPs"
                    value={stats.confirmedRsvps}
                    sub={`${stats.pendingRsvps} pending • ${stats.declinedRsvps} declined`}
                    icon={CheckCircle2}
                  />
                  <StatCard
                    label="Day 1 Check-Ins"
                    value={stats.day1CheckedIn}
                    sub={`of ${stats.day1Invited} invited`}
                    icon={UserCheck}
                  />
                  <StatCard
                    label="Day 2 Check-Ins"
                    value={stats.day2CheckedIn}
                    sub={`of ${stats.day2Invited} invited`}
                    icon={CalendarDays}
                  />
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Day Breakdown */}
                  {/* <div className="rounded-3xl border border-[#E5DEC9] bg-white p-6 shadow-xs lg:col-span-5">
                    <h2 className="font-serif text-2xl font-semibold text-[#181715]">
                      Attendance by Event Day
                    </h2>
                    <p className="mt-1 text-xs text-[#6E6A63]">
                      Live check-in progress against invited guest list
                    </p>

                    <div className="mt-6 space-y-5">
                      <ProgressRow
                        label={settings?.day_1_label ?? "Day 1"}
                        current={stats.day1CheckedIn}
                        total={stats.day1Invited}
                      />
                      <ProgressRow
                        label={settings?.day_2_label ?? "Day 2"}
                        current={stats.day2CheckedIn}
                        total={stats.day2Invited}
                      />
                      <div className="rounded-2xl bg-[#FAF8F5] p-4 text-xs text-[#55514B]">
                        <div className="flex items-center justify-between">
                          <span>Active Access Cards</span>
                          <span className="font-semibold text-[#181715]">
                            {stats.activeCards}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div> */}

                  {/* Recent Check-In Log */}
                  <div className="rounded-3xl border border-[#E5DEC9] bg-white p-6 shadow-xs lg:col-span-7">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="font-serif text-2xl font-semibold text-[#181715]">
                          Recent Check-In
                        </h2>
                        <p className="mt-1 text-xs text-[#6E6A63]">
                          Latest verified arrivals across all gates
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("checkin")}
                        className="rounded-full border border-[#D8CFC0] px-3.5 py-1.5 text-xs font-medium hover:bg-[#FAF8F5]"
                      >
                        Check-In
                      </button>
                    </div>

                    {allCheckIns.length === 0 ? (
                      <p className="mt-6 rounded-2xl bg-[#FAF8F5] p-6 text-center text-xs text-[#8A837A]">
                        No check-ins recorded yet.
                      </p>
                    ) : (
                      <ul className="mt-4 divide-y divide-[#F0EAE0]">
                        {allCheckIns.slice(0, 7).map((ci) => (
                          <li
                            key={ci.id}
                            className="flex items-center justify-between gap-4 py-3"
                          >
                            <div>
                              <p className="text-sm font-medium text-[#181715]">
                                {ci.guestName}
                              </p>
                              <p className="text-xs text-[#7B746B]">
                                {ci.eventDay} • Invited: {ci.dayInvited}
                                {ci.gate ? ` • ${ci.gate}` : ""}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="rounded-full bg-[#F3EFE8] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#6B5233]">
                                {ci.method}
                              </span>
                              <p className="mt-1 text-[11px] text-[#8A837A]">
                                {new Date(ci.checkedInAt).toLocaleTimeString(
                                  [],
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                )}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* GUESTS TAB */}
            {activeTab === "guests" && (
              <div className="space-y-5">
                <div className="flex flex-col items-center w-full justify-center gap-3">
                  <div className="w-full flex items-center gap-3 justify-between">
                    <div className="relative min-w-55 flex-1 sm:max-w-xs">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A837A]" />
                      <input
                        type="text"
                        value={guestSearch}
                        onChange={(e) => setGuestSearch(e.target.value)}
                        placeholder="Search name, table, code..."
                        className="w-full rounded-full border border-[#D8CFC0] bg-white py-2 pl-10 pr-4 text-xs text-[#181715] focus:border-[#B08D57] focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setImportModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC0] bg-white px-3 py-2 text-xs font-medium text-[#181715] hover:bg-[#F3EFE8]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Import CSV
                    </button>
                  </div>
                  <div className="flex justify-between w-full items-center gap-2.5">
                    <div className="relative inline-block">
                      <select
                        value={dayFilter}
                        onChange={(e) =>
                          setDayFilter(e.target.value as "All" | DayInvited)
                        }
                        className="appearance-none rounded-full border border-[#D8CFC0] bg-white py-2 pl-4 pr-9 text-xs text-[#181715] focus:border-[#B08D57] focus:outline-none"
                      >
                        <option value="All">All Days</option>
                        <option value="Day 1">Day 1</option>
                        <option value="Day 2">Day 2</option>
                        <option value="Both">Both</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6A63]" />
                    </div>

                    <div className="relative inline-block">
                      <select
                        value={rsvpFilter}
                        onChange={(e) =>
                          setRsvpFilter(e.target.value as "All" | RsvpStatus)
                        }
                        className="appearance-none rounded-full border border-[#D8CFC0] bg-white py-2 pl-4 pr-9 text-xs text-[#181715] focus:border-[#B08D57] focus:outline-none"
                      >
                        <option value="All">All RSVPs</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="pending">Pending</option>
                        <option value="declined">Declined</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6A63]" />
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-3xl border border-[#E5DEC9] bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#EFEAE0] bg-[#FAF8F5] text-[11px] uppercase tracking-wider text-[#7B746B]">
                        <tr>
                          <th className="px-5 py-3.5 font-medium text-center">
                            Guest
                          </th>
                          <th className="px-4 py-3.5 font-medium text-center">
                            Day
                          </th>
                          <th className="px-4 py-3.5 font-medium text-center">
                            RSVP
                          </th>
                          <th className="px-4 py-3.5 font-medium text-center">
                            Table
                          </th>
                          <th className="px-4 py-3.5 font-medium text-center">
                            Kids
                          </th>
                          <th className="px-4 py-3.5 font-medium text-center">
                            Access Code
                          </th>
                          <th className="px-4 py-3.5 font-medium text-center">
                            Check-In
                          </th>
                          <th className="px-5 py-3.5  font-medium text-center">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0EAE0]">
                        {filteredGuests.length === 0 ? (
                          <tr>
                            <td
                              colSpan={8}
                              className="px-5 py-10 text-center text-xs text-[#8A837A]"
                            >
                              No guests match the current filter.
                            </td>
                          </tr>
                        ) : (
                          filteredGuests.map((guest) => {
                            const activeCard = guest.access_cards?.find(
                              (c) => c.status === "active",
                            );
                            const checkedDays =
                              guest.check_ins?.map((c) => c.event_day) ?? [];

                            return (
                              <tr
                                key={guest.id}
                                className="transition hover:bg-[#FAF8F5]/70"
                              >
                                <td className="px-5 py-3.5">
                                  <p className="font-medium text-[#181715]">
                                    {guest.full_name}
                                  </p>
                                  {(guest.email || guest.phone) && (
                                    <p className="text-[11px] text-[#7B746B]">
                                      {guest.email || guest.phone}
                                    </p>
                                  )}
                                </td>
                                <td className="px-1 py-3.5 text-center">
                                  <span className="py-0.5 text-[11px] font-medium text-[#6B5233]">
                                    {guest.day_invited}
                                  </span>
                                  {guest.day_invited === "Day 1" &&
                                    guest.day1_time && (
                                      <p className="text-[10px] text-[#8C6D46]">
                                        {guest.day1_time}
                                      </p>
                                    )}
                                </td>
                                <td className="px-3 py-3.5">
                                  <select
                                    value={guest.rsvp_status}
                                    onChange={(e) =>
                                      void handleQuickRsvp(
                                        guest.id,
                                        e.target.value as RsvpStatus,
                                      )
                                    }
                                    className={`rounded-full px-2.5 pr-0 py-1 text-[11px] font-medium capitalize focus:outline-none ${
                                      guest.rsvp_status === "confirmed"
                                        ? "bg-emerald-50 text-emerald-700"
                                        : guest.rsvp_status === "declined"
                                          ? "bg-red-50 text-red-700"
                                          : "bg-amber-50 text-amber-700"
                                    }`}
                                  >
                                    <option value="pending">pending</option>
                                    <option value="confirmed">confirmed</option>
                                    <option value="declined">declined</option>
                                  </select>
                                </td>
                                <td className="px-4 py-3.5 text-[#55514B] text-center ">
                                  {guest.table_assignment || "—"}
                                </td>
                                <td className="px-4 py-3.5 text-center text-[#55514B]">
                                  {guest.day_invited === "Day 1" ? (
                                    <span className="text-[11px] text-[#8A837A]">
                                      Nil
                                    </span>
                                  ) : guest.kids !== null &&
                                    guest.kids !== undefined ? (
                                    guest.kids
                                  ) : (
                                    "—"
                                  )}
                                </td>
                                <td className="px-4 py-3.5">
                                  {activeCard ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCardModalGuest({
                                          guest,
                                          card: activeCard,
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3EFE8] px-2.5 py-1 font-mono text-[11px] font-medium text-[#181715] hover:bg-[#E8DFD1]"
                                    >
                                      <QrCode className="h-3 w-3 text-[#8C6D46]" />
                                      {activeCard.access_code}
                                    </button>
                                  ) : (
                                    <span className="text-[11px] text-red-600">
                                      No active card
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3.5">
                                  {checkedDays.length > 0 ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                                      <CheckCircle2 className="h-3 w-3" />
                                      {checkedDays.join(", ")}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-[#8A837A]">
                                      Not yet
                                    </span>
                                  )}
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditGuest(guest)}
                                      className="rounded-lg p-1.5 text-[#55514B] hover:bg-[#F3EFE8]"
                                      title="Edit guest"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleDeleteGuest(guest)
                                      }
                                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                                      title="Delete guest"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ACCESS CARDS TAB */}
            {activeTab === "cards" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-[#181715]">
                      Guest Access Cards
                    </h2>
                    <p className="text-xs text-[#6E6A63]">
                      View, print, reissue, or revoke guest QR &amp; access code
                      cards
                    </p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-3xl border border-[#E5DEC9] bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#EFEAE0] bg-[#FAF8F5] text-[11px] uppercase tracking-wider text-[#7B746B]">
                        <tr>
                          <th className="px-5 py-3.5 font-medium">Guest</th>
                          <th className="px-4 py-3.5 font-medium">
                            Day Invited
                          </th>
                          <th className="px-4 py-3.5 font-medium">
                            Access Code
                          </th>
                          <th className="px-4 py-3.5 font-medium">Status</th>
                          <th className="px-4 py-3.5 font-medium">Issued</th>
                          <th className="px-5 py-3.5 text-right font-medium">
                            Controls
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0EAE0]">
                        {allCards.map(({ guest, card }) => (
                          <tr key={card.id} className="hover:bg-[#FAF8F5]/70">
                            <td className="px-5 py-3.5 font-medium text-[#181715]">
                              {guest.full_name}
                            </td>
                            <td className="px-4 py-3.5 text-[#55514B]">
                              {guest.day_invited}
                            </td>
                            <td className="px-4 py-3.5 font-mono font-medium text-[#181715]">
                              {card.access_code}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                                  card.status === "active"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {card.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-[#7B746B]">
                              {new Date(card.issued_at).toLocaleDateString()}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCardModalGuest({ guest, card })
                                  }
                                  className="rounded-full border border-[#D8CFC0] px-3 py-1 text-[11px] font-medium hover:bg-[#FAF8F5]"
                                >
                                  View Card
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleReissueCard(guest.id)
                                  }
                                  className="rounded-full border border-[#D8CFC0] px-3 py-1 text-[11px] font-medium text-[#6B5233] hover:bg-[#FAF6EE]"
                                >
                                  Reissue
                                </button>
                                {card.status === "active" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleRevokeCard(card.id)
                                    }
                                    className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
                                  >
                                    <Ban className="h-3 w-3" />
                                    Revoke
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* CHECK-IN TAB */}
            {activeTab === "checkin" && (
              <CheckInConsole
                settings={settings}
                allowDayOverride={true}
                canViewActivity={true}
                onCheckInSuccess={() => void loadAllData()}
              />
            )}

            {/* USHERS TAB */}
            {activeTab === "ushers" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-[#181715]">
                      Staff &amp; Usher Permissions
                    </h2>
                    <p className="text-xs text-[#6E6A63]">
                      Ushers can only verify and check in guests; guest lists
                      and card issuance remain restricted.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUsherModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#181715] px-4 py-2 text-xs font-medium text-[#FAF8F5] hover:bg-[#2C2A27]"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Create Usher Account
                  </button>
                </div>

                <div className="overflow-hidden rounded-3xl border border-[#E5DEC9] bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#EFEAE0] bg-[#FAF8F5] text-[11px] uppercase tracking-wider text-[#7B746B]">
                        <tr>
                          <th className="px-5 py-3.5 font-medium">Name</th>
                          <th className="px-4 py-3.5 font-medium">Role</th>
                          <th className="px-4 py-3.5 font-medium">
                            Assigned Gate
                          </th>
                          <th className="px-4 py-3.5 font-medium">
                            Activity Feed
                          </th>
                          <th className="px-4 py-3.5 font-medium">Status</th>
                          <th className="px-5 py-3.5 text-right font-medium">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0EAE0]">
                        {staffList.map((staff) => (
                          <tr key={staff.id} className="hover:bg-[#FAF8F5]/70">
                            <td className="px-5 py-3.5">
                              <p className="font-medium text-[#181715]">
                                {staff.full_name}
                              </p>
                              <p className="text-[11px] text-[#7B746B]">
                                {staff.email}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                                  staff.role === "admin"
                                    ? "bg-[#181715] text-[#FAF8F5]"
                                    : "bg-[#F3EFE8] text-[#6B5233]"
                                }`}
                              >
                                {staff.role}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-[#55514B]">
                              {staff.assigned_gate || "All Gates"}
                            </td>
                            <td className="px-4 py-3.5">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleToggleStaffField(
                                    staff,
                                    "can_view_activity",
                                  )
                                }
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                  staff.can_view_activity
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {staff.can_view_activity ? "Allowed" : "Hidden"}
                              </button>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                  staff.is_active
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {staff.is_active ? "Active" : "Deactivated"}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              {staff.id !== profile?.id && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleToggleStaffField(
                                      staff,
                                      "is_active",
                                    )
                                  }
                                  className="rounded-full border border-[#D8CFC0] px-3 py-1 text-[11px] font-medium hover:bg-[#FAF8F5]"
                                >
                                  {staff.is_active
                                    ? "Deactivate"
                                    : "Reactivate"}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SETTINGS TAB */}
            {activeTab === "settings" && settings && (
              <form
                onSubmit={handleSaveSettings}
                className="mx-auto max-w-2xl space-y-5 rounded-3xl border border-[#E5DEC9] bg-white p-6 shadow-xs sm:p-8"
              >
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#181715]">
                    System Settings
                  </h2>
                  <p className="mt-1 text-xs text-[#6E6A63]">
                    Control active wedding day and venue check-in rules
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#55514B]">
                      Wedding Title
                    </label>
                    <input
                      type="text"
                      value={settings.wedding_title}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          wedding_title: e.target.value,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#55514B]">
                      Active Event Day (for Ushers)
                    </label>
                    <select
                      value={settings.active_event_day}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          active_event_day: e.target.value as EventDay,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
                    >
                      <option value="Day 1">Day 1</option>
                      <option value="Day 2">Day 2</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#55514B]">
                      Day 1 Label
                    </label>
                    <input
                      type="text"
                      value={settings.day_1_label}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          day_1_label: e.target.value,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#55514B]">
                      Day 2 Label
                    </label>
                    <input
                      type="text"
                      value={settings.day_2_label}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          day_2_label: e.target.value,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl bg-[#FAF8F5] p-4">
                  <label className="flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-medium text-[#181715]">
                        Require Confirmed RSVP for Check-In
                      </p>
                      <p className="text-[#6E6A63]">
                        Block check-in if guest RSVP is still pending or
                        declined
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.require_confirmed_rsvp}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          require_confirmed_rsvp: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#181715]"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-medium text-[#181715]">
                        Allow Usher Activity Feed
                      </p>
                      <p className="text-[#6E6A63]">
                        Let permitted ushers view recent check-in activity at
                        the venue
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.allow_usher_activity_feed}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          allow_usher_activity_feed: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#181715]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="rounded-full bg-[#181715] px-6 py-2.5 text-xs font-medium text-[#FAF8F5] hover:bg-[#2C2A27] disabled:opacity-50"
                >
                  {savingSettings ? "Saving..." : "Save Settings"}
                </button>
              </form>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* CREATE / EDIT GUEST MODAL */}
      <ModalShell
        open={guestModalOpen}
        onClose={() => setGuestModalOpen(false)}
        title={guestForm.id ? "Edit Guest Record" : "Add Wedding Guest"}
      >
        <form onSubmit={handleSaveGuest} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#55514B]">
                First Name *
              </label>
              <input
                type="text"
                required
                value={guestForm.first_name}
                onChange={(e) =>
                  setGuestForm({ ...guestForm, first_name: e.target.value })
                }
                placeholder="e.g. Chidi"
                className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#55514B]">
                Last Name *
              </label>
              <input
                type="text"
                required
                value={guestForm.last_name}
                onChange={(e) =>
                  setGuestForm({ ...guestForm, last_name: e.target.value })
                }
                placeholder="e.g. Nwosu"
                className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          <div className="w-full grid grid-cols-2 gap-3 items-center justify-between">
            <div>
              <label className="block text-xs font-medium text-[#55514B]">
                Day Invited For *
              </label>
              <select
                value={guestForm.day_invited}
                onChange={(e) => {
                  const nextDay = e.target.value as DayInvited;
                  setGuestForm({
                    ...guestForm,
                    day_invited: nextDay,
                    day1_time:
                      nextDay === "Day 1"
                        ? guestForm.day1_time || "12:00 PM"
                        : "",
                  });
                }}
                className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
              >
                <option value="Day 1">Day 1</option>
                <option value="Day 2">Day 2</option>
                <option value="Both">Both</option>
              </select>
            </div>
            {guestForm.day_invited === "Day 1" && (
              <div>
                <label className="block text-xs font-medium text-[#55514B]">
                  Day 1 Time (12 PM – 2 PM) *
                </label>
                <select
                  required
                  value={guestForm.day1_time || "12:00 PM"}
                  onChange={(e) =>
                    setGuestForm({
                      ...guestForm,
                      day1_time: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
                >
                  {DAY1_TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#55514B]">
                Table Assignment
              </label>
              <input
                type="text"
                value={guestForm.table_assignment}
                onChange={(e) =>
                  setGuestForm({
                    ...guestForm,
                    table_assignment: e.target.value,
                  })
                }
                placeholder="e.g. VIP 2"
                className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/*
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#55514B]">
                RSVP Status
              </label>
              <select
                value={guestForm.rsvp_status}
                onChange={(e) =>
                  setGuestForm({
                    ...guestForm,
                    rsvp_status: e.target.value as RsvpStatus,
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="declined">Declined</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#55514B]">
                Table Assignment
              </label>
              <input
                type="text"
                value={guestForm.table_assignment}
                onChange={(e) =>
                  setGuestForm({ ...guestForm, table_assignment: e.target.value })
                }
                placeholder="e.g. VIP 2"
                className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#55514B]">
                Party Size
              </label>
              <input
                type="number"
                min={1}
                value={guestForm.party_size}
                onChange={(e) =>
                  setGuestForm({
                    ...guestForm,
                    party_size: Math.max(1, parseInt(e.target.value || "1", 10)),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#55514B]">
                Email (Admin Only)
              </label>
              <input
                type="email"
                value={guestForm.email}
                onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#55514B]">
                Phone (Admin Only)
              </label>
              <input
                type="tel"
                value={guestForm.phone}
                onChange={(e) => setGuestForm({ ...guestForm, phone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          */}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGuestModalOpen(false)}
              className="rounded-full border border-[#D8CFC0] px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingGuest}
              className="rounded-full bg-[#181715] px-5 py-2 text-xs font-medium text-[#FAF8F5] hover:bg-[#2C2A27] disabled:opacity-50"
            >
              {savingGuest
                ? "Saving..."
                : guestForm.id
                  ? "Save Changes"
                  : "Create & Issue Card"}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* CSV IMPORT MODAL */}
      <ModalShell
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="Import Guest List (CSV)"
      >
        <form onSubmit={handleImportCsv} className="space-y-4">
          <p className="text-xs text-[#6E6A63]">
            Paste CSV rows below. Each guest automatically receives an active QR
            &amp; access code card.
          </p>
          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] p-3 font-mono text-xs text-[#181715] focus:border-[#B08D57] focus:bg-white focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportModalOpen(false)}
              className="rounded-full border border-[#D8CFC0] px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={importingCsv}
              className="rounded-full bg-[#181715] px-5 py-2 text-xs font-medium text-[#FAF8F5] disabled:opacity-50"
            >
              {importingCsv ? "Importing..." : "Import Guests"}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* ACCESS CARD PREVIEW MODAL (Printable) */}
      <ModalShell
        open={Boolean(cardModalGuest)}
        onClose={() => setCardModalGuest(null)}
        title="Guest Access Card"
        printable
      >
        {cardModalGuest && (
          <AccessCardPreview
            guestName={cardModalGuest.guest.full_name}
            dayInvited={cardModalGuest.guest.day_invited}
            tableAssignment={cardModalGuest.guest.table_assignment}
            partySize={cardModalGuest.guest.party_size}
            weddingTitle={settings?.wedding_title ?? "Ope 2027"}
            card={cardModalGuest.card}
          />
        )}
      </ModalShell>

      {/* CREATE USHER MODAL */}
      <ModalShell
        open={usherModalOpen}
        onClose={() => setUsherModalOpen(false)}
        title="Create Usher Account"
      >
        <form onSubmit={handleCreateUsher} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#55514B]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={usherForm.full_name}
              onChange={(e) =>
                setUsherForm({ ...usherForm, full_name: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#55514B]">
              Email *
            </label>
            <input
              type="email"
              required
              value={usherForm.email}
              onChange={(e) =>
                setUsherForm({ ...usherForm, email: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#55514B]">
              Temporary Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={usherForm.password}
              onChange={(e) =>
                setUsherForm({ ...usherForm, password: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#55514B]">
              Assigned Gate
            </label>
            <input
              type="text"
              value={usherForm.assigned_gate}
              onChange={(e) =>
                setUsherForm({ ...usherForm, assigned_gate: e.target.value })
              }
              placeholder="e.g. Main Entrance"
              className="mt-1 w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B08D57] focus:bg-white focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#55514B]">
            <input
              type="checkbox"
              checked={usherForm.can_view_activity}
              onChange={(e) =>
                setUsherForm({
                  ...usherForm,
                  can_view_activity: e.target.checked,
                })
              }
              className="h-4 w-4 accent-[#181715]"
            />
            Allow viewing live check-in activity feed
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUsherModalOpen(false)}
              className="rounded-full border border-[#D8CFC0] px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingUsher}
              className="rounded-full bg-[#181715] px-5 py-2 text-xs font-medium text-[#FAF8F5] disabled:opacity-50"
            >
              {creatingUsher ? "Creating..." : "Create Usher"}
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: number;
  sub: string;
  icon: typeof Users;
}) {
  return (
    <div className="rounded-3xl border border-[#E5DEC9] bg-white p-5 py-3 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[0.16em] text-[#7B746B]">
          {label}
        </span>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF6EE] text-[#B08D57]">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className=" font-serif text-4xl font-semibold text-[#181715]">
        {value}
      </p>
      <p className=" text-xs text-[#6E6A63]">{sub}</p>
    </div>
  );
}

function ProgressRow({
  label,
  current,
  total,
}: {
  label: string;
  current: number;
  total: number;
}) {
  const pct =
    total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#181715]">{label}</span>
        <span className="text-[#6E6A63]">
          {current} / {total} ({pct}%)
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F3EFE8]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5 }}
          className="h-full rounded-full bg-[#B08D57]"
        />
      </div>
    </div>
  );
}

function ModalShell({
  open,
  onClose,
  title,
  children,
  printable = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  printable?: boolean;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
            printable ? "" : "no-print"
          }`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="no-print fixed inset-0 bg-[#181715]/40 backdrop-blur-xs"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E5DEC9] bg-white p-6 shadow-xl"
          >
            <div className="no-print mb-4 flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold text-[#181715]">
                {title}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-[#6E6A63] hover:bg-[#F3EFE8]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
