import { useEffect, useId, useRef, useState } from "react";
import { Camera, CameraOff, RefreshCw } from "lucide-react";

interface QrScannerProps {
  onScan: (decodedText: string) => void;
  disabled?: boolean;
}

export function QrScanner({ onScan, disabled = false }: QrScannerProps) {
  const containerId = useId().replace(/:/g, "");
  const elementId = `qr-reader-${containerId}`;
  const scannerRef = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ text: string; at: number }>({ text: "", at: 0 });

  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const stopScanner = async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors when unmounting
    } finally {
      scannerRef.current = null;
      setIsScanning(false);
    }
  };

  const startScanner = async () => {
    if (disabled || starting || isScanning) return;
    setError(null);
    setStarting(true);

    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const html5QrCode = new Html5Qrcode(elementId);
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1,
        },
        (decodedText) => {
          const now = Date.now();
          if (
            lastScannedRef.current.text === decodedText &&
            now - lastScannedRef.current.at < 2500
          ) {
            return;
          }
          lastScannedRef.current = { text: decodedText, at: now };
          onScan(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
      setIsScanning(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to access camera. Please check browser permissions.";
      setError(msg);
      await stopScanner();
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, []);

  return (
    <div className="rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#181715]">Camera QR Scanner</p>
          <p className="text-xs text-[#6E6A63]">
            Point the device camera at the guest&apos;s access card QR code
          </p>
        </div>
        {!isScanning ? (
          <button
            type="button"
            onClick={startScanner}
            disabled={disabled || starting}
            className="inline-flex items-center gap-2 rounded-full bg-[#181715] px-4 py-2 text-xs font-medium text-[#FAF8F5] transition hover:bg-[#2C2A27] disabled:opacity-50"
          >
            {starting ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Camera className="h-3.5 w-3.5" />
            )}
            {starting ? "Starting..." : "Start Camera"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void stopScanner()}
            className="inline-flex items-center gap-2 rounded-full border border-[#D8CFC0] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#181715] transition hover:bg-[#EFEAE0]"
          >
            <CameraOff className="h-3.5 w-3.5" />
            Stop Camera
          </button>
        )}
      </div>

      <div className="relative overflow-hidden rounded-xl border border-dashed border-[#D8CFC0] bg-[#FAF8F5]">
        <div id={elementId} className="min-h-[260px] w-full" />
        {!isScanning && !starting && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#EFEAE0] text-[#8C6D46]">
              <Camera className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-[#181715]">Camera is paused</p>
            <p className="mt-1 max-w-xs text-xs text-[#6E6A63]">
              Tap &ldquo;Start Camera&rdquo; to scan a guest&apos;s QR access card.
            </p>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
