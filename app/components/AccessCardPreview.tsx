import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, Printer, ShieldAlert, ShieldCheck } from "lucide-react";
import type { AccessCard, DayInvited } from "~/types/wedding";

interface AccessCardPreviewProps {
  guestName: string;
  dayInvited: DayInvited;
  tableAssignment?: string | null;
  partySize?: number;
  weddingTitle?: string;
  card: AccessCard;
}

export function AccessCardPreview({
  guestName,
  dayInvited,
  tableAssignment,
  partySize = 1,
  weddingTitle = "Ope 2027",
  card,
}: AccessCardPreviewProps) {
  const svgWrapperRef = useRef<HTMLDivElement>(null);

  const handleDownloadSvg = () => {
    const svg = svgWrapperRef.current?.querySelector("svg");
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svg);
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${guestName.toLowerCase().replace(/\s+/g, "-")}-${card.access_code}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const dayLabel =
    dayInvited === "Both" ? "Day 1 & Day 2" : dayInvited;

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="relative overflow-hidden rounded-3xl border border-[#DFD5C5] bg-gradient-to-b from-[#FFFFFF] to-[#FAF6EE] p-7 text-center shadow-sm">
        <div className="mb-4 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-[#8C6D46]">
          <span>{weddingTitle}</span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium tracking-wider ${
              card.status === "active"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {card.status === "active" ? (
              <ShieldCheck className="h-3 w-3" />
            ) : (
              <ShieldAlert className="h-3 w-3" />
            )}
            {card.status}
          </span>
        </div>

        <p className="text-[11px] uppercase tracking-[0.22em] text-[#7B746B]">
          Guest Access Card
        </p>
        <h3 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#181715]">
          {guestName}
        </h3>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full border border-[#DFD5C5] bg-[#F5EFE4] px-3 py-1 text-xs font-medium text-[#6B5233]">
            Invited: {dayLabel}
          </span>
          {tableAssignment && (
            <span className="rounded-full border border-[#E7E1D6] bg-white px-3 py-1 text-xs text-[#55514B]">
              {tableAssignment}
            </span>
          )}
          {partySize > 1 && (
            <span className="rounded-full border border-[#E7E1D6] bg-white px-3 py-1 text-xs text-[#55514B]">
              Party of {partySize}
            </span>
          )}
        </div>

        <div
          ref={svgWrapperRef}
          className="mx-auto my-6 inline-flex rounded-2xl border border-[#EAE2D4] bg-white p-4 shadow-2xs"
        >
          <QRCodeSVG
            value={card.qr_token}
            size={176}
            level="M"
            fgColor="#181715"
            bgColor="#FFFFFF"
          />
        </div>

        <div className="rounded-xl border border-[#EAE2D4] bg-white/80 px-4 py-2.5">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#8A837A]">
            Manual Access Code
          </p>
          <p className="mt-0.5 font-mono text-lg font-semibold tracking-[0.14em] text-[#181715]">
            {card.access_code}
          </p>
        </div>
      </div>

      <div className="no-print mt-4 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleDownloadSvg}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC0] bg-white px-4 py-2 text-xs font-medium text-[#181715] transition hover:bg-[#F3EFE8]"
        >
          <Download className="h-3.5 w-3.5" />
          Download QR
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#181715] px-4 py-2 text-xs font-medium text-[#FAF8F5] transition hover:bg-[#2C2A27]"
        >
          <Printer className="h-3.5 w-3.5" />
          Print Card
        </button>
      </div>
    </div>
  );
}
