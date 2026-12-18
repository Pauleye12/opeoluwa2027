import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";

interface BackgroundMusicProps {
  src?: string;
}

/**
 * Plays ambient background music on page load (using `src` if available, or a
 * gentle Web Audio API harmonic pad fallback) and respects browser autoplay
 * rules by resuming on first user interaction if blocked.
 */
export function BackgroundMusic({ src = "/music.mp3" }: BackgroundMusicProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [useSynthFallback, setUseSynthFallback] = useState(false);

  const stopSynth = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (ctxRef.current && ctxRef.current.state === "running") {
      void ctxRef.current.suspend();
    }
  };

  const startSynth = async () => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    if (ctx.state !== "running") return false;

    // Gentle romantic Fmaj7 -> Dm9 -> Bbmaj7 -> C6 arpeggiated pad
    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 220.0, 261.63],
    ];
    let chordIdx = 0;

    const playChord = () => {
      if (!ctxRef.current || ctxRef.current.state !== "running") return;
      const now = ctxRef.current.currentTime;
      const notes = chords[chordIdx % chords.length];
      chordIdx++;

      notes.forEach((freq, i) => {
        if (!ctxRef.current) return;
        const osc = ctxRef.current.createOscillator();
        const gain = ctxRef.current.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.18);

        gain.gain.setValueAtTime(0.0001, now + i * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.028, now + i * 0.18 + 0.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.18 + 4.2);

        osc.connect(gain);
        gain.connect(ctxRef.current.destination);
        osc.start(now + i * 0.18);
        osc.stop(now + i * 0.18 + 4.4);
      });
    };

    if (!intervalRef.current) {
      playChord();
      intervalRef.current = setInterval(playChord, 4200);
    }
    return true;
  };

  useEffect(() => {
    let mounted = true;
    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0.4;
    audioRef.current = audio;

    let fallbackActive = false;

    const onAudioError = () => {
      fallbackActive = true;
      setUseSynthFallback(true);
    };
    audio.addEventListener("error", onAudioError);

    const tryAutoplay = async () => {
      if (!mounted) return;
      if (!fallbackActive) {
        try {
          await audio.play();
          if (mounted) setIsPlaying(true);
          return;
        } catch {
          // Either missing file or browser blocked autoplay; check if file exists
          if (audio.error) {
            fallbackActive = true;
            setUseSynthFallback(true);
          }
        }
      }

      if (fallbackActive) {
        const started = await startSynth();
        if (mounted && started) {
          setIsPlaying(true);
          return;
        }
      }

      // Attach one-time interaction listener if browser blocked autoplay
      const unlock = async () => {
        if (!mounted) return;
        if (!fallbackActive) {
          try {
            await audio.play();
            if (mounted) setIsPlaying(true);
            cleanupUnlock();
            return;
          } catch {
            fallbackActive = true;
            setUseSynthFallback(true);
          }
        }
        const ok = await startSynth();
        if (mounted && ok) {
          setIsPlaying(true);
          cleanupUnlock();
        }
      };

      const cleanupUnlock = () => {
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
      };

      window.addEventListener("pointerdown", unlock, { once: true });
      window.addEventListener("keydown", unlock, { once: true });
    };

    void tryAutoplay();

    return () => {
      mounted = false;
      audio.removeEventListener("error", onAudioError);
      audio.pause();
      audioRef.current = null;
      stopSynth();
      if (ctxRef.current) {
        void ctxRef.current.close();
        ctxRef.current = null;
      }
    };
  }, [src]);

  const toggleMusic = async () => {
    if (isPlaying) {
      audioRef.current?.pause();
      stopSynth();
      setIsPlaying(false);
      return;
    }

    if (!useSynthFallback && audioRef.current && !audioRef.current.error) {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
        return;
      } catch {
        setUseSynthFallback(true);
      }
    }

    const ok = await startSynth();
    if (ok) setIsPlaying(true);
  };

  return (
    <motion.button
      type="button"
      onClick={() => void toggleMusic()}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      aria-label={isPlaying ? "Mute background music" : "Play background music"}
      className="fixed bottom-5 right-5 z-40 inline-flex items-center justify-center gap-2 rounded-full bg-[#4A172D]/75  h-14 w-14  text-xs font-medium text-[#F4EBDD] shadow-[0_12px_30px_rgba(14,4,9,0.45)] backdrop-blur-sm transition hover:bg-[#792F45]/85"
    >
      {isPlaying ? (
        <Volume2 className="h-4 w-4 text-[#C6A36B]" />
      ) : (
        <VolumeX className="h-4 w-4 text-[#C6A36B]/70" />
      )}
      {/* <span className="tracking-wider uppercase text-[10px]">
        {isPlaying ? "Music On" : "Music Off"}
      </span> */}
    </motion.button>
  );
}
