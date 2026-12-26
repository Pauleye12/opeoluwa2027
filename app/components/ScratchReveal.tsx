import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Sparkles } from "lucide-react";

interface ScratchRevealProps {
  children: ReactNode;
  label: string;
  className?: string;
  coverTitle?: string;
}

export function ScratchReveal({
  children,
  label,
  className = "",
  coverTitle = "A little surprise",
}: ScratchRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const scratchDistance = useRef(0);
  const didScratch = useRef(false);
  const [progress, setProgress] = useState(0);
  const revealed = progress >= 1;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const paintBurgundyCover = () => {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(bounds.width * ratio);
      canvas.height = Math.round(bounds.height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const burgundy = context.createLinearGradient(
        0,
        0,
        bounds.width,
        bounds.height,
      );
      burgundy.addColorStop(0, "#68283F");
      burgundy.addColorStop(0.48, "#4A172D");
      burgundy.addColorStop(1, "#2F0D1D");
      context.globalCompositeOperation = "source-over";
      context.fillStyle = burgundy;
      context.fillRect(0, 0, bounds.width, bounds.height);
    };

    paintBurgundyCover();
    const observer = new ResizeObserver(paintBurgundyCover);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const scratch = (event: PointerEvent<HTMLDivElement>) => {
    const previous = lastPoint.current;
    if (!previous || revealed) return;
    const deltaX = event.clientX - previous.x;
    const deltaY = event.clientY - previous.y;
    const distance = Math.hypot(deltaX, deltaY);
    if (distance > 2) didScratch.current = true;
    scratchDistance.current += distance;
    lastPoint.current = { x: event.clientX, y: event.clientY };

    const bounds = event.currentTarget.getBoundingClientRect();
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    context.globalCompositeOperation = "destination-out";
    context.beginPath();
    context.arc(
      event.clientX - bounds.left,
      event.clientY - bounds.top,
      30,
      0,
      Math.PI * 2,
    );
    context.fill();
    context.globalCompositeOperation = "source-over";
    // A little more scratching than a quick swipe, while keeping the reveal brisk.
    setProgress(
      Math.min(1, scratchDistance.current / Math.max(bounds.width * 1.2, 1)),
    );
  };

  return (
    <div
      className={`relative isolate overflow-hidden ${className}`}
      onPointerDown={(event) => {
        if (revealed) return;
        lastPoint.current = { x: event.clientX, y: event.clientY };
        didScratch.current = false;
        if (event.pointerType === "mouse") {
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }}
      onPointerMove={(event) => {
        if (revealed) return;
        scratch(event);
      }}
      onPointerUp={() => {
        lastPoint.current = null;
      }}
      onPointerCancel={() => {
        lastPoint.current = null;
      }}
      onDragStart={(event) => event.preventDefault()}
      onClick={() => {
        // Ignore the synthetic click generated at the end of a scratch gesture.
        if (didScratch.current) didScratch.current = false;
      }}
      onKeyDown={(event) => {
        if (revealed) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setProgress(1);
        }
      }}
      role={revealed ? undefined : "button"}
      tabIndex={revealed ? undefined : 0}
      aria-label={
        revealed
          ? `${label} revealed`
          : `Scratch side to side to reveal ${label}`
      }
      style={{ touchAction: revealed ? "auto" : "pan-y" }}
    >
      <div
        className={`relative z-0 select-none ${revealed ? "pointer-events-auto" : "pointer-events-none"}`}
      >
        {children}
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 h-full w-full transition-opacity duration-700 ${revealed ? "opacity-0" : "opacity-100"}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-5 text-center text-[#F7F3E9] transition-opacity duration-500 ${revealed ? "opacity-0" : "opacity-100"}`}
      >
        <span className="absolute inset-3 rounded-[inherit] border border-[#D6A8B8]/35" />
        <span className="relative flex flex-col items-center gap-3">
          <Sparkles className="h-7 w-7 text-[#E7C8D1]" />
          <span className="font-serif text-2xl italic sm:text-3xl">
            {coverTitle}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/80">
            Scratch side to side to reveal {label}
          </span>
          {progress > 0 && (
            <span className="mt-1 h-1 w-28 overflow-hidden rounded-full bg-white/25">
              <span
                className="block h-full rounded-full bg-[#F7F3E9] transition-[width]"
                style={{ width: `${progress * 100}%` }}
              />
            </span>
          )}
        </span>
      </div>
    </div>
  );
}
