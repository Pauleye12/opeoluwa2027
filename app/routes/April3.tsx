import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  Calendar,
  Clock,
  Crown,
  Heart,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import type { Route } from "./+types/April3";
import { BackgroundMusic } from "~/components/BackgroundMusic";
import { GuestAccessCardOverlay } from "~/components/GuestAccessCardOverlay";
import { ScratchReveal } from "~/components/ScratchReveal";
import type { DayInvited } from "~/types/wedding";
import { WeddingCountdown } from "./April1";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Opeoluwa & Obademilade — April 3rd, 2027 Traditional Wedding" },
    {
      name: "description",
      content:
        "Traditional wedding celebration for Opeoluwa & Obademilade on April 3rd, 2027.",
    },
  ];
}

const RSVP_STORAGE_KEY = "ope2027_rsvp_guest";

const COUPLE_BACKGROUNDS = [
  "/photo1.jpeg",
  "/photo4.jpeg",
  "/photo5.jpeg",
  "/photo6.jpeg",
];

interface PersistedGuest {
  matched: boolean;
  guest_name: string;
  day_invited: DayInvited;
  day1_time?: string | null;
  access_code?: string | null;
  qr_token?: string | null;
}

export default function April3() {
  const navigate = useNavigate();
  const [guest, setGuest] = useState<PersistedGuest | null>(null);
  const [bgIndex, setBgIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  // Quietly verify localStorage RSVP & Day 2 / Both eligibility, or redirect to RSVP page
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RSVP_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedGuest;
        if (
          parsed?.matched &&
          parsed.guest_name &&
          (parsed.day_invited === "Day 2" || parsed.day_invited === "Both")
        ) {
          setGuest(parsed);
          return;
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
    navigate("/", { replace: true });
  }, [navigate]);

  // Static background slideshow cycling smoothly
  useEffect(() => {
    const timer = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % COUPLE_BACKGROUNDS.length);
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  if (!guest) {
    return <div className="min-h-screen bg-[#260D19]" />;
  }

  return (
    <div className="relative min-h-screen w-full  bg-[#260D19] text-[#F4EBDD]">
      <BackgroundMusic src="/bgAudio2.mp3" />
      {/* FIXED STATIC CHANGING COUPLE PORTRAIT BACKGROUND */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <AnimatePresence mode="sync">
          <motion.img
            key={COUPLE_BACKGROUNDS[bgIndex]}
            src={COUPLE_BACKGROUNDS[bgIndex]}
            alt="Opeoluwa and Obademilade"
            initial={{ opacity: 0, scale: 1.07 }}
            animate={{ opacity: 0.58, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.8, ease: "easeInOut" }}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        </AnimatePresence>

        {/* Rich Royal Burgundy & Deep Wine Atmospheric Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(38,13,25,0.58) 0%, rgba(74,23,45,0.28) 45%, rgba(38,13,25,0.76) 100%)",
          }}
        />
      </div>

      {/* SCROLLING FOREGROUND */}
      <div className="relative z-10 pb-15 ">
        {/* TOP NAV */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6"
        >
          <div className="flex items-center gap-3">
            {guest.day_invited === "Both" && (
              <Link
                to="/april1"
                className="rounded-full bg-[#4A172D]/55 px-4 py-2 text-[11px] font-medium tracking-wider text-[#F4EBDD] backdrop-blur-xs transition hover:bg-[#792F45]/70"
              >
                View Day 1
              </Link>
            )}
            <Link
              to="/"
              className="rounded-full bg-[#4A172D]/55 px-4 py-2 text-[11px] font-medium tracking-wider text-[#C6A36B] backdrop-blur-xs transition hover:bg-[#792F45]/70"
            >
              RSVP
            </Link>
          </div>
        </motion.header>

        {/* HERO SECTION (Directly on the changing background, orchestrated entrance) */}
        <section className="mx-auto flex min-h-[86dvh] max-w-4xl flex-col items-center justify-center overflow-hidden px-6 pb-16 pt-6 text-center">
          <div className="w-full">
            {/* <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full bg-[#260D19]/45 px-4 py-1.5 text-[11px] uppercase tracking-[0.26em] text-[#C6A36B] backdrop-blur-xs">
              <Crown className="h-3.5 w-3.5" />
              Traditional Wedding Celebration
            </div> */}
            <div className="mt-3 mb-8 flex w-full flex-col items-center justify-center">
              <motion.img
                initial={{ opacity: 0, y: -28, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.65,
                  delay: 0.15,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="w-20"
                src="logo.png"
                alt="The Royal O Logo"
              />
              <motion.span
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-serif text-xs font-semibold uppercase tracking-[0.34em] text-[#C6A36B]"
              >
                #TheRoyalO
              </motion.span>
            </div>

            <h1
              className="flex flex-col items-center text-5xl font-bold leading-tight text-[#F4EBDD] drop-shadow-[0_6px_24px_rgba(16,4,10,0.75)] sm:text-7xl md:text-8xl"
              style={{ fontFamily: "'Great Vibes', cursive" }}
            >
              <motion.span
                initial={{ opacity: 0, x: -48 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.7,
                  delay: 0.55,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                Opeoluwa
              </motion.span>
              <motion.span
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: 0.5,
                  delay: 0.72,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="text-[#C6A36B]"
              >
                &amp;
              </motion.span>
              <motion.span
                initial={{ opacity: 0, x: 48 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.7,
                  delay: 0.88,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                Obademilade
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                delay: 1.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-4 font-serif text-base uppercase tracking-[0.3em] text-[#C6A36B] drop-shadow-sm sm:text-lg"
            >
              Saturday, 3rd April 2027
            </motion.p>

            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{
                duration: 0.55,
                delay: 1.24,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mx-auto my-6 h-px w-24 origin-center bg-gradient-to-r from-transparent via-[#C6A36B]/85 to-transparent"
            />

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.65,
                delay: 1.4,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mx-auto max-w-lg text-sm leading-relaxed text-[#F4EBDD]/90 drop-shadow-sm sm:text-base"
            >
              Welcome,{" "}
              <span className="font-semibold text-[#C6A36B]">
                {guest.guest_name}
              </span>
              . We are deeply honored to celebrate our traditional union with
              you in royal splendor.
            </motion.p>

            <motion.a
              href="#how-we-met"
              initial={{ opacity: 0, y: 18, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: 0.55,
                delay: 1.58,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: 2 }}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById("how-we-met")?.scrollIntoView({
                  behavior: shouldReduceMotion ? "auto" : "smooth",
                  block: "start",
                });
              }}
              className="mt-9 inline-flex items-center gap-2 rounded-full bg-[#C6A36B] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#260D19] shadow-lg transition hover:bg-[#D4B37B]"
            >
              Explore Details
              <ArrowDown className="h-3.5 w-3.5" />
            </motion.a>
          </div>
        </section>

        {/* Countdown */}
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ amount: 0.25 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
          className="w-full flex justify-center items-center"
        >
          <WeddingCountdown time="12:00 PM" day={3} />
        </motion.div>

        {/* HOW WE MET SECTION */}
        <section id="how-we-met" className="mx-auto max-w-4xl px-6 py-14">
          <motion.div
            initial={{ opacity: 0, y: 150 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="rounded-[2.25rem] bg-[#4A172D]/45 p-8 px-5 text-center shadow-[0_24px_60px_rgba(14,4,9,0.45)] backdrop-blur-sm sm:p-12"
          >
            {/* <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#792F45]/55 text-[#C6A36B]">
              <Heart className="h-5 w-5" />
            </div> */}
            {/* <p className="font-serif text-xs uppercase tracking-[0.34em] text-[#C6A36B]"></p> */}
            <h2 className="mt-2 font-serif text-4xl font-semibold text-[#F4EBDD] sm:text-5xl flex justify-center items-center gap-3 ">
              Our Story <Heart className="h-5 w-5 mt-2 text-[#C6A36B]" />
            </h2>
            <div className="mx-auto my-5 h-px w-20 bg-gradient-to-r from-transparent via-[#C6A36B]/75 to-transparent" />
            <div className="max-w-2xl space-y-4  leading-relaxed text-[#F4EBDD]/85 font-serif text-base">
              <p>
                Who knew a simple bridal group chat would be where our love
                story began? ❤️
              </p>
              <p>
                He was a groomsman for his cousin, and I was a bridesmaid for my
                friend. What started as sweet exchanges, playful teasing and
                little compliments soon blossomed into something neither of us
                expected. Before we knew it, our conversations moved from the
                group chat to our private DMs, where we got to know each other,
                built a beautiful friendship and slowly became part of each
                other's lives.
              </p>
              <p>
                Looking back, it's amazing how something so simple led to
                something so special. From strangers in a group chat to best
                friends, soulmates and now husband and wife.
              </p>
              <p>
                Sometimes, the most beautiful love stories begin in the most
                unexpected ways. And ours is proof of that. ❤️
              </p>
            </div>
          </motion.div>
        </section>

        {/* EVENT DETAILS GLASSY SECTION */}
        <section
          id="celebration-details"
          className="mx-auto max-w-5xl px-6 pt-14"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="mb-10 text-center   "
          >
            {/* <p className="font-serif text-xs uppercase tracking-[0.34em] text-[#C6A36B]">
              Royal Ceremony
            </p> */}
            <h2 className="mt-2 font-serif text-4xl font-semibold text-[#F4EBDD] sm:text-5xl">
              The Celebration
            </h2>
          </motion.div>
        </section>

        <div className="relative">
          <section className="sticky top-4 z-10 mx-auto max-w-5xl px-6 pb-14">
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55 }}
              whileHover={{ y: -4 }}
              className="  "
            >
              <ScratchReveal
                label="the date, time, and dress code"
                className="min-h-72 rounded-3xl bg-[#4A172D]/45 p-7 text-center shadow-[0_20px_50px_rgba(14,4,9,0.45)] backdrop-blur-sm  "
              >
                <div className="mx-auto mb-3 flex w-full gap-3 items-center justify-center rounded-2xl  text-[#C6A36B]">
                  {/* <Icon className="h-5 w-5" />{" "} */}
                  <Calendar className="h-5 w-5" />
                  <p className="font-serif text-sm uppercase tracking-[0.06em] font-semibold text-[#C6A36B]">
                    The Date
                  </p>
                </div>

                <h3 className="mt-1 font-serif text-2xl font-semibold text-[#F4EBDD]">
                  Saturday, 3rd April 2027
                </h3>
                <div className="mx-auto mt-5 flex w-full gap-3 items-center justify-center rounded-2xl  text-[#C6A36B]">
                  {/* <Icon className="h-5 w-5" />{" "} */}
                  <Clock className="h-5 w-5" />
                  <p className="font-serif text-sm uppercase tracking-[0.06em] font-semibold text-[#C6A36B]">
                    Time
                  </p>
                </div>

                <h3 className="mt-1 font-serif text-2xl font-semibold text-[#F4EBDD]">
                  11:00 AM Prompt
                </h3>
                <div className="mx-auto mt-5 flex w-full gap-3 items-center justify-center rounded-2xl  text-[#C6A36B]">
                  {/* <Icon className="h-5 w-5" />{" "} */}
                  <Calendar className="h-5 w-5" />
                  <p className="font-serif text-sm uppercase tracking-[0.06em] font-semibold text-[#C6A36B]">
                    Dress Code
                  </p>
                </div>

                <h3 className="mt-1 font-serif text-2xl font-semibold text-[#F4EBDD]">
                  Aso-Ebi
                </h3>
                {/* <p className="mt-2 text-xs leading-relaxed text-[#F4EBDD]/75">
                    {item.sub}
                  </p> */}
              </ScratchReveal>
            </motion.div>
          </section>

          {/* VENUE SECTION */}
          <section
            id="venue"
            className="sticky top-4 z-20 mx-auto max-w-4xl px-6 pb-10"
          >
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65 }}
            >
              <ScratchReveal
                label="the venue and location"
                className="rounded-[2.25rem] bg-[#4A172D]/45 p-8 px-5 text-center shadow-[0_24px_60px_rgba(14,4,9,0.45)] backdrop-blur-sm sm:p-12"
              >
                <div className="mx-auto mb-4 flex w-full gap-3 items-center justify-center rounded-2xl text-[#C6A36B]">
                  <MapPin className="h-5 w-5" />{" "}
                  <p className="font-serif text-sm uppercase tracking-[0.06em] font-semibold text-[#C6A36B]">
                    The Venue
                  </p>
                </div>

                <h2 className="mt-2 font-serif text-3xl font-semibold text-[#F4EBDD] sm:text-4xl">
                  The Five Palm, Oniru
                </h2>
                <div className="flex items-center my-3 justify-center">
                  <img
                    className="object-top aspect-video rounded-2xl "
                    src="location2.png"
                    alt=""
                  />
                </div>
                <p className="mt-2 text-sm text-[#F4EBDD]/85">
                  Remi Olowude Street, Eti-Osa, Lekki 106104, Lagos, Nigeria.
                </p>
                {/* <p className="mx-auto mt-3 max-w-lg text-xs leading-relaxed text-[#F4EBDD]/70">
              Complimentary valet parking and dedicated security reception will
              be available at the main courtyard entrance from 11:30 AM.
            </p> */}
                <a
                  href="https://maps.app.goo.gl/CtNw4UHswAsm87nt7"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#C6A36B]/65 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-[#F4EBDD] transition hover:bg-[#C6A36B]"
                >
                  View on Maps →
                </a>
              </ScratchReveal>
            </motion.div>
          </section>
        </div>

        {/* PERSONALIZED ACCESS CARD SECTION */}
        <section className="mx-auto max-w-3xl px-6 py-12 overflow-x-hidden ">
          <motion.div className="rounded-[2.5rem] bg-[#4A172D]/45 p-6 text-center shadow-[0_28px_70px_rgba(14,4,9,0.55)] backdrop-blur-sm sm:p-10 overflow-x-hidden">
            {/* <p className="font-serif text-xs uppercase tracking-[0.34em] text-[#C6A36B]">
              Your Entry Pass
            </p> */}
            <motion.h2
              initial={{ opacity: 0, x: 100 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ amount: 0.2 }}
              transition={{ duration: 0.65 }}
              className="mt-2 font-serif text-3xl font-semibold text-[#F4EBDD] sm:text-4xl"
            >
              Personalized Access Card
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 100 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ amount: 0.2 }}
              transition={{ duration: 0.65 }}
              className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#F4EBDD]/80 sm:text-sm mb-3"
            >
              Download or Screenshot your access code to present your QR code or
              unique access code at the venue entrance for seamless check-in.
            </motion.p>
            <ScratchReveal
              label="your personalized access card"
              coverTitle="Made just for you"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ amount: 0.2 }}
                transition={{ duration: 0.85 }}
                className="w-full flex flex-col justify-center items-center overflow-x-hidden "
              >
                <GuestAccessCardOverlay
                  guestName={guest.guest_name}
                  dayInvited={guest.day_invited}
                  day1Time={guest.day1_time}
                  accessCode={guest.access_code}
                  qrToken={guest.qr_token}
                />

                <p className="mt-4 text-sm">
                  Download or Screenshot your personalised access card
                </p>
              </motion.div>
            </ScratchReveal>
          </motion.div>
        </section>

        {/* RSVP CONTACT SECTION */}
        <section id="rsvp-contact" className="mx-auto max-w-4xl px-6 py-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="rounded-[2.25rem] bg-[#4A172D]/45 p-8 text-center shadow-[0_24px_60px_rgba(14,4,9,0.45)] backdrop-blur-sm sm:p-10"
          >
            {/* <p className="font-serif text-xs uppercase tracking-[0.34em] text-[#C6A36B]">
              Guest Concierge
            </p> */}
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#F4EBDD] sm:text-4xl">
              Guest Concierge
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#F4EBDD]/80 sm:text-sm">
              Need assistance with your invitation, seating, or arrival
              logistics? Reach our celebration concierge team below.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <a
                href="tel:+2348000002027"
                className="flex items-center justify-center gap-3 rounded-2xl bg-[#792F45]/45 px-5 py-4 text-left transition hover:bg-[#792F45]/65"
              >
                <Phone className="h-4 w-4 shrink-0 text-[#C6A36B]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6A36B]">
                    Phone / WhatsApp
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#F4EBDD]">
                    +234 800 000 2027
                  </p>
                </div>
              </a>

              {/* <a
                href="mailto:rsvp@theroyalo2027.com"
                className="flex items-center justify-center gap-3 rounded-2xl bg-[#792F45]/45 px-5 py-4 text-left transition hover:bg-[#792F45]/65"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#C6A36B]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6A36B]">
                    Concierge Email
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#F4EBDD]">
                    rsvp@theroyalo2027.com
                  </p>
                </div>
              </a> */}
            </div>
          </motion.div>
        </section>

        <section id="rsvp-contact" className="mx-auto max-w-4xl px-6 py-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="rounded-[2.25rem] bg-[#4A172D]/45 p-8 text-center shadow-[0_24px_60px_rgba(14,4,9,0.45)] backdrop-blur-sm sm:p-10 pt-5"
          >
            {/* <p className="font-serif text-xs uppercase tracking-[0.34em] text-[#C6A36B]">
              Guest Concierge
            </p> */}
            <h2 className=" font-serif text-3xl font-semibold text-[#F4EBDD] sm:text-4xl">
              So...
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#F4EBDD]/80 sm:text-sm">
              We look forward to seeing you and spending this special day with
              you.❤️❤️
            </p>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
