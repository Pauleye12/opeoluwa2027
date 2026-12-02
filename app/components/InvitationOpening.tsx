import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface InvitationOpeningProps {
  onOpened?: () => void;
}

export function InvitationOpening({ onOpened }: InvitationOpeningProps) {
  const [sealSpinning, setSealSpinning] = useState(false);
  const [opening, setOpening] = useState(false);
  const [done, setDone] = useState(false);

  const handleOpen = () => {
    if (sealSpinning || opening) return;
    setSealSpinning(true);
  };

  useEffect(() => {
    if (!sealSpinning) return;
    const timer = setTimeout(() => {
      setOpening(true);
    }, 450);
    return () => clearTimeout(timer);
  }, [sealSpinning]);

  if (done) return null;

  return (
    <div className="fixed inset-0 z-40 flex h-dvh w-screen overflow-hidden select-none">
      {/* LEFT FLAP */}
      <motion.div
        initial={{ x: "0%" }}
        animate={{ x: opening ? "-104%" : "0%" }}
        transition={{
          duration: 1.25,
          delay: opening ? 0.25 : 0,
          ease: [0.76, 0, 0.24, 1],
        }}
        className="relative z-20 flex h-full w-1/2 flex-col items-end overflow-hidden border-r border-[#D6A18A]/70 bg-[#F6F0E6] pr-8 pt-40 shadow-[12px_0_36px_rgba(73,60,50,0.14)] sm:pr-16 md:pr-24"
      >
        <LuxuryFlapPattern side="left" />

        {/* Left Flap Wedding Typography */}
        <div className="relative z-10 max-w-67.5 text-center sm:max-w-sm">
          <h2
            className="text-3xl font-bold leading-[1.15] text-[#493C32] sm:text-5xl md:text-6xl"
            style={{ fontFamily: "'Great Vibes', cursive" }}
          >
            Opeoluwa
            <span className="mx-2 text-2xl font-normal text-[#A66B52] sm:text-4xl">
              &amp;
            </span>
            <br />
            Obademilade
          </h2>

          <div className="mx-auto my-4 h-px w-16 bg-gradient-to-r from-transparent via-[#A66B52] to-transparent" />
        </div>
      </motion.div>

      {/* RIGHT FLAP */}
      <motion.div
        initial={{ x: "0%" }}
        animate={{ x: opening ? "104%" : "0%" }}
        transition={{
          duration: 1.25,
          delay: opening ? 0.25 : 0,
          ease: [0.76, 0, 0.24, 1],
        }}
        onAnimationComplete={() => {
          if (opening) {
            setDone(true);
            onOpened?.();
          }
        }}
        className="relative z-10 flex h-full w-1/2 flex-col items-start overflow-hidden bg-[#F6F0E6] pl-3 pt-40 sm:pl-10 md:pl-20"
      >
        <LuxuryFlapPattern side="right" />

        {/* Right Flap Wedding Details */}
        <div className="relative z-10 max-w-62.5 text-center sm:max-w-sm">
          <p
            className="mt-5 text-center text-[26px] font-bold leading-[1.15] text-[#493C32] sm:text-5xl md:text-6xl"
            style={{ fontFamily: "'Great Vibes', cursive" }}
          >
            #TheRoyalO
          </p>

          <div className="mx-auto my-4 h-px w-16 bg-gradient-to-r from-transparent via-[#A66B52] to-transparent" />

          <p className="mt-1.5 font-serif text-xs italic text-[#788267] sm:text-sm">
            Has news to share
          </p>
        </div>
      </motion.div>

      {/* CENTER BURNT CLAY WAX SEAL */}
      <AnimatePresence>
        {!opening && (
          <>
            <motion.button
              type="button"
              onClick={handleOpen}
              initial={{ opacity: 0, scale: 0.86, rotate: 0 }}
              animate={{
                opacity: 1,
                scale: 1,
                rotate: sealSpinning ? 90 : 0,
              }}
              exit={{ opacity: 0, scale: 0.8, y: -10, rotate: 90 }}
              whileHover={sealSpinning ? undefined : { scale: 1.05 }}
              whileTap={sealSpinning ? undefined : { scale: 0.95 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Tap the seal to open invitation"
              className="group absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
            >
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#B87B61] via-[#A66B52] to-[#86523C] shadow-[0_14px_34px_rgba(73,60,50,0.34),inset_0_1px_5px_rgba(246,240,230,0.28)] ring-2 ring-[#D6A18A] sm:h-28 sm:w-28">
                {/* Inner embossed warm cream ring */}
                <div className="flex h-[78%] w-[78%] items-center justify-center rounded-full border border-[#F6F0E6]/60">
                  <span
                    className="text-2xl font-bold tracking-wider text-[#F6F0E6] sm:text-3xl"
                    style={{ fontFamily: "'Great Vibes', cursive" }}
                  >
                    O&amp;O
                  </span>
                </div>
              </div>
            </motion.button>

            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, delay: 0.15 }}
              className="pointer-events-none absolute bottom-10 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.38em] text-[#493C32] sm:bottom-12 sm:text-xs"
            >
              Tap the seal to open
            </motion.p>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function LuxuryFlapPattern({ side }: { side: "left" | "right" }) {
  const isLeft = side === "left";
  const patternId = `lattice-${side}`;

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        isLeft ? "" : "-scale-x-100"
      }`}
      aria-hidden="true"
    >
      {/* Dusty Terracotta Soft Radial Wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 0% 50%, rgba(214, 161, 138, 0.24) 0%, transparent 58%)",
        }}
      />

      {/* Geometric Diamond Lattice in Olive Green & Dusty Terracotta */}
      <svg
        className="absolute inset-0 h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={patternId}
            width="44"
            height="44"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 22 0 L 44 22 L 22 44 L 0 22 Z"
              fill="none"
              stroke="#788267"
              strokeWidth="0.65"
              strokeOpacity="0.2"
            />
            <circle
              cx="22"
              cy="22"
              r="1.4"
              fill="#D6A18A"
              fillOpacity="0.38"
            />
          </pattern>
        </defs>

        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      {/* Double Hairline Olive Green & Dusty Terracotta Frame */}
      <div className="absolute bottom-5 left-5 right-0 top-5 border-y border-l border-[#788267]/45 sm:bottom-8 sm:left-8 sm:top-8" />
      <div className="absolute bottom-7 left-7 right-0 top-7 border-y border-l border-[#D6A18A]/55 sm:bottom-10 sm:left-10 sm:top-10" />

      {/* Architectural Corner Geometric Medallions */}
      <svg
        viewBox="0 0 120 120"
        className="absolute left-5 top-5 h-14 w-14 text-[#788267] opacity-70 sm:left-8 sm:top-8 sm:h-20 sm:w-20"
      >
        <path
          d="M 0 56 L 0 0 L 56 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M 0 34 Q 34 34 34 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <polygon
          points="20,14 26,20 20,26 14,20"
          fill="#D6A18A"
          fillOpacity="0.55"
          stroke="currentColor"
          strokeWidth="1"
        />
      </svg>

      <svg
        viewBox="0 0 120 120"
        className="absolute bottom-5 left-5 h-14 w-14 -scale-y-100 text-[#788267] opacity-70 sm:bottom-8 sm:left-8 sm:h-20 sm:w-20"
      >
        <path
          d="M 0 56 L 0 0 L 56 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M 0 34 Q 34 34 34 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <polygon
          points="20,14 26,20 20,26 14,20"
          fill="#D6A18A"
          fillOpacity="0.55"
          stroke="currentColor"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
