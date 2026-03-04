import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { AlertCircle } from "lucide-react";

export function QRScanner({ onScan }: { onScan: (text: string) => void }) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const scanner = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );

    scanner.render(
      (text) => {
        if (isMounted) {
          onScan(text);
          scanner.clear().catch(console.error);
        }
      },
      (err) => {
        // Ignoriamo gli errori di scansione continui, registriamo solo se non si inizializza
        if (typeof err === "string" && err.includes("NotAllowedError")) {
          setError("Permessi fotocamera negati.");
        }
      }
    );

    return () => {
      isMounted = false;
      scanner.clear().catch(console.error);
    };
  }, [onScan]);

  return (
    <div className="w-full flex flex-col items-center">
      {error && (
        <div className="mb-4 p-4 bg-rose-50 text-rose-600 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          <p className="font-medium">{error}</p>
        </div>
      )}
      <div id="qr-reader" className="w-full max-w-sm rounded-3xl overflow-hidden border-4 border-border/50 bg-black/5" />
      <p className="mt-4 text-muted-foreground text-sm font-medium">Inquadra il QR Code del cliente</p>
    </div>
  );
}
