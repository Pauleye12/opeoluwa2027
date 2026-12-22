import { useRef, useState } from "react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { Download } from "lucide-react";
import type { DayInvited } from "~/types/wedding";
import { Link } from "react-router";

interface GuestAccessCardOverlayProps {
  guestName: string;
  dayInvited: DayInvited;
  day1Time?: string | null;
  accessCode?: string | null;
  qrToken?: string | null;
  showMainWebsiteLink?: boolean;
}

function formatCompactTime(raw?: string | null, fallback = "11am"): string {
  if (!raw || !raw.trim()) return fallback;
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, "");
  // Convert "12:00pm" -> "12pm", keep "12:30pm" as "12:30pm"
  return cleaned.replace(":00", "");
}

export function formatEventDateTime(
  dayInvited: DayInvited,
  day1Time?: string | null,
): string {
  const day1Formatted = formatCompactTime(day1Time, "11am");

  if (dayInvited === "Day 1") {
    return `1st April 2027, ${day1Formatted}`;
  }
  if (dayInvited === "Day 2") {
    return "3rd April 2027, 12pm";
  }
  return `April 1st & 3rd 2027, ${day1Formatted} and 12pm`;
}

export function GuestAccessCardOverlay({
  guestName,
  dayInvited,
  day1Time,
  accessCode,
  qrToken,
  showMainWebsiteLink = true,
}: GuestAccessCardOverlayProps) {
  const qrCanvasHostRef = useRef<HTMLDivElement>(null);
  const cardImgRef = useRef<HTMLImageElement>(null);
  const [downloading, setDownloading] = useState(false);
  const dateTimeText = formatEventDateTime(dayInvited, day1Time);
  const displayCode = accessCode || "PENDING";
  const qrValue = qrToken || accessCode || guestName;
  const isBoth = dayInvited === "Both";

  const handleDownloadCard = () => {
    if (downloading) return;
    const baseImg = cardImgRef.current;
    if (!baseImg || !baseImg.complete || baseImg.naturalWidth === 0) return;

    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = baseImg.naturalWidth || 1199;
      canvas.height = baseImg.naturalHeight || 1312;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#392F25";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Guest Name pill center (x: 50%, y: 42.7%)
      ctx.font = "600 32px Georgia, serif";
      ctx.fillText(
        guestName,
        canvas.width * 0.5,
        canvas.height * 0.427,
        canvas.width * 0.62,
      );

      // Date & Time pill center (x: 38.6%, y: 65.0%)
      ctx.font = isBoth
        ? "600 16px Inter, sans-serif"
        : "600 14px Inter, sans-serif";
      ctx.fillText(
        dateTimeText,
        canvas.width * 0.386,
        canvas.height * 0.65,
        canvas.width * 0.31,
      );

      // Access Code pill center (x: 38.6%, y: 76.7%)
      ctx.font = "700 24px monospace";
      ctx.fillText(
        displayCode,
        canvas.width * 0.386,
        canvas.height * 0.767,
        canvas.width * 0.31,
      );

      if (dayInvited === "Day 1") {
        ctx.textAlign = "left";
        ctx.font = "500 16px Georgia, serif";
        ctx.fillText(
          "(No Kids allowed)",
          canvas.width * 0.61,
          canvas.height * 0.92,
          canvas.width * 0.34,
        );
      }

      // QR Code inside right square (x: 62.3%..88.5%, y: 56.7%..80.7%)
      const qrCanvas = qrCanvasHostRef.current?.querySelector("canvas");
      if (qrCanvas) {
        const boxSize = Math.min(canvas.width * 0.22, canvas.height * 0.2);
        const qx = canvas.width * 0.754 - boxSize / 2;
        const qy = canvas.height * 0.687 - boxSize / 2;
        ctx.drawImage(qrCanvas, qx, qy, boxSize, boxSize);
      }

      const filename = `${guestName.toLowerCase().replace(/\s+/g, "-")}-access-card.png`;

      // Convert synchronously to Blob so iOS Safari preserves the user-gesture token
      const dataUrl = canvas.toDataURL("image/png");
      const base64 = dataUrl.split(",")[1];
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: "image/png" });
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mt-6 space-y-4 text-center">
      {/* Offscreen high-res QR canvas used for PNG download composition */}
      <div
        ref={qrCanvasHostRef}
        className="pointer-events-none fixed -left-[9999px] top-0 opacity-0"
        aria-hidden="true"
      >
        <QRCodeCanvas
          value={qrValue}
          size={320}
          level="M"
          fgColor="#174B3A"
          bgColor="#FFFFFF"
        />
      </div>

      {/* Responsive Visual Access Card Overlay */}
      <div className="relative mx-auto w-full max-w-lg overflow-hidden rounded-2xl shadow-xl">
        <img
          ref={cardImgRef}
          src="/access.png"
          alt="Wedding Access Card"
          className="block h-auto w-full select-none"
          draggable={false}
        />

        {/* GUEST NAME OVERLAY */}
        <div
          className="absolute flex items-center justify-center px-2 text-center"
          style={{ left: "16.5%", width: "67%", top: "40.4%", height: "4.6%" }}
        >
          <span className="truncate font-serif text-[clamp(11px,2.5vw,18px)] font-semibold tracking-wide text-[#392F25]">
            {guestName}
          </span>
        </div>

        {/* DATE & TIME OVERLAY */}
        <div
          className="absolute flex items-center justify-center px-1.5 text-center"
          style={{
            left: "21.8%",
            width: "33.6%",
            top: "62.7%",
            height: "4.6%",
          }}
        >
          <span
            className={`whitespace-nowrap leading-none font-semibold text-[#392F25] ${
              isBoth
                ? "text-[clamp(5px,1.2vw,8px)] tracking-tight"
                : "text-[clamp(6.5px,1.55vw,10.5px)]"
            }`}
          >
            {dateTimeText}
          </span>
        </div>

        {/* UNIQUE ACCESS CODE OVERLAY */}
        <div
          className="absolute flex items-center justify-center px-1.5 text-center"
          style={{
            left: "21.8%",
            width: "33.6%",
            top: "74.4%",
            height: "4.6%",
          }}
        >
          <span className="truncate font-mono text-[clamp(9px,1.9vw,13px)] font-bold tracking-wider text-[#174B3A]">
            {displayCode}
          </span>
        </div>

        {/* QR CODE OVERLAY */}
        <div
          className="absolute flex items-center justify-center p-[1.5%]"
          style={{ left: "62.3%", width: "26.2%", top: "56.7%", height: "24%" }}
        >
          <QRCodeSVG
            value={qrValue}
            className="h-full w-full"
            level="M"
            fgColor="#174B3A"
            bgColor="transparent"
          />
        </div>

        {dayInvited === "Day 1" && (
          <div
            className="absolute flex items-center whitespace-nowrap font-serif font-bold text-[clamp(12px,1.2vw,8px)] text-[#392F25]"
            style={{
              left: "60.5%",
              width: "34%",
              top: "90.9%",
              height: "2.2%",
            }}
          >
            (No Kids allowed)
          </div>
        )}
      </div>

      <div className="flex flex-col">
        <button
          type="button"
          disabled={downloading}
          onClick={handleDownloadCard}
          className="inline-flex justify-center items-center gap-2 rounded-full border border-[#C5A15B] bg-[#174B3A] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F7F3E9] shadow-sm transition hover:bg-[#28634D] disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {downloading ? "Preparing..." : "Download"}
        </button>

        {/* {showMainWebsiteLink && (
          <Link className="text-sm mt-3 underline " to="/april1">
            Follow this link to access the main website →
          </Link>
        )} */}
      </div>
    </div>
  );
}
