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
  rsvp_status: RsvpStatus | null;
}

const SLIDESHOW_IMAGES = [
  { src: "/photo1.jpeg", alt: "Opeoluwa and Obademilade portrait 1" },
  { src: "/photo6.jpeg", alt: "Opeoluwa and Obademilade portrait 2" },
];

export function RSVPPage({ onReplayOpening }: RSVPPageProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [guestName, setGuestName] = useState("");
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
    const trimmed = guestName.trim();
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
    <div className="min-h-screen w-full bg-[#405746] text-[#F7F4EA]">
      {/* SECTION 1: HERO / SAVE THE DATE */}
      <section className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden px-6 py-12 text-center sm:py-16">
        {/* Subtle atmospheric garden & champagne gradient */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 35%, rgba(168,181,160,0.22) 0%, rgba(64,87,70,0.92) 55%, #2D3F32 100%)",
          }}
        />

        {/* Subtle Architectural Shapes & Botanical Etching Illustrations */}
        <HeroBackgroundArtwork />

        {/* Top Tag */}
        <p className="relative z-10 font-serif font-semibold text-[#E5D9C5] sm:text-sm">
          #TheRoyalO
        </p>

        {/* Center Crest & Names */}
        <div className="relative z-10 my-auto flex flex-col items-center py-8">
          {/* Filigree Oval Monogram Crest */}
          <div className="relative flex h-44 w-36 items-center justify-center rounded-[50%] border-2 border-[#C5A678] bg-[#F7F4EA] shadow-[0_18px_45px_rgba(20,30,22,0.35)] ring-4 ring-[#C5A678]/25 sm:h-52 sm:w-40">
            <div className="flex h-[88%] w-[86%] items-center justify-center rounded-[50%] border border-[#C5A678]/60">
              <span
                className="text-4xl font-bold text-[#405746] sm:text-5xl"
                style={{ fontFamily: "'Great Vibes', cursive" }}
              >
                O&amp;O
              </span>
            </div>
          </div>

          <h1
            className="mt-8 text-5xl font-bold leading-tight text-[#F7F4EA] sm:text-7xl"
            style={{ fontFamily: "'Great Vibes', cursive" }}
          >
            Opeoluwa &amp;
            <br />
            Obademilade
          </h1>

          <p className="mt-4 font-serif text-sm uppercase tracking-[0.28em] text-[#E5D9C5] sm:text-base">
            Are Getting Married
          </p>

          <button
            type="button"
            onClick={scrollToRsvpForm}
            className="mt-8 rounded-full border border-[#C5A678] bg-[#F7F4EA] px-12 py-3 text-xs font-semibold uppercase tracking-[0.26em] text-[#405746] shadow-md transition hover:bg-[#E5D9C5]"
          >
            RSVP
          </button>
        </div>

        {/* Bottom Location / Subtitle */}
        <p className="relative z-10 font-serif text-xs uppercase tracking-[0.32em] text-[#A8B5A0] sm:text-sm">
          Two Days of Celebration
        </p>
      </section>

      {/* SECTION 2: RSVP INTRO + AUTOMATIC SMOOTH SLIDESHOW */}
      <section className="mx-auto max-w-2xl px-6 pb-12 pt-10 text-center sm:pt-14">
        <h2 className="font-serif text-4xl font-normal uppercase tracking-[0.18em] text-[#F7F4EA] sm:text-5xl">
          RSVP
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#E5D9C5] sm:text-base">
          We are so honored to share this most significant chapter of our lives
          with you. Please confirm your attendance below.
        </p>

        {/* Rounded-Arch Automatic Slideshow */}
        <div className="relative mx-auto mt-8 aspect-4/5 w-full max-w-lg overflow-hidden rounded-[2.5rem] border border-[#C5A678]/60 bg-[#2F4234] shadow-2xl">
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
                  idx === slideIndex
                    ? "w-6 bg-[#F7F4EA]"
                    : "w-1.5 bg-[#F7F4EA]/50"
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
        <div className="mx-auto max-w-md rounded-[2.25rem] border border-[#C5A678]/50 bg-[#E5D9C5] p-3 shadow-xl sm:p-7">
          <div className="rounded-3xl border border-[#C5A678]/40 bg-[#F7F4EA] p-8 text-left text-[#405746] shadow-xs sm:p-8">
            <div className="text-center">
              <h3 className="font-serif text-xl font-semibold text-[#405746]">
                Love in full bloom.
              </h3>
              <p className="mt-0.5 font-serif text-sm text-[#A8B5A0]">
                Opeoluwa &amp; Obademilade
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-[#405746]">
                  Will you be available to celebrate with us?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#405746]/75">
                  Please enter your full name. It should match the name saved on
                  the guest list.
                </p>
              </div>

              <div className="mt-8">
                <label
                  htmlFor="rsvp-guest-name"
                  className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#405746]/80"
                >
                  Guest Full Name
                </label>
                <input
                  id="rsvp-guest-name"
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1.5 w-full rounded-xl border border-[#C5A678]/70 bg-white px-4 py-3 text-sm text-[#405746] placeholder:text-[#A8B5A0] focus:border-[#405746] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={checking || !guestName.trim()}
                className="w-full rounded-full bg-[#405746] py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#F7F4EA] transition hover:bg-[#334638] disabled:opacity-50"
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
                  className="mt-5 flex items-start gap-3 rounded-2xl border border-[#A8B5A0] bg-[#E5D9C5]/45 p-4 text-[#405746]"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#405746]" />
                  <div>
                    <p className="text-sm font-semibold">
                      Welcome, {matchedGuest.guest_name}!
                    </p>
                    <p className="mt-1 text-xs text-[#405746]/85">
                      Your name is confirmed on our guest list
                      {matchedGuest.day_invited
                        ? ` (${
                            matchedGuest.day_invited === "Both"
                              ? "Day 1 & Day 2"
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
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A678]/60 bg-[#405746] px-5 py-2.5 text-xs font-medium text-[#E5D9C5] transition hover:bg-[#344839]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Opening
            </button>
          )}
          <Link
            to="/login"
            className="inline-flex items-center rounded-full border border-[#C5A678]/60 bg-[#E5D9C5]/15 px-5 py-2.5 text-xs font-medium text-[#F7F4EA] transition hover:bg-[#E5D9C5]/25"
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
              className="fixed inset-0 bg-[#1B261E]/65 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Guest Not Found"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-sm rounded-3xl border border-[#C5A678] bg-[#F7F4EA] p-7 text-center text-[#405746] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setNotFoundModalOpen(false)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-full p-1.5 text-[#405746]/70 hover:bg-[#E5D9C5]/60"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E5D9C5] text-[#405746]">
                <XCircle className="h-6 w-6" />
              </div>

              <h3 className="font-serif text-2xl font-semibold text-[#405746]">
                Name Not Found
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#405746]/85">
                Couldn&rsquo;t find this name on the guest list, please contact
                the couples for clarifications
              </p>

              <button
                type="button"
                onClick={() => setNotFoundModalOpen(false)}
                className="mt-6 w-full rounded-full bg-[#405746] py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#F7F4EA] transition hover:bg-[#334638]"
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
      {/* Diffused Champagne & Sage Atmospheric Glows */}
      <div
        className="absolute left-1/2 top-[34%] h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(197,166,120,0.16) 0%, rgba(168,181,160,0.08) 45%, transparent 72%)",
        }}
      />

      {/* Concentric Hairline Halo Rings Behind the Crest */}
      <div className="absolute left-1/2 top-[34%] h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#C5A678]/15 sm:h-[440px] sm:w-[440px]" />
      <div className="absolute left-1/2 top-[34%] h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#E5D9C5]/10 sm:h-[560px] sm:w-[560px]" />

      {/* Architectural Cathedral Arch Frame */}
      <div className="absolute inset-x-4 bottom-4 top-4 rounded-t-[999px] border border-[#C5A678]/20 sm:inset-x-10 sm:bottom-8 sm:top-8" />
      <div className="absolute inset-x-6 bottom-6 top-6 rounded-t-[999px] border border-[#E5D9C5]/10 sm:inset-x-12 sm:bottom-10 sm:top-10" />

      {/* Fine-Line Botanical Engraving — Top Left */}
      <svg
        viewBox="0 0 320 420"
        className="absolute -left-10 -top-6 h-72 w-56 text-[#E5D9C5] opacity-[0.16] sm:left-0 sm:top-0 sm:h-96 sm:w-72"
        fill="none"
      >
        <path
          d="M 10 380 C 30 270, 85 180, 180 65"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M 42 295 C 95 270, 145 245, 205 205"
          stroke="#C5A678"
          strokeWidth="0.9"
        />
        {/* Delicate Botanical Leaves (contour line-art) */}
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
          stroke="#C5A678"
          strokeWidth="0.9"
        />
        {/* Engraved Calla / Garden Blossom Silhouette */}
        <path
          d="M 178 68 C 195 22, 245 18, 255 58 C 232 82, 198 84, 178 68 Z"
          stroke="#F7F4EA"
          strokeWidth="1.1"
        />
        <path
          d="M 205 205 C 238 178, 275 190, 265 224 C 240 232, 215 222, 205 205 Z"
          stroke="#F7F4EA"
          strokeWidth="1"
        />
      </svg>

      {/* Fine-Line Botanical Engraving — Bottom Right (mirrored & inverted) */}
      <svg
        viewBox="0 0 320 420"
        className="absolute -bottom-8 -right-10 h-72 w-56 rotate-180 text-[#E5D9C5] opacity-[0.16] sm:bottom-0 sm:right-0 sm:h-96 sm:w-72"
        fill="none"
      >
        <path
          d="M 10 380 C 30 270, 85 180, 180 65"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M 42 295 C 95 270, 145 245, 205 205"
          stroke="#C5A678"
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
          stroke="#F7F4EA"
          strokeWidth="1.1"
        />
      </svg>

      {/* Subtle Diamond Accent Points */}
      <div className="absolute left-1/2 top-8 h-2 w-2 -translate-x-1/2 rotate-45 border border-[#C5A678]/45 sm:top-12" />
    </div>
  );
}

export default RSVPPage;
