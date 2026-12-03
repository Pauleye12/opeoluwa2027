import { useEffect, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, RotateCcw, X, XCircle } from "lucide-react";
import { isSupabaseConfigured, supabase } from "~/lib/supabase";
import type { DayInvited, RsvpStatus } from "~/types/wedding";

interface RSVPPageProps {
  onReplayOpening?: () => void;
}

interface VerifyRsvpResult {
  matched: boolean;
  guest_name: string | null;
  day_invited: DayInvited | null;
  day1_time: string | null;
  rsvp_status: RsvpStatus | null;
}

const SLIDESHOW_IMAGES = [
  { src: "/photo1.jpeg", alt: "Opeoluwa and Obademilade portrait 1" },
  { src: "/photo6.jpeg", alt: "Opeoluwa and Obademilade portrait 2" },
];

export function RSVPPage({ onReplayOpening }: RSVPPageProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [checking, setChecking] = useState(false);
  const [matchedGuest, setMatchedGuest] = useState<VerifyRsvpResult | null>(
    null,
  );
  const [notFoundModalOpen, setNotFoundModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      if (e.key === "Escape") setNotFoundModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const scrollToRsvpForm = () => {
    const el = document.getElementById("rsvp-form-section");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

    try {
      const { data, error } = await supabase.rpc("verify_guest_rsvp_name", {
        p_full_name: trimmed,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      const row = Array.isArray(data)
        ? (data[0] as VerifyRsvpResult | undefined)
        : undefined;

      if (row?.matched) {
        setMatchedGuest(row);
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
    <div className="min-h-screen w-full bg-cream text-espresso">
      {/* SECTION 1: HERO / SAVE THE DATE */}
      <section className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden px-6 py-12 text-center sm:py-16">
        {/* Subtle Warm Cream & Dusty Terracotta Atmospheric Gradient */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 35%, rgba(214,161,138,0.22) 0%, rgba(246,240,230,0.92) 58%, #EDE3D4 100%)",
          }}
        />

        {/* Subtle Architectural Shapes & Botanical Etching Illustrations */}
        <HeroBackgroundArtwork />

        {/* Top Tag */}
        <p className="relative z-10 font-serif text-base font-black  tracking-[0.24em] text-espresso sm:text-base">
          #TheRoyalO
        </p>

        {/* Center Crest & Names */}
        <div className="relative z-10 my-auto flex flex-col items-center py-8">
          {/* Filigree Oval Monogram Crest */}
          <div className="relative flex h-44 w-36 items-center justify-center rounded-[50%] border-2 border-clay bg-cream shadow-[0_18px_45px_rgba(73,60,50,0.14)] ring-4 ring-terracotta/35 sm:h-52 sm:w-40">
            <div className="flex h-[88%] w-[86%] items-center justify-center rounded-[50%] border border-olive/50">
              <span
                className="text-4xl font-bold text-clay sm:text-5xl"
                style={{ fontFamily: "'Great Vibes', cursive" }}
              >
                O&amp;O
              </span>
            </div>
          </div>

          <h1
            className="mt-8 text-5xl font-bold leading-tight text-espresso sm:text-7xl"
            style={{ fontFamily: "'Great Vibes', cursive" }}
          >
            Opeoluwa &amp;
            <br />
            Obademilade
          </h1>

          <p className="mt-4 font-serif  uppercase font-semibold tracking-[0.28em] text-espresso text-sm sm:text-base">
            Are Getting Married
          </p>

          <button
            type="button"
            onClick={scrollToRsvpForm}
            className="mt-8 rounded-full border border-clay bg-clay px-12 py-3 text-xs font-semibold uppercase tracking-[0.26em] text-cream shadow-md transition hover:bg-[#8F5942]"
          >
            RSVP
          </button>
        </div>

        {/* Bottom Location / Subtitle */}
        <p className="relative z-10 font-serif text-xs uppercase tracking-[0.32em] text-olive sm:text-sm">
          Lagos, Nigeria
        </p>
      </section>

      {/* SECTION 2: RSVP INTRO + AUTOMATIC SMOOTH SLIDESHOW */}
      <section className="mx-auto max-w-2xl px-6 pb-12 pt-10 text-center sm:pt-14">
        <h2 className="font-serif text-4xl font-normal uppercase tracking-[0.18em] text-espresso sm:text-5xl">
          RSVP
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-espresso/80 sm:text-base">
          We are so honored to share this most significant chapter of our lives
          with you. Please confirm your attendance below.
        </p>

        {/* Rounded-Arch Automatic Slideshow */}
        <div className="relative mx-auto mt-8 aspect-4/5 w-full max-w-md overflow-hidden rounded-[2.5rem] border-2 border-olive/45 bg-terracotta/25 shadow-xl">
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
                  idx === slideIndex ? "w-6 bg-cream" : "w-1.5 bg-cream/55"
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
        <div className="mx-auto max-w-md rounded-[2.25rem] border border-terracotta bg-terracotta/45 p-3 shadow-xl sm:p-7">
          <div className="rounded-3xl border border-olive/35 bg-cream p-6 text-left text-espresso shadow-xs sm:p-8">
            <div className="text-center">
              <h3 className="font-serif text-xl font-semibold text-espresso">
                Love in full bloom.
              </h3>
              <p className="mt-0.5 font-serif text-sm text-olive">
                Opeoluwa &amp; Obademilade
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-espresso">
                  Will you be joining us?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-espresso/75">
                  Please enter your full name. It must match the name saved on
                  the guest list.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rsvp-first-name"
                    className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-olive"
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
                    className="mt-1.5 w-full rounded-xl border border-terracotta bg-white px-4 py-3 text-sm text-espresso placeholder:text-espresso/40 focus:border-clay focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rsvp-last-name"
                    className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-olive"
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
                    className="mt-1.5 w-full rounded-xl border border-terracotta bg-white px-4 py-3 text-sm text-espresso placeholder:text-espresso/40 focus:border-clay focus:outline-none"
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
                className="w-full rounded-full bg-clay py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-cream transition hover:bg-[#8F5942] disabled:opacity-50"
              >
                {checking ? "Checking Guest List..." : "Continue"}
              </button>
            </form>

            {/* Simple Success Message when name matches */}
            <AnimatePresence>
              {matchedGuest?.matched && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-5 flex items-start gap-3 rounded-2xl border border-olive/50 bg-olive/12 p-4 text-espresso"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-olive" />
                  <div>
                    <p className="text-sm font-semibold">
                      Welcome, {matchedGuest.guest_name}!
                    </p>
                    <p className="mt-1 text-xs text-espresso/85">
                      Your name is confirmed on our guest list
                      {matchedGuest.day_invited
                        ? ` (${
                            matchedGuest.day_invited === "Both"
                              ? "Day 1 & Day 2"
                              : matchedGuest.day_invited === "Day 1" &&
                                  matchedGuest.day1_time
                                ? `Day 1 • ${matchedGuest.day1_time}`
                                : matchedGuest.day_invited
                          })`
                        : ""}
                      .
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer Actions */}
        {/* <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {onReplayOpening && (
            <button
              type="button"
              onClick={onReplayOpening}
              className="inline-flex items-center gap-1.5 rounded-full border border-olive/50 bg-cream px-5 py-2.5 text-xs font-medium text-espresso transition hover:bg-terracotta/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Opening
            </button>
          )}
          <Link
            to="/login"
            className="inline-flex items-center rounded-full border border-clay bg-clay px-5 py-2.5 text-xs font-medium text-cream transition hover:bg-[#8F5942]"
          >
            Staff &amp; Admin Portal
          </Link>
        </div> */}
      </section>

      {/* NOT FOUND MODAL */}
      <AnimatePresence>
        {notFoundModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNotFoundModalOpen(false)}
              className="fixed inset-0 bg-[#493C32]/60 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Guest Not Found"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-sm rounded-3xl border border-olive/50 bg-cream p-7 text-center text-espresso shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setNotFoundModalOpen(false)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-full p-1.5 text-espresso/70 hover:bg-terracotta/30"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-terracotta/35 text-clay">
                <XCircle className="h-6 w-6" />
              </div>

              <h3 className="font-serif text-2xl font-semibold text-espresso">
                Name Not Found
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-espresso/85">
                Couldn&rsquo;t find this name on the guest list, please contact
                the couples for clarifications
              </p>

              <button
                type="button"
                onClick={() => setNotFoundModalOpen(false)}
                className="mt-6 w-full rounded-full bg-clay py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-cream transition hover:bg-[#8F5942]"
              >
                Try Again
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
      {/* Diffused Dusty Terracotta & Olive Atmospheric Glow */}
      <div
        className="absolute left-1/2 top-[34%] h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(214,161,138,0.24) 0%, rgba(120,130,103,0.1) 48%, transparent 72%)",
        }}
      />

      {/* Concentric Hairline Halo Rings Behind the Crest */}
      <div className="absolute left-1/2 top-[34%] h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-olive/20 sm:h-[440px] sm:w-[440px]" />
      <div className="absolute left-1/2 top-[34%] h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-terracotta/25 sm:h-[560px] sm:w-[560px]" />

      {/* Architectural Cathedral Arch Frame */}
      <div className="absolute inset-x-4 bottom-4 top-4 rounded-t-[999px] border border-olive/25 sm:inset-x-10 sm:bottom-8 sm:top-8" />
      <div className="absolute inset-x-6 bottom-6 top-6 rounded-t-[999px] border border-terracotta/30 sm:inset-x-12 sm:bottom-10 sm:top-10" />

      {/* Fine-Line Botanical Engraving — Top Left */}
      <svg
        viewBox="0 0 320 420"
        className="absolute -left-10 -top-6 h-72 w-56 text-olive opacity-[0.22] sm:left-0 sm:top-0 sm:h-96 sm:w-72"
        fill="none"
      >
        <path
          d="M 10 380 C 30 270, 85 180, 180 65"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M 42 295 C 95 270, 145 245, 205 205"
          stroke="#A66B52"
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
          stroke="#A66B52"
          strokeWidth="0.9"
        />
        <path
          d="M 178 68 C 195 22, 245 18, 255 58 C 232 82, 198 84, 178 68 Z"
          stroke="#493C32"
          strokeWidth="1.1"
        />
        <path
          d="M 205 205 C 238 178, 275 190, 265 224 C 240 232, 215 222, 205 205 Z"
          stroke="#493C32"
          strokeWidth="1"
        />
      </svg>

      {/* Fine-Line Botanical Engraving — Bottom Right */}
      <svg
        viewBox="0 0 320 420"
        className="absolute -bottom-8 -right-10 h-72 w-56 rotate-180 text-olive opacity-[0.22] sm:bottom-0 sm:right-0 sm:h-96 sm:w-72"
        fill="none"
      >
        <path
          d="M 10 380 C 30 270, 85 180, 180 65"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M 42 295 C 95 270, 145 245, 205 205"
          stroke="#A66B52"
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
          stroke="#493C32"
          strokeWidth="1.1"
        />
      </svg>

      {/* Subtle Diamond Accent Point */}
      <div className="absolute left-1/2 top-8 h-2 w-2 -translate-x-1/2 rotate-45 border border-clay/55 sm:top-12" />
    </div>
  );
}

export default RSVPPage;
