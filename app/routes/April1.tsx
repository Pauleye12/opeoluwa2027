import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Expand,
  Gift,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { GuestAccessCardOverlay } from "~/components/GuestAccessCardOverlay";
import type { DayInvited } from "~/types/wedding";

type RSVPGuest = {
  access_code: string;
  day1_time: string | null;
  day_invited: DayInvited;
  guest_name: string;
  matched: boolean;
  persisted_at: string;
  qr_token: string;
  rsvp_status: string;
};

const STORAGE_KEY = "ope2027_rsvp_guest";
const RSVP_ROUTE = "/";

// Make sure these filenames match the files in your public folder.
const gardenBackgrounds = ["/gardenBg.jpg", "/gardeBg2.jpg", "/gardenBg3.jpg"];

const SLIDESHOW_IMAGES = [
  { src: "/pastelMen.jpeg", alt: "Men Pastel Outfit" },
  { src: "/pastelWomen.jpeg", alt: "Women Pastel Outfit" },
  // { src: "/pastelWomen2.jpg", alt: "Women Pastel Outfit" },
  // { src: "/pastelWomen3.jpg", alt: "Women Pastel Outfit" },
];

const GALLERY_IMAGES = [
  {
    src: "/photo1.jpeg",
    title: "A day in bloom",
    caption: "Little moments, held close forever.",
    location: "Opeoluwa & Obademilade",
  },
  {
    src: "/photo4.jpeg",
    title: "Our favorite people",
    caption: "The beginning of a beautiful new chapter.",
    location: "Together in love",
  },
  // {
  //   src: "/photo5.jpeg",
  //   title: "The sweetest beginning",
  //   caption: "A little joy, a lifetime of memories.",
  //   location: "The Royal O",
  // },
  {
    src: "/photo6.jpeg",
    title: "Love, in every detail",
    caption: "A celebration made brighter by you.",
    location: "Lagos, Nigeria",
  },
  // {
  //   src: "/gardenBg.jpg",
  //   title: "Where our forever begins",
  //   caption: "Surrounded by beauty and the people we love.",
  //   location: "April 1, 2027",
  // },
];

const GIFTING_DETAILS = {
  bankName: "Kuda MFB",
  accountName: "Adeleye Oreoluwa",
  accountNumber: "1234567789",
  currency: "NGN",
};

interface CountdownValues {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getWeddingTimestamp(time: string | null, day = 1) {
  const match = time?.trim().match(/^(\d{1,2})(?::([0-5]\d))?\s*(AM|PM)$/i);
  const rawHour = match ? Number(match[1]) : 12;
  const minute = match?.[2] ? Number(match[2]) : 0;
  const meridiem = match?.[3].toUpperCase() ?? "PM";
  const hour = (rawHour % 12) + (meridiem === "PM" ? 12 : 0);

  // Lagos is UTC+1. Build the timestamp directly so the countdown is stable
  // regardless of the guest's device timezone.
  return Date.UTC(2027, 3, day, hour - 1, minute);
}

export function WeddingCountdown({
  time,
  day = 1,
}: {
  time: string | null;
  day?: number;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [remaining, setRemaining] = useState<CountdownValues>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const target = getWeddingTimestamp(time, day);
    const updateCountdown = () => {
      const difference = Math.max(0, target - Date.now());
      const totalSeconds = Math.floor(difference / 1000);
      setRemaining({
        days: Math.floor(totalSeconds / 86400),
        hours: Math.floor((totalSeconds % 86400) / 3600),
        minutes: Math.floor((totalSeconds % 3600) / 60),
        seconds: totalSeconds % 60,
      });
      setHasStarted(difference === 0);
    };

    updateCountdown();
    const interval = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(interval);
  }, [time, day]);

  const units: Array<[keyof CountdownValues, string]> = [
    ["days", "Days"],
    ["hours", "Hours"],
    ["minutes", "Minutes"],
    ["seconds", "Seconds"],
  ];

  return (
    <div className="mx-auto mt-10 max-w-xl">
      <p className="mb-4 text-xs text-center uppercase tracking-[0.28em] text-gray-100">
        {hasStarted
          ? "Today, our forever begins"
          : "Counting down to our forever"}
      </p>
      <div
        className="grid grid-cols-4 gap-2 sm:gap-4"
        aria-label="Countdown to the wedding"
      >
        {units.map(([unit, label]) => (
          <motion.div
            key={unit}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{
              duration: 0.45,
              delay: units.findIndex(([key]) => key === unit) * 0.08,
            }}
            className="rounded-2xl border border-[#C6A66A]/25 bg-white/5 px-2 py-4 sm:px-4 sm:py-5"
          >
            <span className="relative block h-10 overflow-hidden font-serif text-3xl tabular-nums text-[#F7F3E9] sm:h-12 sm:text-4xl">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={remaining[unit]}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
                  className="absolute inset-0"
                >
                  {String(remaining[unit]).padStart(2, "0")}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="mt-1 block text-[9px] uppercase tracking-[0.16em] text-white/60 sm:text-[10px]">
              {label}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function WeddingRingsIcon({ className = "w-7 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className={className}
      aria-hidden="true"
    >
      <circle cx="24" cy="21" r="11" />
      <circle cx="40" cy="21" r="11" />
      <path d="M39 7.5l1.5-3 1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z" />
    </svg>
  );
}

function BotanicalFlowerIcon({
  className = "w-14 h-14",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      className={className}
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="5" />
      <ellipse cx="40" cy="21" rx="7" ry="12" />
      <ellipse cx="40" cy="59" rx="7" ry="12" />
      <ellipse cx="21" cy="40" rx="12" ry="7" />
      <ellipse cx="59" cy="40" rx="12" ry="7" />
      <ellipse
        cx="26.5"
        cy="26.5"
        rx="6.5"
        ry="11"
        transform="rotate(-45 26.5 26.5)"
      />
      <ellipse
        cx="53.5"
        cy="53.5"
        rx="6.5"
        ry="11"
        transform="rotate(-45 53.5 53.5)"
      />
      <ellipse
        cx="53.5"
        cy="26.5"
        rx="11"
        ry="6.5"
        transform="rotate(-45 53.5 26.5)"
      />
      <ellipse
        cx="26.5"
        cy="53.5"
        rx="11"
        ry="6.5"
        transform="rotate(-45 26.5 53.5)"
      />
    </svg>
  );
}

function PetalMotif({
  className = "w-4 h-6",
  driftY = 10,
  rotateTo = 14,
  duration = 7,
}: {
  className?: string;
  driftY?: number;
  rotateTo?: number;
  duration?: number;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
      animate={
        shouldReduceMotion
          ? { opacity: 0.65 }
          : {
              y: [0, -driftY, 0],
              rotate: [0, rotateTo, 0],
            }
      }
      transition={{
        duration,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      <path d="M12 3C20 10 21 22 12 33C3 22 4 10 12 3Z" />
      <path d="M12 7V29" strokeOpacity="0.65" />
    </motion.svg>
  );
}

function FlowingWave() {
  const shouldReduceMotion = useReducedMotion();
  const wave = (
    <svg
      viewBox="0 0 1440 160"
      preserveAspectRatio="none"
      className="h-full w-1/2 shrink-0"
      aria-hidden="true"
    >
      <path
        d="M0 88C150 28 255 28 390 88S630 148 780 88 1050 28 1170 78 1335 132 1440 88V160H0Z"
        fill="currentColor"
      />
      <path
        d="M0 108C180 58 270 58 420 108S690 158 840 108 1110 58 1260 98 1380 132 1440 108"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity=".65"
      />
    </svg>
  );

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex h-24 w-[200%] text-[#C6A66A]/20 sm:h-32"
      animate={shouldReduceMotion ? undefined : { x: ["0%", "-50%"] }}
      transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
    >
      {wave}
      {wave}
    </motion.div>
  );
}

function JoinedHandsMotif() {
  const shouldReduceMotion = useReducedMotion();
  const paths = [
    "M24 205C77 184 112 156 145 119L183 75C193 63 211 70 207 84L181 132C193 143 213 140 226 126L247 105C258 94 275 105 268 118L250 146C268 153 286 143 301 126L319 106C330 95 347 105 339 119L324 147C339 151 354 143 366 131L383 113C395 101 411 113 401 127L374 167C353 198 320 219 286 231L263 240",
    "M416 205C363 184 328 156 295 119L276 98C266 86 248 94 254 107L270 132C257 143 239 139 226 126",
    "M179 133C195 159 218 177 244 185C266 192 287 182 302 165",
    "M210 83C217 94 225 105 234 114M339 119C347 130 357 138 367 144",
    "M24 205L44 246C83 233 117 214 145 189M416 205L396 246C357 233 323 214 295 189",
  ];

  return (
    <motion.svg
      viewBox="0 0 440 280"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute left-1/2 top-[14%] z-0 h-auto w-[min(90vw,34rem)] -translate-x-1/2 text-[#B87978]"
      aria-hidden="true"
      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }}
      whileInView={{ opacity: 0.13, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 1, ease: "easeOut" }}
    >
      {paths.map((path, index) => (
        <motion.path
          key={path}
          d={path}
          initial={shouldReduceMotion ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.8, delay: index * 0.16, ease: "easeInOut" }}
        />
      ))}
    </motion.svg>
  );
}

function RevealCard({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const [progress, setProgress] = useState(0);
  const gesture = useRef<{ startX: number; startProgress: number } | null>(
    null,
  );
  const didDrag = useRef(false);
  const isRevealed = progress >= 1;

  return (
    <div className="relative isolate min-h-72 overflow-hidden rounded-[2rem] border border-[#C6A66A]/40 bg-[#FCF9F2] p-7 text-left text-[#392F25] shadow-[0_20px_55px_rgba(23,75,58,0.1)] sm:p-9">
      <div className="relative z-0">{children}</div>
      <button
        type="button"
        aria-label={
          isRevealed ? `${label} revealed` : `Swipe to reveal ${label}`
        }
        onPointerDown={(event) => {
          gesture.current = { startX: event.clientX, startProgress: progress };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!gesture.current || isRevealed) return;
          const distance = Math.max(0, event.clientX - gesture.current.startX);
          if (distance > 8) didDrag.current = true;
          const width = event.currentTarget.getBoundingClientRect().width;
          setProgress(
            Math.min(1, gesture.current.startProgress + distance / width),
          );
        }}
        onPointerUp={() => {
          gesture.current = null;
        }}
        onPointerCancel={() => {
          gesture.current = null;
        }}
        onClick={() => {
          if (didDrag.current) {
            didDrag.current = false;
            return;
          }
          setProgress(1);
        }}
        className={`absolute inset-0 z-10 flex w-full items-center justify-center overflow-hidden rounded-[2rem] bg-[#8B6B3D] px-7 text-center text-[#F7F3E9] transition-[clip-path,opacity] duration-300 ease-out ${isRevealed ? "pointer-events-none opacity-0" : "opacity-100"}`}
        style={{
          clipPath: `inset(0 0 0 ${progress * 100}%)`,
          touchAction: "pan-y",
        }}
      >
        <span className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-[#C6A66A]/40" />
        <span className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full border border-[#C6A66A]/20" />
        <span className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full border border-[#C6A66A]/20" />
        <span className="relative flex flex-col items-center gap-3">
          <BotanicalFlowerIcon className="h-8 w-8 text-[#E1C997]" />
          <span className="font-serif text-3xl italic">A little surprise</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.24em] text-white/75">
            Swipe to reveal {label}
          </span>
        </span>
      </button>
      {!isRevealed && progress > 0 && (
        <span className="pointer-events-none absolute bottom-4 right-5 z-20 text-[9px] uppercase tracking-[0.18em] text-[#8B6B3D]/55">
          {Math.round(progress * 100)}% revealed
        </span>
      )}
    </div>
  );
}

function AccessCardReveal({ guest }: { guest: RSVPGuest }) {
  const [progress, setProgress] = useState(0);
  const scratchCanvasRef = useRef<HTMLCanvasElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const scratchDistance = useRef(0);
  const didScratch = useRef(false);
  const revealed = progress >= 0.72;

  useEffect(() => {
    const canvas = scratchCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const paintGoldLayer = () => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(bounds.width * ratio);
      canvas.height = Math.round(bounds.height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const gold = context.createLinearGradient(
        0,
        0,
        bounds.width,
        bounds.height,
      );
      gold.addColorStop(0, "#C7A86D");
      gold.addColorStop(0.5, "#A8864C");
      gold.addColorStop(1, "#795B32");
      context.globalCompositeOperation = "source-over";
      context.fillStyle = gold;
      context.fillRect(0, 0, bounds.width, bounds.height);
    };

    paintGoldLayer();
    window.addEventListener("resize", paintGoldLayer);
    return () => window.removeEventListener("resize", paintGoldLayer);
  }, []);

  return (
    <section
      id="access-card"
      className="relative isolate overflow-hidden bg-[#F1E8D8] px-6 py-24 text-[#392F25]"
    >
      <motion.div
        className="pointer-events-none absolute -right-20 top-8 h-72 w-72 rounded-full bg-[#C6A66A]/10 blur-3xl"
        animate={{ scale: [0.9, 1.08, 0.9], opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative z-10 mx-auto max-w-3xl text-center"
      >
        <p className="text-xs uppercase tracking-[0.32em] text-[#86693D]">
          A keepsake for you
        </p>
        <motion.h2
          initial={{ opacity: 0, x: 100 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ amount: 0.25 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
          className="mt-3 font-serif text-4xl text-[#392F25] sm:text-5xl"
        >
          Your personal access card
        </motion.h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#665E50]">
          Scratch away the gold to reveal your invitation and download your
          card.
        </p>

        <div className="relative mx-auto mt-9 max-w-lg">
          <AnimatePresence>
            {revealed ? (
              <motion.div
                key="access-card"
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.55, ease: "easeOut" }}
              >
                <GuestAccessCardOverlay
                  guestName={guest.guest_name}
                  dayInvited={guest.day_invited}
                  day1Time={guest.day1_time}
                  accessCode={guest.access_code}
                  qrToken={guest.qr_token}
                  showMainWebsiteLink={false}
                />
              </motion.div>
            ) : (
              <div
                key="scratch-card"
                className="relative aspect-[1199/1312] w-full overflow-hidden rounded-[2rem] border border-[#C6A66A]/60 bg-[#8B6B3D] shadow-[0_24px_70px_rgba(65,46,20,0.2)] animate-pulse "
                onPointerDown={(event) => {
                  lastPoint.current = { x: event.clientX, y: event.clientY };
                  didScratch.current = false;
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const previous = lastPoint.current;
                  if (!previous) return;
                  const deltaX = event.clientX - previous.x;
                  const deltaY = event.clientY - previous.y;
                  const distance = Math.hypot(deltaX, deltaY);
                  if (distance > 2) didScratch.current = true;
                  scratchDistance.current += distance;
                  lastPoint.current = { x: event.clientX, y: event.clientY };
                  const bounds = event.currentTarget.getBoundingClientRect();
                  const context = scratchCanvasRef.current?.getContext("2d");
                  if (context) {
                    context.globalCompositeOperation = "destination-out";
                    context.beginPath();
                    context.arc(
                      event.clientX - bounds.left,
                      event.clientY - bounds.top,
                      34,
                      0,
                      Math.PI * 2,
                    );
                    context.fill();
                    context.globalCompositeOperation = "source-over";
                    // Progress reflects the amount of card surface scratched, so guests
                    // can see how close they are to the full reveal.
                    setProgress(
                      Math.min(
                        0.72,
                        scratchDistance.current /
                          Math.max(bounds.width * 1.25, 1),
                      ),
                    );
                  }
                }}
                onPointerUp={() => {
                  lastPoint.current = null;
                }}
                onPointerCancel={() => {
                  lastPoint.current = null;
                }}
                onClick={() => {
                  if (didScratch.current) {
                    didScratch.current = false;
                    return;
                  }
                  setProgress(1);
                }}
                style={{ touchAction: "none" }}
                role="button"
                tabIndex={0}
                aria-label="Scratch to reveal your personalized wedding access card"
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setProgress(1);
                  }
                }}
              >
                <img
                  src="/access.png"
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                  draggable={false}
                />
                <canvas
                  ref={scratchCanvasRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                />
                <div className="pointer-events-none absolute inset-4 flex flex-col items-center justify-center rounded-[1.5rem] border border-[#F7F3E9]/30 text-[#F7F3E9]">
                  <BotanicalFlowerIcon className="mb-5 h-12 w-12 text-[#F7F3E9]/80" />
                  <span className="font-serif text-3xl italic">
                    Made just for you
                  </span>
                  <span className="mt-3 text-[10px] uppercase tracking-[0.24em] text-white/80">
                    Scratch anywhere to reveal your access card
                  </span>
                  <span className="mt-6 h-1 w-36 overflow-hidden rounded-full bg-white/25">
                    <span
                      className="block h-full rounded-full bg-[#F7F3E9] transition-all"
                      style={{
                        width: `${Math.min(progress / 0.72, 1) * 100}%`,
                      }}
                    />
                  </span>
                </div>
              </div>
            )}
          </AnimatePresence>
        </div>
        <p className="mt-5 text-xs text-[#86693D]" aria-live="polite">
          {revealed ? "Your invitation is ready to download." : ""}
        </p>
      </motion.div>
    </section>
  );
}

function WeddingGallery() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const activeImage = GALLERY_IMAGES[activeIndex];

  const moveBy = (amount: number) => {
    setActiveIndex(
      (current) =>
        (current + amount + GALLERY_IMAGES.length) % GALLERY_IMAGES.length,
    );
  };

  return (
    <motion.section
      className="relative overflow-hidden bg-[#F7F3E9] px-5 py-24 sm:px-8"
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ amount: 0.08 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
    >
      <BotanicalFlowerIcon className="pointer-events-none absolute -left-5 top-16 h-20 w-20 text-[#C6A66A]/30" />
      <motion.div
        className="pointer-events-none absolute right-[8%] top-20 text-[#A8864C]/45"
        animate={
          shouldReduceMotion
            ? { opacity: 0.45 }
            : { y: [0, -8, 0], rotate: [0, 8, 0] }
        }
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <BotanicalFlowerIcon className="h-12 w-12" />
      </motion.div>
      <PetalMotif
        className="absolute bottom-20 left-[12%] h-7 w-5 text-[#C6A66A]/45"
        driftY={9}
        rotateTo={-12}
        duration={3}
      />

      <div className="relative z-10 mx-auto max-w-6xl text-center">
        {/* <p className="text-[10px] uppercase tracking-[0.32em] text-[#86693D]">
          Moments we will keep
        </p>
        <h2 className="mt-3 font-serif text-4xl text-[#392F25] sm:text-5xl">
          Our Gallery
        </h2> */}
        <p className="mb-6 text-xs uppercase tracking-[0.3em] text-[#86693D]">
          A little piece of paradise
        </p>

        <motion.h2
          initial={{ opacity: 0, y: 70 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ amount: 0.25 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
          className="font-serif text-4xl leading-tight text-gray-800 font-semibold md:text-5xl"
        >
          Where nature meets
          <span className="block italic text-[#8B6B3D]">our forever.</span>
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 100 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ amount: 0.25 }}
          transition={{ duration: 0.75, delay: 0.25, ease: "easeOut" }}
          className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#665E50]"
        >
          A few glimpses of the love, laughter, and memories around our
          celebration.
        </motion.p>

        <motion.div
          className="relative mx-auto mt-12 h-[450px] max-w-5xl touch-pan-y sm:h-[520px] [perspective:1400px]"
          role="region"
          aria-roledescription="carousel"
          aria-label="Wedding photo gallery. Swipe to browse photos."
          onPanEnd={(_, info) => {
            if (Math.abs(info.offset.x) > 50)
              moveBy(info.offset.x < 0 ? 1 : -1);
          }}
        >
          {GALLERY_IMAGES.map((image, index) => {
            let offset = index - activeIndex;
            if (offset > GALLERY_IMAGES.length / 2) {
              offset -= GALLERY_IMAGES.length;
            }
            if (offset < -GALLERY_IMAGES.length / 2) {
              offset += GALLERY_IMAGES.length;
            }
            const distance = Math.abs(offset);

            return (
              <motion.button
                key={image.src}
                type="button"
                aria-label={`Show gallery photo ${index + 1}: ${image.title}`}
                onClick={() => setActiveIndex(index)}
                initial={{ opacity: 0, y: 20 }}
                animate={{
                  x: offset * 245,
                  y: distance * 8,
                  scale: 1 - distance * 0.1,
                  rotateY: offset * -9,
                  opacity: distance > 2 ? 0 : 1 - distance * 0.13,
                }}
                whileHover={
                  !shouldReduceMotion && offset === 0
                    ? { y: -5, scale: 1.015 }
                    : undefined
                }
                whileTap={
                  !shouldReduceMotion && offset === 0
                    ? { scale: 0.985 }
                    : undefined
                }
                transition={{ type: "spring", stiffness: 180, damping: 24 }}
                style={{
                  left: "calc(50% - min(38vw, 180px))",
                  zIndex: 10 - distance,
                  transformStyle: "preserve-3d",
                }}
                className="absolute top-0 h-[410px] w-[76vw] max-w-[360px] overflow-hidden rounded-[2rem] border border-white/80 bg-[#3C342B] text-left text-white shadow-[0_28px_70px_rgba(44,34,22,0.25)] sm:h-[470px]"
              >
                <img
                  src={image.src}
                  alt={image.title}
                  className="absolute inset-0 h-full w-full object-cover"
                  draggable={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/10" />
                <div className="absolute left-4 top-4 rounded-full border border-white/30 bg-black/20 px-3 py-1.5 text-[9px] uppercase tracking-[0.2em] text-white/85 backdrop-blur-md">
                  #TheRoyalO
                </div>
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <h3 className="font-serif text-3xl sm:text-4xl">
                      {image.title}
                    </h3>
                    <span className="shrink-0 text-xs text-white/75">
                      {String(index + 1).padStart(2, "0")} /{" "}
                      {String(GALLERY_IMAGES.length).padStart(2, "0")}
                    </span>
                  </div>
                  <p className="text-sm leading-6 text-white/80">
                    {image.caption}
                  </p>
                  <p className="mt-4 border-t border-white/20 pt-3 text-[10px] uppercase tracking-[0.17em] text-white/65">
                    {image.location}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </motion.div>

        <div className="mx-auto mt-5 flex max-w-md items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => moveBy(-1)}
            aria-label="Previous gallery photo"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C6A66A]/60 text-[#8B6B3D] transition hover:bg-[#8B6B3D] hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div
            className="flex items-center gap-2"
            aria-label="Choose gallery photo"
          >
            {GALLERY_IMAGES.map((image, index) => (
              <button
                key={image.src}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Go to gallery photo ${index + 1}`}
                aria-current={index === activeIndex ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all ${index === activeIndex ? "w-7 bg-[#8B6B3D]" : "w-1.5 bg-[#C6A66A]/55"}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => moveBy(1)}
            aria-label="Next gallery photo"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C6A66A]/60 text-[#8B6B3D] transition hover:bg-[#8B6B3D] hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="mt-5 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[#86693D] transition hover:text-[#392F25]"
        >
          <Expand className="h-3.5 w-3.5" /> Expand photo
        </button>

        <div className=" mt-5">
          <div className="flex items-center gap-3  text-[#C6A66A]">
            <span className="w-10 h-px bg-[#C6A66A]/70" />
            <PetalMotif
              className="w-3.5 h-5 text-[#C6A66A]"
              driftY={4}
              rotateTo={10}
              duration={5.5}
            />
          </div>

          <p className="text-[#665E50] leading-8">
            Surrounded by the beauty of nature, the warmth of loved ones and the
            magic of this special day, we look forward to creating unforgettable
            memories together.
          </p>

          <p className="mt-8 font-serif text-xl italic text-[#8B6B3D]">
            With love, Opeoluwa &amp; Obademilade.
          </p>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#211B15]/90 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsExpanded(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={activeImage.title}
              className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-3xl border border-white/25 bg-[#332A20]"
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                aria-label="Close expanded photo"
                className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur"
              >
                <X className="h-5 w-5" />
              </button>
              <img
                src={activeImage.src}
                alt={activeImage.title}
                className="max-h-[72vh] w-full object-contain"
              />
              <div className="px-6 py-5 text-left text-white">
                <h3 className="font-serif text-2xl">{activeImage.title}</h3>
                <p className="mt-1 text-sm text-white/70">
                  {activeImage.caption}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

export default function April1() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 24,
    restDelta: 0.001,
  });
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroBackgroundY = useTransform(
    heroScrollProgress,
    [0, 1],
    ["0%", "18%"],
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [guest, setGuest] = useState<RSVPGuest | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [activeBackground, setActiveBackground] = useState(0);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isMusicMuted, setIsMusicMuted] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  useEffect(() => {
    if (isChecking || !guest) return;

    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.35;
    void audio
      .play()
      .then(() => {
        setIsMusicPlaying(true);
        setAutoplayBlocked(false);
      })
      .catch(() => {
        // Browsers may require a user gesture before playing audible media.
        setAutoplayBlocked(true);
      });
  }, [guest, isChecking]);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio.muted = false;
      setIsMusicMuted(false);
      void audio
        .play()
        .then(() => {
          setIsMusicPlaying(true);
          setAutoplayBlocked(false);
        })
        .catch(() => setAutoplayBlocked(true));
      return;
    }

    audio.muted = !audio.muted;
    setIsMusicMuted(audio.muted);
  };

  const copyAccountNumber = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(GIFTING_DETAILS.accountNumber);
      } else {
        const input = document.createElement("textarea");
        input.value = GIFTING_DETAILS.accountNumber;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand("copy");
        input.remove();
        if (!copied) throw new Error("Clipboard copy failed");
      }
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 2200);
    } catch {
      setCopyState("failed");
      window.setTimeout(() => setCopyState("idle"), 3000);
    }
  };

  // --------------------------------------------------
  // 1. Verify guest RSVP before rendering the website
  // --------------------------------------------------
  useEffect(() => {
    try {
      const storedGuest = localStorage.getItem(STORAGE_KEY);

      if (!storedGuest) {
        navigate(RSVP_ROUTE, { replace: true });
        return;
      }

      const parsedGuest = JSON.parse(storedGuest) as RSVPGuest;

      const isConfirmed =
        parsedGuest.matched === true &&
        parsedGuest.rsvp_status?.toLowerCase() === "confirmed" &&
        (parsedGuest.day_invited === "Day 1" || "both");

      if (!isConfirmed) {
        navigate(RSVP_ROUTE, { replace: true });
        return;
      }

      setGuest(parsedGuest);
      setIsChecking(false);
    } catch (error) {
      console.error("Unable to verify guest RSVP:", error);
      navigate(RSVP_ROUTE, { replace: true });
    }
  }, [navigate]);

  // --------------------------------------------------
  // 2. Subtle automatic hero background transitions
  // --------------------------------------------------
  useEffect(() => {
    if (shouldReduceMotion) return;
    const interval = window.setInterval(() => {
      setActiveBackground(
        (current) => (current + 1) % gardenBackgrounds.length,
      );
    }, 7000);

    return () => window.clearInterval(interval);
  }, [shouldReduceMotion]);

  // Automatic smooth slideshow
  useEffect(() => {
    if (shouldReduceMotion) return;
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDESHOW_IMAGES.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [shouldReduceMotion]);

  // Prevent wedding content from flashing before RSVP verification.
  if (isChecking || !guest) {
    return (
      <main className="min-h-screen bg-[#F7F3E9] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#5A4935] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm tracking-[0.2em] text-[#5A4935] uppercase">
            Preparing your experience
          </p>
        </div>
      </main>
    );
  }

  // console.log(guest.day1_time);

  return (
    <main className="overflow-clip bg-[#F7F3E9] text-[#392F25]">
      <audio
        ref={audioRef}
        src="/bgAudio1.mp3"
        autoPlay
        loop
        preload="auto"
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
        onVolumeChange={(event) => setIsMusicMuted(event.currentTarget.muted)}
      />
      <motion.button
        type="button"
        onClick={toggleMusic}
        aria-label={
          !isMusicPlaying && autoplayBlocked
            ? "Play background music"
            : isMusicMuted
              ? "Unmute background music"
              : "Mute background music"
        }
        title={
          !isMusicPlaying && autoplayBlocked
            ? "Play background music"
            : isMusicMuted
              ? "Unmute music"
              : "Mute music"
        }
        whileHover={shouldReduceMotion ? undefined : { scale: 1.08, y: -2 }}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
        className="fixed bottom-5 right-5 z-[90] flex h-12 w-12 items-center justify-center rounded-full border border-[#EBD8B3]/70 bg-[#174B3A] text-[#F7F3E9] shadow-[0_8px_28px_rgba(34,30,19,0.28)] transition-colors hover:bg-[#28634D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6A66A] sm:bottom-7 sm:right-7 sm:h-14 sm:w-14"
      >
        {!isMusicPlaying && autoplayBlocked ? (
          <Play className="h-5 w-5 fill-current" aria-hidden="true" />
        ) : isMusicMuted ? (
          <VolumeX className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Volume2 className="h-5 w-5" aria-hidden="true" />
        )}
        <span className="sr-only" aria-live="polite">
          {!isMusicPlaying && autoplayBlocked
            ? "Music is ready. Press to play."
            : isMusicMuted
              ? "Background music is muted."
              : "Background music is playing."}
        </span>
      </motion.button>
      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-[100] h-1 origin-left bg-[#C6A66A]"
        style={{ scaleX: smoothScrollProgress }}
      />
      <div className="relative">
        {/* ==========================================
          HERO SECTION
      ========================================== */}
        <section
          ref={heroRef}
          className="sticky top-0 z-0 relative h-[100svh] flex items-center justify-center overflow-hidden"
        >
          {/* Background slideshow */}
          <motion.div
            className="absolute -inset-y-[10%] inset-x-0"
            style={{ y: shouldReduceMotion ? 0 : heroBackgroundY }}
          >
            {gardenBackgrounds.map((image, index) => (
              <div
                key={image}
                className="absolute inset-0 bg-cover bg-center transition-opacity duration-[2500ms] ease-in-out"
                style={{
                  backgroundImage: `url("${image}")`,
                  opacity: activeBackground === index ? 1 : 0,
                }}
              />
            ))}

            {/* Soft overlay for text readability */}
            <div className="absolute inset-0 bg-black/40" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/5 to-black/55" />
          </motion.div>

          {/* Subtle drifting petals in hero */}
          <PetalMotif
            className=" absolute top-24 left-[12%] z-10 w-4 h-6 text-[#EBD8B3]/45"
            driftY={12}
            rotateTo={18}
            duration={7.5}
          />
          <PetalMotif
            className=" absolute top-40 right-[14%] z-10 w-3.5 h-5 text-[#C6A66A]/45"
            driftY={9}
            rotateTo={-16}
            duration={6.8}
          />
          <PetalMotif
            className=" absolute bottom-28 left-[20%] z-10 w-3 h-5 text-white/30"
            driftY={8}
            rotateTo={12}
            duration={8.2}
          />

          {/* Hero content */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="relative z-10 mx-auto max-w-4xl px-5 py-24 text-center text-white"
          >
            {" "}
            <p className="uppercase tracking-[0.35em] text-xs md:text-sm mb-8 text-[#F7F3E9]">
              Together with our families
            </p>
            <div className="flex items-center justify-center gap-4 mb-8 text-[#C6A66A]">
              <span className="w-12 h-px bg-[#C6A66A]/70" />
              <WeddingRingsIcon className="w-7 h-5" />
              <span className="w-12 h-px bg-[#C6A66A]/70" />
            </div>
            {/* <p className="font-serif italic text-xl md:text-2xl mb-5">
            A beautiful beginning to forever
          </p> */}
            <h1 className="font-serif text-5xl sm:text-6xl md:text-8xl leading-tight tracking-wide">
              Opeoluwa
              <span className="block text-3xl md:text-5xl italic my-3 text-[#EBD8B3]">
                &amp;
              </span>
              Obademilade
            </h1>
            <div className="w-16 h-px bg-[#C6A66A] mx-auto my-8" />
            <p className="uppercase tracking-[0.3em] text-xs md:text-sm">
              A celebration of love, life &amp; forever
            </p>
            <p className="mt-10 font-serif italic text-lg md:text-xl">
              Welcome, {guest.guest_name}
            </p>
            <div className="flex  text-black items-center justify-center gap-4 mt-4 ">
              <Link
                className="w-fit  bg-white  px-3 py-1 rounded-sm text-sm font-bold font-serif "
                to="/"
              >
                RSVP
              </Link>
              {guest.day_invited === "Both" && (
                <Link
                  className="w-fit  bg-white  px-3 py-1 rounded-sm text-sm font-bold font-serif "
                  to="/April3"
                >
                  View Day 2
                </Link>
              )}
            </div>
            {/* <p className="mt-3 text-xs uppercase tracking-[0.25em] text-white/80">
            We are delighted to have you with us
          </p> */}
            <motion.a
              href="#our-story"
              onClick={(event) => {
                event.preventDefault();
                document.getElementById("our-story")?.scrollIntoView({
                  behavior: shouldReduceMotion ? "auto" : "smooth",
                  block: "start",
                });
              }}
              whileHover={
                shouldReduceMotion ? undefined : { y: -3, scale: 1.025 }
              }
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              className="inline-flex items-center gap-3 mt-10 border border-[#8B6B3D]/60 px-7 py-3 uppercase text-[10px] tracking-[0.25em] transition-all duration-500 bg-white text-gray-800 font-semibold shadow-lg shadow-black/10 animate-bounce"
            >
              Explore our celebration
              <motion.span
                aria-hidden="true"
                animate={shouldReduceMotion ? undefined : { y: [0, 4, 0] }}
                transition={{
                  duration: 1.6,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </motion.span>
            </motion.a>
          </motion.div>

          {/* Hashtag */}
          {/* <div className="absolute bottom-6 right-6 z-10 text-white/80 text-xs tracking-widest">
          #TheRoyalO
        </div> */}
        </section>

        {/* ==========================================
          WELCOME SECTION
      ========================================== */}
        <motion.section
          id="our-story"
          className="relative z-10 isolate mx-auto max-w-4xl overflow-hidden rounded-t-4xl bg-[#F7F3E9] px-6 py-18 text-center shadow-[0_-22px_55px_rgba(30,23,15,0.12)]"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
        >
          <FlowingWave />
          {/* Corner botanical blossoms and floating petals */}
          <BotanicalFlowerIcon className="pointer-events-none select-none hidden sm:block absolute top-14 left-4 w-16 h-16 text-[#C6A66A]/30" />
          <BotanicalFlowerIcon className="pointer-events-none select-none hidden sm:block absolute bottom-14 right-4 w-16 h-16 text-[#C6A66A]/30" />
          <PetalMotif
            className="hidden md:block absolute top-28 right-20 w-3.5 h-5 text-[#987744]/40"
            driftY={8}
            rotateTo={15}
            duration={6.5}
          />
          <PetalMotif
            className="hidden md:block absolute bottom-24 left-24 w-3 h-5 text-[#C6A66A]/45"
            driftY={7}
            rotateTo={-14}
            duration={7.2}
          />

          <div className="relative z-10">
            <p className="mb-4 text-xs uppercase tracking-[0.35em] text-[#86693D]">
              With love, from our hearts
            </p>

            <h2 className="font-serif text-4xl leading-tight font-semibold text-gray-800 md:text-6xl">
              A day made more beautiful
              <span className="block text-[#8B6B3D]">
                because you&apos;re here.
              </span>
            </h2>

            <div className="flex items-center justify-center gap-3 mt-3 text-[#C6A66A]">
              <span className="w-10 h-px bg-[#C6A66A]/70" />
              <BotanicalFlowerIcon className="w-5 h-5 text-[#C6A66A]" />
              <span className="w-10 h-px bg-[#C6A66A]/70" />
            </div>

            <motion.p
              initial={{ opacity: 0, x: 100 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ amount: 0.25 }}
              transition={{ duration: 0.75, ease: "easeOut" }}
              className="mx-auto mt-10 max-w-2xl text-base leading-8 text-gray-800 md:text-lg"
            >
              Some moments become memories we carry for a lifetime. This is one
              of those moments for us. As we begin this beautiful journey
              together, we are grateful to share the joy, laughter and love with
              the people who make our lives special.
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 100 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ amount: 0.25 }}
              transition={{ duration: 0.75, ease: "easeOut" }}
              className="mt-10 font-serif text-2xl italic text-[#8B6B3D]"
            >
              We cannot wait to have you be a part of our{" "}
              {guest.day1_time === "11:00 AM"
                ? "Joining"
                : "Canapes & Reception"}
              .
            </motion.p>
          </div>
        </motion.section>
      </div>

      {/* ==========================================
          CELEBRATION DETAILS
      ========================================== */}
      <motion.section
        className="relative isolate  bg-[#F1E8D8] px-6 py-24 text-[#392F25]"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.75, ease: "easeOut" }}
      >
        <JoinedHandsMotif />
        <BotanicalFlowerIcon className="pointer-events-none absolute -left-8 top-10 hidden h-24 w-24 text-[#C6A66A]/20 sm:block" />
        <BotanicalFlowerIcon className="pointer-events-none select-none hidden md:block absolute -top-6 -right-6 w-28 h-28 text-[#C6A66A]/15" />
        <PetalMotif
          className="hidden md:block absolute bottom-12 left-10 w-4 h-6 text-[#C6A66A]/30"
          driftY={9}
          rotateTo={16}
          duration={7.8}
        />

        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <p className="mb-5 text-xs uppercase tracking-[0.35em] text-[#86693D]">
            Save the occasion
          </p>

          <motion.h2
            initial={{ opacity: 0, scale: 0.5 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ amount: 0.25 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="mb-5 font-serif text-4xl text-gray-800 font-semibold md:text-6xl"
          >
            The{" "}
            {guest.day1_time === "11:00 AM" ? "Joining" : "Canapes & Reception"}
          </motion.h2>
          <p className="mx-auto mb-14 max-w-md font-serif text-lg italic text-[#665E50]">
            Follow the petals to find where our story blooms.
          </p>

          <div className="grid grid-cols-1 gap-6 text-left md:grid-cols-2 md:gap-8 ">
            <motion.div
              initial={{ opacity: 0, y: 100, scale: 0.5 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ amount: 0.25 }}
              transition={{ duration: 0.55 }}
              className="sticky top-6 self-start"
            >
              <RevealCard label="the date and time">
                <span className="text-sm font-medium uppercase tracking-[0.22em] text-[#8B6B3D]">
                  01 · The Date
                </span>
                <h3 className="mt-5 font-serif text-3xl text-[#8B6B3D]">
                  A day to remember
                </h3>
                <p className="mt-4 text-sm leading-7 text-[#665E50]">
                  Join us as we begin our forever, surrounded by our favorite
                  people.
                </p>
                <div className="mt-7 border-t border-[#C6A66A]/35 pt-5">
                  <p className="font-serif text-3xl text-[#8B6B3D]">
                    April 1, 2027
                  </p>
                  {guest.day1_time && (
                    <p className="mt-2 text-xs uppercase tracking-[0.16em] text-[#665E50]">
                      {guest.day1_time}
                    </p>
                  )}
                </div>
              </RevealCard>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: -300 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ amount: 0.25 }}
              transition={{ duration: 0.65, delay: 0.12 }}
            >
              <RevealCard label="the venue">
                <span className="text-sm font-medium uppercase tracking-[0.22em] text-[#8B6B3D]">
                  02 · The Venue
                </span>
                <h3 className="mt-5 font-serif text-3xl text-[#8B6B3D]">
                  Baywater Park Event Center
                </h3>
                <img
                  className="mt-5 aspect-16/8 w-full rounded-2xl object-cover"
                  src="/location1.jpeg"
                  alt="The wedding venue"
                />
                <p className="mt-4 text-sm leading-6 text-[#665E50]">
                  8a Wole Oleteju Crescent, Lekki Phase 1, Lagos, Nigeria
                </p>
                <a
                  className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#86693D]/35 px-5 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#8B6B3D] transition hover:bg-[#8B6B3D] hover:text-white"
                  href="https://maps.app.goo.gl/qJb6MByxC2SaPdZ89"
                  target="_blank"
                  rel="noreferrer"
                >
                  Get directions <span aria-hidden="true">↗</span>
                </a>

                <p className="mt-5 text-[#665E50] text-center ">
                  {" "}
                  <strong> Adult Only Event, No Kids Please!!!</strong>{" "}
                </p>
              </RevealCard>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* ==========================================
          GARDEN EXPERIENCE
      ========================================== */}
      {/* <motion.section
        className="relative isolate px-6 py-24"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.18 }}
        transition={{ duration: 0.75 }}
      >
        <PetalMotif
          className="hidden sm:block absolute top-14 right-10 w-3.5 h-5 text-[#C6A66A]/40"
          driftY={8}
          rotateTo={-12}
          duration={6.9}
        />

        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 md:gap-20 items-center">
          <div className="relative">
            <img
              src="/gardenBg.webp"
              alt="Beautiful garden wedding ceremony"
              className="w-full h-[450px] md:h-[600px] object-cover"
            />
            <div className="absolute -bottom-5 -right-5 border border-[#C6A66A] w-full h-full -z-10" />
            <BotanicalFlowerIcon className="pointer-events-none select-none hidden sm:block absolute -top-6 -left-6 w-14 h-14 text-[#C6A66A]/45 bg-[#F7F3E9] rounded-full p-2" />
          </div>

          <div className="py-8">
            <p className="mb-6 text-xs uppercase tracking-[0.3em] text-[#86693D]">
              A little piece of paradise
            </p>

            <h2 className="font-serif text-4xl leading-tight text-gray-800 font-semibold md:text-5xl">
              Where nature meets
              <span className="block italic text-[#8B6B3D]">our forever.</span>
            </h2>

            <div className="flex items-center gap-3 my-8 text-[#C6A66A]">
              <span className="w-10 h-px bg-[#C6A66A]/70" />
              <PetalMotif
                className="w-3.5 h-5 text-[#C6A66A]"
                driftY={4}
                rotateTo={10}
                duration={5.5}
              />
            </div>

            <p className="text-[#665E50] leading-8">
              Surrounded by the beauty of nature, the warmth of loved ones and
              the magic of this special day, we look forward to creating
              unforgettable memories together.
            </p>

            <p className="mt-8 font-serif text-xl italic text-[#8B6B3D]">
              With love, Opeoluwa &amp; Obademilade.
            </p>
          </div>
        </div>
      </motion.section> */}

      {/* ==========================================
          GALLERY
      ========================================== */}
      <WeddingGallery />

      {/* ==========================================
          GUEST INFORMATION
      ========================================== */}
      <motion.section
        className="relative isolate overflow-hidden bg-[#F4ECDE] px-6 pt-10 py-16 text-center"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ amount: 0.12 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        <BotanicalFlowerIcon className="pointer-events-none absolute -right-5 top-10  h-20 w-20 text-[#C6A66A]/30" />
        <BotanicalFlowerIcon className="pointer-events-none absolute -left-5 bottom-8  h-16 w-16 text-[#C6A66A]/25" />
        <PetalMotif
          className="absolute  top-8 left-[14%] w-3.5 h-5 text-[#987744]/40"
          driftY={7}
          rotateTo={14}
          duration={4.1}
        />
        <PetalMotif
          className="absolute  bottom-12 right-[15%] w-3.5 h-5 text-[#987744]/40"
          driftY={8}
          rotateTo={-15}
          duration={2.6}
        />

        <motion.h2
          initial={{ opacity: 0, x: 60 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ amount: 0.25 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
          className="mb-5 font-serif text-4xl text-gray-800 font-semibold md:text-5xl"
        >
          Dress Code
        </motion.h2>

        <motion.div className="max-w-2xl mt-2 mx-auto text-[#665E50] leading-5 flex flex-col gap-1 ">
          <p>
            {" "}
            <strong>Ladies</strong> : Pastel colours & fascinators{" "}
          </p>
          <p>
            {" "}
            <strong>Gentlemen</strong> : Tailored suits in Pastel tones finished
            with a tie.
          </p>

          <p className="mt-3">
            {" "}
            <strong>NOTE</strong> : NO WHITE OUTFIT{" "}
          </p>
        </motion.div>

        <div className="mt-6">
          <div>
            <img className="rounded-xl" src="/pastelPallete.jpeg" alt="" />
          </div>
          {/* Rounded-Arch Automatic Slideshow */}
          <div className="relative mx-auto mt-8 aspect-4/5 w-full max-w-md overflow-hidden rounded-[2.5rem] border-2 border-antique-gold/70 bg-[#F2E9D9] shadow-xl">
            <AnimatePresence mode="sync">
              <motion.img
                key={SLIDESHOW_IMAGES[slideIndex].src}
                src={SLIDESHOW_IMAGES[slideIndex].src}
                alt={SLIDESHOW_IMAGES[slideIndex].alt}
                initial={{ opacity: 0, scale: 1.5 }}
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
        </div>
      </motion.section>

      <AccessCardReveal guest={guest} />

      {/* ==========================================
          GIFTING
      ========================================== */}
      {/* <section className="relative isolate overflow-hidden bg-[#F6EFE2] px-6 py-24">
        <BotanicalFlowerIcon className="pointer-events-none absolute -right-7 bottom-12 hidden h-24 w-24 text-[#C6A66A]/25 sm:block" />
        <BotanicalFlowerIcon className="pointer-events-none absolute -left-6 top-20 hidden h-16 w-16 text-[#C6A66A]/25 sm:block" />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-8 -z-10 h-72 w-72 rounded-full bg-[#C6A66A]/10 blur-3xl"
          animate={{ scale: [0.9, 1.08, 0.9], opacity: [0.45, 0.75, 0.45] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        />
        <PetalMotif
          className="absolute left-[9%] top-12 hidden h-8 w-5 text-[#8B6B3D]/45 sm:block"
          driftY={12}
          rotateTo={18}
          duration={8}
        />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7 }}
          className="mx-auto max-w-2xl"
        >
          <div className="text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#C6A66A]/35 bg-white/70 text-[#8B6B3D]">
              <Gift className="h-5 w-5" strokeWidth={1.4} />
            </div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#86693D]">
              A little blessing
            </p>
            <h2 className="mt-3 font-serif text-4xl text-gray-800 font-semibold sm:text-5xl">
              Gifting
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#665E50] sm:text-base">
              Your presence is the greatest gift. If you would also like to send
              us a little something, we would be so grateful.
            </p>
          </div>

          <div className="relative mt-9 overflow-hidden rounded-[2rem] border border-[#C6A66A]/35 bg-[#FCF9F2] p-6 shadow-[0_20px_55px_rgba(23,75,58,0.08)] sm:p-9">
            <div className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-[#C6A66A]/15" />
            <div className="relative">
              <div className="flex items-center justify-between gap-4 border-b border-[#C6A66A]/25 pb-5">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.23em] text-[#8A806F]">
                    Bank
                  </p>
                  <p className="mt-1 font-serif text-2xl text-[#8B6B3D]">
                    {GIFTING_DETAILS.bankName}
                  </p>
                </div>
                <span className="rounded-full bg-[#8B6B3D]/7 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#86693D]">
                  {GIFTING_DETAILS.currency}
                </span>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.2em] text-[#8A806F]">
                    Account name
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#392F25]">
                    {GIFTING_DETAILS.accountName}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-[0.2em] text-[#8A806F]">
                    Account number
                  </p>
                  <p className="mt-1 font-serif text-xl tracking-[0.08em] text-[#8B6B3D]">
                    {GIFTING_DETAILS.accountNumber}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={copyAccountNumber}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#8B6B3D] px-5 py-3.5 text-xs font-medium uppercase tracking-[0.17em] text-white transition hover:bg-[#86693D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B6B3D]"
                aria-live="polite"
              >
                {copyState === "copied" ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copyState === "copied"
                  ? "Account number copied"
                  : copyState === "failed"
                    ? "Could not copy — please select the number"
                    : "Copy account number"}
              </button>
            </div>
          </div>
        </motion.div>
      </section> */}

      {/* ==========================================
          FOOTER
      ========================================== */}
      <footer className="relative isolate overflow-hidden bg-[#8B6B3D] px-6 py-16 text-center text-[#F7F3E9]">
        <BotanicalFlowerIcon className="pointer-events-none absolute left-[7%] top-8 hidden h-14 w-14 text-[#E1C997]/25 sm:block" />
        <BotanicalFlowerIcon className="pointer-events-none absolute bottom-8 right-[7%] hidden h-20 w-20 text-[#E1C997]/20 sm:block" />
        <div className="flex items-center justify-center gap-3 mb-5 text-[#C6A66A]/80">
          <span className="w-8 h-px bg-[#C6A66A]/50" />
          <WeddingRingsIcon className="w-6 h-4" />
          <span className="w-8 h-px bg-[#C6A66A]/50" />
        </div>

        <p className="font-serif italic text-3xl md:text-4xl">
          Opeoluwa &amp; Obademilade
        </p>

        <p className="text-white font-serif italic ">#TheRoyalO</p>

        <WeddingCountdown time={guest.day1_time} />

        <div className="w-10 h-px bg-[#C6A66A] mx-auto my-8" />

        <p className="text-white/60 text-xs tracking-widest">MADE WITH LOVE</p>
      </footer>
    </main>
  );
}
