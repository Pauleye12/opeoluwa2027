import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  QrCode,
  Search,
  Sparkles,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { supabase } from "~/lib/supabase";
import { QrScanner } from "~/components/QrScanner";
import type {
  CheckInMethod,
  EventDay,
  LookupAccessCardResult,
  PerformCheckInResult,
  RecentCheckInItem,
  SystemSettings,
} from "~/types/wedding";

interface CheckInConsoleProps {
  settings: SystemSettings | null;
  allowDayOverride?: boolean;
  canViewActivity?: boolean;
  onCheckInSuccess?: () => void;
}

export function CheckInConsole({
  settings,
  allowDayOverride = false,
  canViewActivity = true,
  onCheckInSuccess,
}: CheckInConsoleProps) {
  const [mode, setMode] = useState<"code" | "qr">("code");
  const [selectedDay, setSelectedDay] = useState<EventDay>(
    settings?.active_event_day ?? "Day 1"
  );
  const [codeInput, setCodeInput] = useState("");
  const [lastMethod, setLastMethod] = useState<CheckInMethod>("access_code");
  const [lastQuery, setLastQuery] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);

  const [lookupResult, setLookupResult] = useState<LookupAccessCardResult | null>(null);
  const [checkInFeedback, setCheckInFeedback] = useState<PerformCheckInResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [recentActivity, setRecentActivity] = useState<RecentCheckInItem[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);

  useEffect(() => {
    if (settings?.active_event_day) {
      setSelectedDay(settings.active_event_day);
    }
  }, [settings?.active_event_day]);

  const loadRecentActivity = useCallback(async () => {
    if (!canViewActivity) return;
    setLoadingActivity(true);
    try {
      const { data, error } = await supabase.rpc("get_recent_checkins", {
        p_limit: 15,
      });
      if (!error && Array.isArray(data)) {
        setRecentActivity(data as RecentCheckInItem[]);
      }
    } finally {
      setLoadingActivity(false);
    }
  }, [canViewActivity]);

  useEffect(() => {
    void loadRecentActivity();
  }, [loadRecentActivity]);

  const runLookup = async (query: string, method: CheckInMethod) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    setCheckInFeedback(null);
    setLookingUp(true);
    setLastMethod(method);
    setLastQuery(trimmed);

    try {
      const { data, error } = await supabase.rpc("lookup_access_card", {
        p_query: trimmed,
        p_event_day: selectedDay,
      });

      if (error) {
        setErrorMsg(error.message);
        setLookupResult(null);
        return;
      }

      const row = Array.isArray(data) ? (data[0] as LookupAccessCardResult | undefined) : undefined;
      setLookupResult(row ?? null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setLookingUp(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(codeInput, "access_code");
  };

  const handleQrScan = (decodedText: string) => {
    setCodeInput(decodedText);
    void runLookup(decodedText, "qr");
  };

  const handleConfirmCheckIn = async () => {
    if (!lastQuery || !lookupResult?.eligible) return;
    setCheckingIn(true);
    setErrorMsg(null);

    try {
      const { data, error } = await supabase.rpc("perform_check_in", {
        p_query: lastQuery,
        p_method: lastMethod,
        p_event_day: selectedDay,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      const result = Array.isArray(data) ? (data[0] as PerformCheckInResult | undefined) : undefined;
      if (result) {
        setCheckInFeedback(result);
        if (result.success) {
          // Refresh lookup so card reflects "already checked in"
          await runLookup(lastQuery, lastMethod);
          setCheckInFeedback(result);
          await loadRecentActivity();
          onCheckInSuccess?.();
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Check-in failed");
    } finally {
      setCheckingIn(false);
    }
  };

  const resetLookup = () => {
    setCodeInput("");
    setLookupResult(null);
    setCheckInFeedback(null);
    setErrorMsg(null);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Scanner / Manual Entry + Verification */}
      <div className="space-y-5 lg:col-span-7">
        {/* Controls Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-xs">
          <div className="inline-flex rounded-full bg-[#F3EFE8] p-1">
            <button
              type="button"
              onClick={() => setMode("code")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                mode === "code"
                  ? "bg-[#181715] text-[#FAF8F5] shadow-xs"
                  : "text-[#5C5750] hover:text-[#181715]"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              Access Code
            </button>
            <button
              type="button"
              onClick={() => setMode("qr")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                mode === "qr"
                  ? "bg-[#181715] text-[#FAF8F5] shadow-xs"
                  : "text-[#5C5750] hover:text-[#181715]"
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              Scan QR
            </button>
          </div>

          {allowDayOverride ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#6E6A63]">Check-in Day:</span>
              <select
                value={selectedDay}
                onChange={(e) => {
                  setSelectedDay(e.target.value as EventDay);
                  setLookupResult(null);
                  setCheckInFeedback(null);
                }}
                className="rounded-full border border-[#D8CFC0] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#181715] focus:border-[#B08D57] focus:outline-none"
              >
                <option value="Day 1">Day 1</option>
                <option value="Day 2">Day 2</option>
              </select>
            </div>
          ) : (
            <span className="rounded-full border border-[#DFD5C5] bg-[#FAF6EE] px-3 py-1 text-xs font-medium text-[#8C6D46]">
              Active Event: {selectedDay}
            </span>
          )}
        </div>

        {/* Input / Scanner */}
        {mode === "code" ? (
          <form
            onSubmit={handleManualSubmit}
            className="rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-xs"
          >
            <label
              htmlFor="access-code-input"
              className="block text-xs font-medium uppercase tracking-[0.15em] text-[#6E6A63]"
            >
              Enter Guest Access Code
            </label>
            <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A837A]" />
                <input
                  id="access-code-input"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. OPE-7K9M-2P4X"
                  autoComplete="off"
                  className="w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] py-3 pl-10 pr-4 font-mono text-sm tracking-wider text-[#181715] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#9C958B] focus:border-[#B08D57] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={lookingUp || !codeInput.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#181715] px-6 py-3 text-sm font-medium text-[#FAF8F5] transition hover:bg-[#2C2A27] disabled:opacity-50"
              >
                {lookingUp ? "Verifying..." : "Verify Guest"}
              </button>
            </div>
          </form>
        ) : (
          <QrScanner onScan={handleQrScan} disabled={checkingIn} />
        )}

        {/* Error */}
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Check-in success banner */}
        <AnimatePresence>
          {checkInFeedback?.success && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">
                    {checkInFeedback.guest_name} is checked in!
                  </p>
                  <p className="text-xs text-emerald-700">
                    {checkInFeedback.event_day} •{" "}
                    {checkInFeedback.checked_in_at
                      ? new Date(checkInFeedback.checked_in_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Just now"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetLookup}
                className="rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-emerald-800 shadow-2xs hover:bg-emerald-100"
              >
                Next Guest
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Verification Result Card */}
        <AnimatePresence mode="wait">
          {lookupResult && (
            <motion.div
              key={`${lookupResult.access_card_id ?? "none"}-${lookupResult.eligible}-${lookupResult.already_checked_in}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden rounded-2xl border border-[#E5DEC9] bg-white shadow-sm"
            >
              {!lookupResult.found ? (
                <div className="flex flex-col items-center p-8 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                    <XCircle className="h-6 w-6" />
                  </div>
                  <h4 className="font-serif text-2xl font-semibold text-[#181715]">
                    Access Card Not Found
                  </h4>
                  <p className="mt-1 text-sm text-[#6E6A63]">
                    {lookupResult.status_reason}
                  </p>
                  <button
                    type="button"
                    onClick={resetLookup}
                    className="mt-4 rounded-full border border-[#D8CFC0] px-4 py-1.5 text-xs font-medium text-[#181715] hover:bg-[#FAF8F5]"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <div>
                  {/* Status Banner */}
                  <div
                    className={`flex items-center justify-between px-5 py-3 text-xs font-medium ${
                      lookupResult.eligible
                        ? "bg-emerald-50 text-emerald-800"
                        : lookupResult.already_checked_in
                        ? "bg-amber-50 text-amber-800"
                        : "bg-red-50 text-red-800"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {lookupResult.eligible ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : lookupResult.already_checked_in ? (
                        <Clock className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      {lookupResult.status_reason}
                    </span>
                    <span className="font-mono">{lookupResult.access_code}</span>
                  </div>

                  {/* Guest Minimal Info */}
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.18em] text-[#8C6D46]">
                          Guest Verification
                        </p>
                        <h3 className="mt-1 font-serif text-3xl font-semibold text-[#181715]">
                          {lookupResult.full_name}
                        </h3>
                      </div>
                      <span className="rounded-full border border-[#DFD5C5] bg-[#FAF6EE] px-3.5 py-1 text-xs font-medium text-[#6B5233]">
                        Invited: {lookupResult.day_invited}
                        {lookupResult.day_invited === "Day 1" && lookupResult.day1_time
                          ? ` • ${lookupResult.day1_time}`
                          : ""}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-[#FAF8F5] p-3">
                        <p className="text-[11px] text-[#7B746B]">Table</p>
                        <p className="mt-0.5 text-sm font-medium text-[#181715]">
                          {lookupResult.table_assignment || "Unassigned"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FAF8F5] p-3">
                        <p className="text-[11px] text-[#7B746B]">Party Size</p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-[#181715]">
                          <Users className="h-3.5 w-3.5 text-[#8C6D46]" />
                          {lookupResult.party_size ?? 1}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FAF8F5] p-3">
                        <p className="text-[11px] text-[#7B746B]">RSVP</p>
                        <p className="mt-0.5 text-sm font-medium capitalize text-[#181715]">
                          {lookupResult.rsvp_status}
                        </p>
                      </div>
                    </div>

                    {lookupResult.already_checked_in && lookupResult.checked_in_at && (
                      <p className="mt-4 text-xs text-[#6E6A63]">
                        Checked in at{" "}
                        {new Date(lookupResult.checked_in_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {lookupResult.checked_in_by_name
                          ? ` by ${lookupResult.checked_in_by_name}`
                          : ""}
                        .
                      </p>
                    )}

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleConfirmCheckIn()}
                        disabled={!lookupResult.eligible || checkingIn}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#181715] px-6 py-3.5 text-sm font-medium text-[#FAF8F5] transition hover:bg-[#2C2A27] disabled:cursor-not-allowed disabled:bg-[#D8CFC0] disabled:text-[#7B746B]"
                      >
                        <UserCheck className="h-4 w-4" />
                        {checkingIn
                          ? "Checking In..."
                          : lookupResult.already_checked_in
                          ? "Already Checked In"
                          : `Check In for ${selectedDay}`}
                      </button>
                      <button
                        type="button"
                        onClick={resetLookup}
                        className="rounded-xl border border-[#D8CFC0] px-4 py-3.5 text-sm font-medium text-[#181715] hover:bg-[#FAF8F5]"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right Column: Recent Check-In Activity */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h4 className="font-serif text-xl font-semibold text-[#181715]">
                Recent Check-Ins
              </h4>
              <p className="text-xs text-[#6E6A63]">Live venue arrival feed</p>
            </div>
            {canViewActivity && (
              <button
                type="button"
                onClick={() => void loadRecentActivity()}
                className="rounded-full border border-[#E5DEC9] px-3 py-1 text-xs text-[#55514B] hover:bg-[#FAF8F5]"
              >
                Refresh
              </button>
            )}
          </div>

          {!canViewActivity ? (
            <p className="rounded-xl bg-[#FAF8F5] p-4 text-xs text-[#6E6A63]">
              Check-in activity feed is restricted by administrator settings.
            </p>
          ) : loadingActivity && recentActivity.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#8A837A]">Loading activity...</p>
          ) : recentActivity.length === 0 ? (
            <p className="rounded-xl bg-[#FAF8F5] p-6 text-center text-xs text-[#8A837A]">
              No guests have checked in yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#F0EAE0]">
              {recentActivity.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#181715]">
                      {item.guest_name}
                    </p>
                    <p className="text-xs text-[#7B746B]">
                      {item.event_day}
                      {item.table_assignment ? ` • ${item.table_assignment}` : ""}
                      {item.usher_name ? ` • by ${item.usher_name}` : ""}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-block rounded-full bg-[#F3EFE8] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#6B5233]">
                      {item.method === "qr" ? "QR" : "Code"}
                    </span>
                    <p className="mt-1 text-[11px] text-[#8A837A]">
                      {new Date(item.checked_in_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
