import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

type RSVPGuest = {
  access_code: string;
  day1_time: string | null;
  day_invited: string;
  guest_name: string;
  matched: boolean;
  persisted_at: string;
  qr_token: string;
  rsvp_status: string;
};

const STORAGE_KEY = "ope2027_rsvp_guest";
const RSVP_ROUTE = "/rsvp";

// Make sure these filenames match the files in your public folder.
const gardenBackgrounds = ["/gardenBg.jpg", "/gardeBg2.jpg", "/gardenBg3.jpg"];

const SLIDESHOW_IMAGES = [
  { src: "/pastelMen.jpg", alt: "Men Pastel Outfit" },
  { src: "/pastelWomen.jpg", alt: "Women Pastel Outfit" },
  { src: "/pastelWomen2.jpg", alt: "Women Pastel Outfit" },
  { src: "/pastelWomen3.jpg", alt: "Women Pastel Outfit" },
];

export default function April1() {
  const navigate = useNavigate();
  const [slideIndex, setSlideIndex] = useState(0);
  const [guest, setGuest] = useState<RSVPGuest | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [activeBackground, setActiveBackground] = useState(0);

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
        parsedGuest.rsvp_status?.toLowerCase() === "pending";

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
    const interval = window.setInterval(() => {
      setActiveBackground(
        (current) => (current + 1) % gardenBackgrounds.length,
      );
    }, 7000);

    return () => window.clearInterval(interval);
  }, []);

  // Automatic smooth slideshow
  useEffect(() => {
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDESHOW_IMAGES.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  // Prevent wedding content from flashing before RSVP verification.
  if (isChecking || !guest) {
    return (
      <main className="min-h-screen bg-[#F7F3E9] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#174B3A] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm tracking-[0.2em] text-[#174B3A] uppercase">
            Preparing your experience
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-[#F7F3E9] text-[#392F25] overflow-hidden">
      {/* ==========================================
          HERO SECTION
      ========================================== */}
      <section className="relative min-h-[90svh] md:min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background slideshow */}
        <div className="absolute inset-0">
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
          <div className="absolute inset-0 bg-black/50" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/40" />
        </div>

        {/* Hero content */}
        <div className="relative z-10 text-center text-white px-5 py-24 max-w-4xl mx-auto">
          <p className="uppercase tracking-[0.35em] text-xs md:text-sm mb-8 text-[#F7F3E9]">
            Together with our families
          </p>

          <div className="w-16 h-px bg-[#C5A15B] mx-auto mb-8" />

          <p className="font-serif italic text-xl md:text-2xl mb-5">
            A beautiful beginning to forever
          </p>

          <h1 className="font-serif text-5xl sm:text-6xl md:text-8xl leading-tight tracking-wide">
            Opeoluwa
            <span className="block text-3xl md:text-5xl italic my-3 text-[#E8D5AD]">
              &
            </span>
            Obademilade
          </h1>

          <div className="w-16 h-px bg-[#C5A15B] mx-auto my-8" />

          <p className="uppercase tracking-[0.3em] text-xs md:text-sm">
            A celebration of love, life & forever
          </p>

          <p className="mt-10 font-serif italic text-lg md:text-xl">
            Welcome, {guest.guest_name}
          </p>

          <p className="mt-3 text-xs uppercase tracking-[0.25em] text-white/80">
            We are delighted to have you with us
          </p>

          <a
            href="#our-story"
            className="inline-flex items-center gap-3 mt-14 border border-white/60 px-7 py-3 uppercase text-[10px] tracking-[0.25em] hover:bg-white hover:text-[#174B3A] transition-all duration-500"
          >
            Explore our celebration
            <span>↓</span>
          </a>
        </div>

        {/* Hashtag */}
        {/* <div className="absolute bottom-6 right-6 z-10 text-white/80 text-xs tracking-widest">
          #TheRoyalO
        </div> */}
      </section>

      {/* ==========================================
          WELCOME SECTION
      ========================================== */}
      <section
        id="our-story"
        className="py-24 md:py-32 px-6 text-center max-w-4xl mx-auto"
      >
        <p className="uppercase tracking-[0.35em] text-xs text-[#28634D] mb-7">
          With love, from our hearts
        </p>

        <h2 className="font-serif text-4xl md:text-6xl text-[#174B3A] leading-tight">
          A day made more beautiful
          <span className="block italic text-[#9B8050]">
            because you're here.
          </span>
        </h2>

        <div className="w-12 h-px bg-[#C5A15B] mx-auto my-9" />

        <p className="text-[#665E50] text-base md:text-lg leading-8 max-w-2xl mx-auto">
          Some moments become memories we carry for a lifetime. This is one of
          those moments for us. As we begin this beautiful journey together, we
          are grateful to share the joy, laughter and love with the people who
          make our lives special.
        </p>

        <p className="font-serif italic text-2xl text-[#174B3A] mt-10">
          We cannot wait to celebrate with you.
        </p>
      </section>

      {/* ==========================================
          CELEBRATION DETAILS
      ========================================== */}
      <section className="bg-[#174B3A] text-[#F7F3E9] py-24 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="uppercase tracking-[0.35em] text-xs text-[#C5A15B] mb-5">
            Save the occasion
          </p>

          <h2 className="font-serif text-4xl md:text-6xl mb-16">
            The Celebration
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div>
              <span className="text-[#C5A15B] text-2xl">01</span>
              <h3 className="font-serif text-2xl mt-4 mb-3">The Date</h3>
              <p className="text-white/70 text-sm tracking-widest">
                April 1, 2027- {guest.day1_time?.toUpperCase()}
              </p>
            </div>

            <div className="w-full flex flex-col items-center justify-center gap-1 ">
              <span className="text-antique-gold text-2xl">02</span>
              <h3 className="font-serif text-2xl mt-2 mb-2">The Venue</h3>
              <div className="overflow-hidden rounded-2xl">
                <img
                  className="w-full h-full aspect-video object-cover "
                  src="./location1.jpeg"
                  alt=""
                />
              </div>
              <p className="text-white tracking-widest mt-2">
                8a Wole Oleteju crescent Lekki phase 1 Lagos, Nigeria
              </p>
              <a
                className="mt-3 py-3 w-full bg-white text-[#174B3A] rounded-xl "
                href="https://maps.app.goo.gl/qJb6MByxC2SaPdZ89"
              >
                Get Directions
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          GARDEN EXPERIENCE
      ========================================== */}
      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 md:gap-20 items-center">
          <div className="relative">
            <img
              src="/gardenBg.webp"
              alt="Beautiful garden wedding ceremony"
              className="w-full h-[450px] md:h-[600px] object-cover"
            />
            <div className="absolute -bottom-5 -right-5 border border-[#C5A15B] w-full h-full -z-10" />
          </div>

          <div className="py-8">
            <p className="uppercase tracking-[0.3em] text-xs text-[#28634D] mb-6">
              A little piece of paradise
            </p>

            <h2 className="font-serif text-4xl md:text-5xl text-[#174B3A] leading-tight">
              Where nature meets
              <span className="italic block text-[#9B8050]">our forever.</span>
            </h2>

            <div className="w-12 h-px bg-[#C5A15B] my-8" />

            <p className="text-[#665E50] leading-8">
              Surrounded by the beauty of nature, the warmth of loved ones and
              the magic of this special day, we look forward to creating
              unforgettable memories together.
            </p>

            <p className="font-serif italic text-xl text-[#174B3A] mt-8">
              With love, Opeoluwa & Obademilade.
            </p>
          </div>
        </div>
      </section>

      {/* ==========================================
          GUEST INFORMATION
      ========================================== */}
      <section className="bg-[#EDE8DC] py-10 px-6 text-center">
        <h2 className="font-serif text-4xl md:text-5xl text-[#174B3A] mb-3 ">
          Dress Code
        </h2>

        <p className="max-w-2xl mx-auto text-[#665E50] leading-5">
          The dress code for the day is pastel colors as displayed below.
        </p>

        <div className="mt-6">
          <div>
            <img className="rounded-xl" src="/pastelPallete.jpeg" alt="" />
          </div>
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
        </div>
      </section>

      {/* ==========================================
          FOOTER
      ========================================== */}
      <footer className="bg-[#174B3A] text-center text-[#F7F3E9] py-16 px-6">
        <p className="font-serif italic text-3xl md:text-4xl">
          Opeoluwa & Obademilade
        </p>

        <p className="text-[#C5A15B] uppercase tracking-[0.35em] text-xs mt-6">
          #TheRoyalO
        </p>

        <div className="w-10 h-px bg-[#C5A15B] mx-auto my-8" />

        <p className="text-white/60 text-xs tracking-widest">MADE WITH LOVE</p>
      </footer>
    </main>
  );
}
