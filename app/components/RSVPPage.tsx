import { useEffect, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CheckCircle2, X, XCircle } from "lucide-react";
import { isSupabaseConfigured, supabase } from "~/lib/supabase";
import { GuestAccessCardOverlay } from "~/components/GuestAccessCardOverlay";
import type { DayInvited, RsvpStatus } from "~/types/wedding";

const RSVP_STORAGE_KEY = "ope2027_rsvp_guest";

interface RSVPPageProps {
  onReplayOpening?: () => void;
  isOpeningComplete?: boolean;
}

interface VerifyRsvpResult {
  matched: boolean;
  guest_name: string | null;
  day_invited: DayInvited | null;
  day1_time: string | null;
  rsvp_status: RsvpStatus | null;
  access_code: string | null;
  qr_token: string | null;
  kids?: number | null;
}

const SLIDESHOW_IMAGES = [
  { src: "/photo1.jpeg", alt: "Opeoluwa and Obademilade portrait 1" },
  { src: "/photo6.jpeg", alt: "Opeoluwa and Obademilade portrait 2" },
];

export function RSVPPage({
  onReplayOpening,
  isOpeningComplete = false,
}: RSVPPageProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [checking, setChecking] = useState(false);
  const [matchedGuest, setMatchedGuest] = useState<VerifyRsvpResult | null>(
    null,
  );
  const [accessCode, setAccessCode] = useState<string | null>(null);
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [notFoundModalOpen, setNotFoundModalOpen] = useState(false);
  const [declinedModalOpen, setDeclinedModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [kidsCount, setKidsCount] = useState("0");
  const [savingKids, setSavingKids] = useState(false);
  const [kidsSaved, setKidsSaved] = useState(false);
  const [kidsError, setKidsError] = useState<string | null>(null);

  // Restore persisted RSVP confirmation from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RSVP_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as VerifyRsvpResult;
      if (
        parsed?.matched &&
        parsed.guest_name &&
        parsed.rsvp_status === "confirmed"
      ) {
        setMatchedGuest(parsed);
        setAccessCode(parsed.access_code ?? null);
        setQrToken(parsed.qr_token ?? null);
        if (typeof parsed.kids === "number") {
          setKidsCount(String(parsed.kids));
          setKidsSaved(true);
        }
        const parts = parsed.guest_name.trim().split(/\s+/);
        setFirstName(parts[0] ?? "");
        setLastName(parts.slice(1).join(" "));
      }
    } catch {
      // Ignore malformed localStorage entries
    }
  }, []);

  // Automatic smooth slideshow
  useEffect(() => {
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDESHOW_IMAGES.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  // Close not-found modal on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotFoundModalOpen(false);
        setDeclinedModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const scrollToRsvpForm = () => {
    const el = document.getElementById("rsvp-form-section");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSaveKids = async () => {
    if (!matchedGuest?.guest_name || savingKids) return;
    const parsedKids = Math.max(0, parseInt(kidsCount || "0", 10) || 0);
    setSavingKids(true);
    setKidsError(null);
    setKidsSaved(false);

    try {
      const { data, error } = await supabase.rpc("update_guest_kids_count", {
        p_full_name: matchedGuest.guest_name,
        p_kids: parsedKids,
      });

      if (error) {
        setKidsError(error.message);
        return;
      }

      const row = Array.isArray(data)
        ? (data[0] as { updated: boolean; kids: number | null } | undefined)
        : undefined;

      if (!row?.updated) {
        setKidsError("Could not update kids count.");
        return;
      }

      const updatedGuest: VerifyRsvpResult = {
        ...matchedGuest,
        kids: row.kids ?? parsedKids,
      };
      setMatchedGuest(updatedGuest);
      setKidsSaved(true);
      try {
        window.localStorage.setItem(
          RSVP_STORAGE_KEY,
          JSON.stringify({
            ...updatedGuest,
            persisted_at: new Date().toISOString(),
          }),
        );
      } catch {
        // ignore
      }
    } catch (err) {
      setKidsError(
        err instanceof Error ? err.message : "Failed to save kids count.",
      );
    } finally {
      setSavingKids(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const response = (e.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    const rsvpStatus: RsvpStatus =
      response?.value === "declined" ? "declined" : "confirmed";
    const trimmed = [firstName.trim(), lastName.trim()]
      .filter(Boolean)
      .join(" ");
    if (!trimmed) return;

    if (!isSupabaseConfigured) {
      setErrorMsg("Supabase is not configured yet.");
      return;
    }

    setChecking(true);
    setErrorMsg(null);
    setMatchedGuest(null);
    setAccessCode(null);
    setQrToken(null);

    try {
      const { data, error } = await supabase.rpc("respond_to_guest_rsvp", {
        p_full_name: trimmed,
        p_rsvp_status: rsvpStatus,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      const row = Array.isArray(data)
        ? (data[0] as VerifyRsvpResult | undefined)
        : undefined;

      if (row?.matched) {
        if (rsvpStatus === "declined") {
          try {
            window.localStorage.removeItem(RSVP_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
          setDeclinedModalOpen(true);
          return;
        }
        setMatchedGuest(row);
        setAccessCode(row.access_code ?? null);
        setQrToken(row.qr_token ?? null);
        try {
          window.localStorage.setItem(
            RSVP_STORAGE_KEY,
            JSON.stringify({
              ...row,
              access_code: row.access_code ?? null,
              qr_token: row.qr_token ?? null,
              persisted_at: new Date().toISOString(),
            }),
          );
        } catch {
          // Ignore storage quota errors
        }
      } else {
        setNotFoundModalOpen(true);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to verify name.",
      );
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-ivory text-dark-brown">
      {/* SECTION 1: HERO / SAVE THE DATE */}
      <section className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden px-6 py-12 text-center sm:py-16">
        {/* Subtle Ivory & Antique Gold Atmospheric Gradient */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 35%, rgba(197,161,91,0.14) 0%, rgba(247,243,233,0.94) 58%, #EFE9DA 100%)",
          }}
        />

        {/* Subtle Architectural Shapes & Botanical Etching Illustrations */}
        <HeroBackgroundArtwork />

        {/* Top Tag */}
        <p className="relative z-10  text-xs font-semibold uppercase tracking-[0.34em] text-muted-green sm:text-sm">
          #TheRoyalO
        </p>

        {/* Center Crest & Names */}
        <div className="relative z-10 my-auto flex flex-col items-center py-8">
          {/* Filigree Oval Monogram Crest */}
          <div className="relative flex h-44 w-36 items-center justify-center rounded-[50%] border-2 border-antique-gold bg-muted-green shadow-[0_18px_45px_rgba(23,75,58,0.12)] ring-4 ring-antique-gold/25 sm:h-52 sm:w-40">
            <div className="flex h-[88%] w-[86%] items-center justify-center rounded-[50%] border border-ivory/35">
              <span
                className="text-4xl font-bold text-emerald sm:text-5xl px-3 flex justify-center items-center "
                style={{ fontFamily: "'Great Vibes', cursive" }}
              >
                <img className="object-center" src="/logo.png" alt="" />
              </span>
            </div>
          </div>

          <h1
            className="mt-8 text-5xl font-bold leading-tight text-muted-green sm:text-7xl"
            style={{ fontFamily: "'Great Vibes', cursive" }}
          >
            Opeoluwa &amp;
            <br />
            Obademilade
          </h1>

          <p className="mt-4 text-sm font-extrabold uppercase tracking-[0.28em] text-dark-brown sm:text-base">
            Are Getting Married
          </p>

          <button
            type="button"
            onClick={scrollToRsvpForm}
            className="mt-8 rounded-full border border-antique-gold bg-emerald px-12 py-3 text-xs font-semibold uppercase tracking-[0.26em] text-ivory shadow-md transition hover:bg-muted-green"
          >
            RSVP
          </button>
        </div>

        {/* Bottom Location / Subtitle */}
        <p className="relative z-10 font-serif text-xs uppercase tracking-[0.32em] text-dark-brown sm:text-sm">
          Lagos, Nigeria
        </p>
      </section>

      {/* SECTION 2: RSVP INTRO + AUTOMATIC SMOOTH SLIDESHOW */}
      <section className="mx-auto max-w-2xl px-6 pb-12 pt-10 text-center sm:pt-14">
        <h2 className="font-serif text-4xl font-normal uppercase tracking-[0.18em] text-muted-green sm:text-5xl">
          RSVP
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-dark-brown/85 sm:text-base">
          We are so honored to share this most significant chapter of our lives
          with you. Please confirm your attendance below.
        </p>

        {/* Rounded-Arch Automatic Slideshow */}
        <div className="relative mx-auto mt-8 aspect-4/5 w-full max-w-md overflow-hidden rounded-[2.5rem] border-2 border-antique-gold/70 bg-[#EFE9DA] shadow-xl">
          <AnimatePresence mode="sync">
            <motion.img
              key={SLIDESHOW_IMAGES[slideIndex].src}
              src={SLIDESHOW_IMAGES[slideIndex].src}
              alt={SLIDESHOW_IMAGES[slideIndex].alt}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2, ease: "easeInOut" }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>

          {/* Subtle Slide Indicators */}
          <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-2">
            {SLIDESHOW_IMAGES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`View photo ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === slideIndex ? "w-6 bg-ivory" : "w-1.5 bg-ivory/55"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: RSVP NAME VERIFICATION CARD */}
      <section
        id="rsvp-form-section"
        className="mx-auto max-w-2xl px-6 pb-16 pt-4 text-center"
      >
        <div className="mx-auto max-w-md rounded-[2.25rem] border border-antique-gold/70 bg-[#EFE9DA] p-3 shadow-xl sm:p-7">
          <div className="rounded-3xl border border-antique-gold/45 bg-ivory p-6 text-left text-dark-brown shadow-xs sm:p-8">
            <div className="text-center">
              <h3 className="font-serif text-xl font-semibold text-muted-green">
                Love in full bloom.
              </h3>
              <p className="mt-0.5 font-serif text-sm text-antique-gold">
                Opeoluwa &amp; Obademilade
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-dark-brown">
                  Will you be joining us?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-dark-brown/75">
                  Please enter your full name. It must match the name saved on
                  the guest list.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rsvp-first-name"
                    className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-green"
                  >
                    First Name
                  </label>
                  <input
                    id="rsvp-first-name"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    className="mt-1.5 w-full rounded-xl border border-antique-gold/70 bg-white px-4 py-3 text-sm text-dark-brown placeholder:text-dark-brown/40 focus:border-emerald focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rsvp-last-name"
                    className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-green"
                  >
                    Last Name
                  </label>
                  <input
                    id="rsvp-last-name"
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name"
                    className="mt-1.5 w-full rounded-xl border border-antique-gold/70 bg-white px-4 py-3 text-sm text-dark-brown placeholder:text-dark-brown/40 focus:border-emerald focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={checking || !firstName.trim() || !lastName.trim()}
                className="w-full rounded-full bg-emerald py-3 text-xs font-semibold tracking-[0.2em] text-ivory transition hover:bg-muted-green disabled:opacity-50"
              >
                {checking ? "Checking Guest List..." : "Yes, I will be there"}
              </button>
              <button
                type="submit"
                value="declined"
                disabled={checking || !firstName.trim() || !lastName.trim()}
                className="w-full rounded-full border border-antique-gold bg-ivory py-3 text-xs font-semibold  tracking-[0.12em] text-muted-green transition hover:bg-[#EFE9DA] disabled:opacity-50"
              >
                {checking
                  ? "Checking Guest List..."
                  : "No, I will not be available"}
              </button>
            </form>
          </div>
        </div>

        {/* Success Message & Prefilled Access Card when name matches */}
        <AnimatePresence>
          {matchedGuest?.matched &&
            isOpeningComplete &&
            matchedGuest.rsvp_status === "confirmed" &&
            matchedGuest.guest_name &&
            matchedGuest.day_invited && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setDeclinedModalOpen(false)}
                  className="fixed inset-0 bg-dark-brown/60 backdrop-blur-xs"
                />
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label="RSVP confirmed"
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="relative z-10 w-full max-w-sm rounded-3xl border border-antique-gold/70 bg-ivory p-7 text-center text-dark-brown shadow-2xl"
                >
                  <div className="flex flex-col items-start justify-between gap-0 text-dark-brown">
                    <div className="flex items-center justify-between w-full gap-3">
                      <CheckCircle2 className=" h-5 w-5 shrink-0 text-muted-green" />
                      <div className="flex flex-col items-center">
                        <p className=" font-semibold text-muted-green">
                          Welcome, {matchedGuest.guest_name}!
                        </p>

                        <p className="mt-1 text-xs text-dark-brown/85"></p>
                      </div>
                      <div></div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMatchedGuest(null);
                        setAccessCode(null);
                        setQrToken(null);
                        setFirstName("");
                        setLastName("");
                        setKidsCount("0");
                        setKidsSaved(false);
                        setKidsError(null);
                        try {
                          window.localStorage.removeItem(RSVP_STORAGE_KEY);
                          scrollToRsvpForm();
                        } catch {
                          // ignore
                        }
                      }}
                      className="shrink-0 text-[11px] font-medium text-muted-green underline hover:text-emerald w-full text-center "
                    >
                      Not you? Change
                    </button>
                    {(matchedGuest.day_invited === "Day 2" ||
                      matchedGuest.day_invited === "Both") && (
                      <div className="mt-4 w-full   text-left">
                        <label
                          htmlFor="rsvp-kids-count"
                          className="block text-xs font-semibold text-dark-brown"
                        >
                          Are you coming with Kids? How many?
                        </label>
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            id="rsvp-kids-count"
                            type="number"
                            min={0}
                            max={20}
                            value={kidsCount}
                            onChange={(e) => {
                              setKidsCount(e.target.value);
                              setKidsSaved(false);
                              setKidsError(null);
                            }}
                            className="w-full rounded-xl border border-antique-gold/70 bg-white px-3 py-2 text-sm text-dark-brown focus:border-emerald focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={savingKids}
                            onClick={() => void handleSaveKids()}
                            aria-label="Save number of kids"
                            title="Save number of kids"
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald text-ivory transition hover:bg-muted-green disabled:opacity-50"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2 ">
                          {matchedGuest.day_invited === "Both" && (
                            <p className="mt-1.5 text-[11px] font-medium text-muted-green">
                              Kids are only for Day 2!!!
                            </p>
                          )}
                          {kidsSaved && (
                            <p className="mt-1.5 text-[11px] font-medium text-muted-green">
                              Saved ({kidsCount || 0})
                            </p>
                          )}
                          {kidsError && (
                            <p className="mt-1.5 text-[11px] text-red-600">
                              {kidsError}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="mt-5 flex w-full flex-col items-center gap-2.5 text-center text-sm text-dark-brown/85">
                      <p>
                        Please proceed to the main website for more details and
                        to download your personalized access card:
                      </p>
                      <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
                        {(matchedGuest.day_invited === "Day 1" ||
                          matchedGuest.day_invited === "Both") && (
                          <Link
                            to="/april1"
                            className="inline-flex items-center rounded-full bg-emerald px-4 py-2 text-xs font-semibold tracking-wider text-ivory transition hover:bg-muted-green"
                          >
                            {matchedGuest.day_invited === "Both"
                              ? "Day 1"
                              : " Here →"}
                          </Link>
                        )}
                        {(matchedGuest.day_invited === "Day 2" ||
                          matchedGuest.day_invited === "Both") && (
                          <Link
                            to="/april3"
                            className="inline-flex items-center rounded-full border border-antique-gold bg-ivory px-4 py-2 text-xs font-semibold tracking-wider text-emerald transition hover:bg-[#EFE9DA]"
                          >
                            {matchedGuest.day_invited === "Both"
                              ? "Day 2"
                              : " Here →"}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
        </AnimatePresence>

        {/* Footer Actions */}
        {/* <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {onReplayOpening && (
            <button
              type="button"
              onClick={onReplayOpening}
              className="inline-flex items-center gap-1.5 rounded-full border border-antique-gold/70 bg-ivory px-5 py-2.5 text-xs font-medium text-dark-brown transition hover:bg-[#EFE9DA]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Opening
            </button>
          )}
          <Link
            to="/login"
            className="inline-flex items-center rounded-full border border-emerald bg-emerald px-5 py-2.5 text-xs font-medium text-ivory transition hover:bg-muted-green"
          >
            Staff &amp; Admin Portal
          </Link>
        </div> */}
      </section>

      {/* NOT FOUND MODAL */}
      <AnimatePresence>
        {notFoundModalOpen && isOpeningComplete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNotFoundModalOpen(false)}
              className="fixed inset-0 bg-dark-brown/60 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Guest Not Found"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-sm rounded-3xl border border-antique-gold/70 bg-ivory p-7 text-center text-dark-brown shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setNotFoundModalOpen(false)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-full p-1.5 text-dark-brown/70 hover:bg-antique-gold/20"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-antique-gold/20 text-emerald">
                <XCircle className="h-6 w-6" />
              </div>

              <h3 className="font-serif text-2xl font-semibold text-muted-green">
                Name Not Found
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-dark-brown/85">
                Couldn&rsquo;t find this name on the guest list, please contact
                the couples for clarifications
              </p>

              <button
                type="button"
                onClick={() => setNotFoundModalOpen(false)}
                className="mt-6 w-full rounded-full bg-emerald py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-muted-green"
              >
                Try Again
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DECLINED RSVP MODAL */}
      <AnimatePresence>
        {declinedModalOpen && isOpeningComplete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeclinedModalOpen(false)}
              className="fixed inset-0 bg-dark-brown/60 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="RSVP declined"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative z-10 w-full max-w-sm rounded-3xl border border-antique-gold/70 bg-ivory p-7 text-center text-dark-brown shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setDeclinedModalOpen(false)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-full p-1.5 text-dark-brown/70 hover:bg-antique-gold/20"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-antique-gold/20 text-emerald">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="font-serif text-2xl font-semibold text-muted-green">
                RSVP received
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-dark-brown/85">
                We are sorry you will not be available to join us in our
                celebration, but we appreciate the thoughts.
              </p>
              <button
                type="button"
                onClick={() => setDeclinedModalOpen(false)}
                className="mt-6 w-full rounded-full bg-emerald py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-muted-green"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function HeroBackgroundArtwork() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Diffused Antique Gold & Muted Green Atmospheric Glow */}
      <div
        className="absolute left-1/2 top-[34%] h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(197,161,91,0.2) 0%, rgba(40,99,77,0.08) 48%, transparent 72%)",
        }}
      />

      {/* Concentric Hairline Halo Rings Behind the Crest */}
      <div className="absolute left-1/2 top-[34%] h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-antique-gold/25 sm:h-[440px] sm:w-[440px]" />
      <div className="absolute left-1/2 top-[34%] h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-muted-green/15 sm:h-[560px] sm:w-[560px]" />

      {/* Architectural Cathedral Arch Frame */}
      <div className="absolute inset-x-4 bottom-4 top-4 rounded-t-[999px] border border-antique-gold/30 sm:inset-x-10 sm:bottom-8 sm:top-8" />
      <div className="absolute inset-x-6 bottom-6 top-6 rounded-t-[999px] border border-muted-green/15 sm:inset-x-12 sm:bottom-10 sm:top-10" />

      {/* Fine-Line Botanical Engraving — Top Left */}
      <svg
        viewBox="0 0 320 420"
        className="absolute -left-10 -top-6 h-72 w-56 text-muted-green opacity-[0.18] sm:left-0 sm:top-0 sm:h-96 sm:w-72"
        fill="none"
      >
        <path
          d="M 10 380 C 30 270, 85 180, 180 65"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M 42 295 C 95 270, 145 245, 205 205"
          stroke="#C5A15B"
          strokeWidth="0.9"
        />
        <path
          d="M 55 245 C 25 220, 28 185, 65 180 C 75 205, 72 230, 55 245 Z"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M 98 185 C 65 165, 68 128, 108 122 C 118 148, 114 172, 98 185 Z"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M 145 125 C 122 96, 132 62, 168 62 C 172 90, 162 112, 145 125 Z"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M 118 258 C 148 232, 185 236, 195 268 C 168 278, 138 272, 118 258 Z"
          stroke="#C5A15B"
          strokeWidth="0.9"
        />
        <path
          d="M 178 68 C 195 22, 245 18, 255 58 C 232 82, 198 84, 178 68 Z"
          stroke="#392F25"
          strokeWidth="1.1"
        />
        <path
          d="M 205 205 C 238 178, 275 190, 265 224 C 240 232, 215 222, 205 205 Z"
          stroke="#392F25"
          strokeWidth="1"
        />
      </svg>

      {/* Fine-Line Botanical Engraving — Bottom Right */}
      <svg
        viewBox="0 0 320 420"
        className="absolute -bottom-8 -right-10 h-72 w-56 rotate-180 text-muted-green opacity-[0.18] sm:bottom-0 sm:right-0 sm:h-96 sm:w-72"
        fill="none"
      >
        <path
          d="M 10 380 C 30 270, 85 180, 180 65"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M 42 295 C 95 270, 145 245, 205 205"
          stroke="#C5A15B"
          strokeWidth="0.9"
        />
        <path
          d="M 55 245 C 25 220, 28 185, 65 180 C 75 205, 72 230, 55 245 Z"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M 98 185 C 65 165, 68 128, 108 122 C 118 148, 114 172, 98 185 Z"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M 145 125 C 122 96, 132 62, 168 62 C 172 90, 162 112, 145 125 Z"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M 178 68 C 195 22, 245 18, 255 58 C 232 82, 198 84, 178 68 Z"
          stroke="#392F25"
          strokeWidth="1.1"
        />
      </svg>

      {/* Subtle Diamond Accent Point */}
      <div className="absolute left-1/2 top-8 h-2 w-2 -translate-x-1/2 rotate-45 border border-antique-gold/70 sm:top-12" />
    </div>
  );
}

export default RSVPPage;
