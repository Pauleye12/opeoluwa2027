import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, LogOut, ShieldCheck } from "lucide-react";
import type { Route } from "./+types/checkin";
import { fetchMyStaffProfile, isSupabaseConfigured, supabase } from "~/lib/supabase";
import { CheckInConsole } from "~/components/CheckInConsole";
import type { StaffProfile, SystemSettings } from "~/types/wedding";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Venue Check-In — Ope 2027" }];
}

export default function CheckInPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }

      const staff = await fetchMyStaffProfile();
      if (!staff || !staff.is_active) {
        navigate("/login", { replace: true });
        return;
      }

      setProfile(staff);

      const { data: settingsData } = await supabase
        .from("system_settings")
        .select("*")
        .eq("id", 1)
        .single();

      if (settingsData) {
        setSettings(settingsData as SystemSettings);
      }
      setLoading(false);
    };
    void init();
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5]">
        <p className="text-sm text-[#6E6A63]">Loading check-in station...</p>
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] p-6">
        <div className="max-w-md rounded-2xl border border-[#E5DEC9] bg-white p-6 text-center">
          <h1 className="font-serif text-2xl font-semibold">Supabase Not Configured</h1>
          <p className="mt-2 text-sm text-[#6E6A63]">
            Configure <code>VITE_SUPABASE_URL</code> and{" "}
            <code>VITE_SUPABASE_ANON_KEY</code> in your <code>.env</code> file to use
            the venue check-in portal.
          </p>
        </div>
      </div>
    );
  }

  const canViewActivity =
    profile?.role === "admin" ||
    Boolean(profile?.can_view_activity && settings?.allow_usher_activity_feed);

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <header className="sticky top-0 z-20 border-b border-[#E5DEC9] bg-[#FAF8F5]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            {profile?.role === "admin" && (
              <Link
                to="/admin"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8CFC0] bg-white text-[#181715] hover:bg-[#F3EFE8]"
                title="Back to Admin Dashboard"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
            )}
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#8C6D46]">
                {settings?.wedding_title ?? "Ope 2027"} • Venue Check-In
              </p>
              <h1 className="font-serif text-xl font-semibold text-[#181715] sm:text-2xl">
                {settings?.active_event_day === "Day 2"
                  ? settings.day_2_label
                  : settings?.day_1_label ?? "Guest Check-In"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-[#181715]">{profile?.full_name}</p>
              <p className="inline-flex items-center gap-1 text-[11px] text-[#6E6A63]">
                <ShieldCheck className="h-3 w-3 text-[#B08D57]" />
                {profile?.role === "admin" ? "Administrator" : "Usher"}
                {profile?.assigned_gate ? ` • ${profile.assigned_gate}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC0] bg-white px-3.5 py-2 text-xs font-medium text-[#181715] hover:bg-[#F3EFE8]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <CheckInConsole
          settings={settings}
          allowDayOverride={profile?.role === "admin"}
          canViewActivity={canViewActivity}
        />
      </main>
    </div>
  );
}
