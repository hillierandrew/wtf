import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { qrDrawing } from "@/lib/qr";

/** A "QR code" button that sits next to a copy-list button. It shows a QR code of the very same text the copy button
 *  copies: the item codes, separated by a comma and a space ("CODE1, CODE2, CODE3"). It does not change the list or leave the page. */
export function QrButton({ text, className, label = "QR code", showCodes = false }: { text: string; className?: string; label?: string; showCodes?: boolean }) {
  const [open, setOpen] = useState(false);
  // One crisp SVG path: pure black on pure white, a 4-module quiet zone, a whole number of pixels per module.
  const drawing = useMemo(() => {
    if (!open || !text) return null;
    try {
      // As large as the screen allows (up to 420px) with the title, text and Close button still in view; when a phone shrinks the page, bigger CSS pixels stay scannable.
      const wide = typeof window === "undefined" ? 360 : window.innerWidth - 40;
      const high = typeof window === "undefined" ? 480 : window.innerHeight - 300;
      return qrDrawing(text, Math.round(Math.max(220, Math.min(420, wide, Math.max(high, 260)))));
    } catch {
      return "failed" as const;
    }
  }, [open, text]);
  const failed = drawing === "failed";
  const art = drawing && drawing !== "failed" ? drawing : null;

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        data-testid="qr-button"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        className={className ?? "mt-2 h-10 w-full rounded-full border border-[#6b7178] bg-[#1f2226] text-sm font-medium text-[#ececec]"}
      >
        {label}
      </button>
      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 edge-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="QR code"
              data-testid="qr-overlay"
              onClick={(event) => {
                event.stopPropagation();
                setOpen(false);
              }}
            >
              <div className="max-h-[96dvh] w-full overflow-y-auto rounded-3xl bg-[#1f2226] p-4 text-center text-[#ececec] shadow-2xl" style={{ maxWidth: Math.max(320, (art?.px ?? 0) + 32) }} onClick={(event) => event.stopPropagation()}>
                <p className="text-lg font-semibold">QR code</p>
                {!text ? (
                  <p className="mt-3 text-sm" data-testid="qr-empty">There are no item codes on this list yet, so there is nothing to show.</p>
                ) : failed ? (
                  <p className="mt-3 text-sm">This list is too long for one QR code.</p>
                ) : art ? (
                  <div className="mx-auto mt-3 bg-white" style={{ width: art.px, height: art.px }} data-testid="qr-frame">
                    <svg
                      role="img"
                      aria-label="QR code for the item codes on this list"
                      data-testid="qr-image"
                      data-payload={art.payload}
                      data-version={art.version}
                      viewBox={`0 0 ${art.cells} ${art.cells}`}
                      width={art.px}
                      height={art.px}
                      shapeRendering="crispEdges"
                      style={{ display: "block", background: "#ffffff" }}
                    >
                      <rect width={art.cells} height={art.cells} fill="#ffffff" />
                      <path d={art.path} fill="#000000" />
                    </svg>
                  </div>
                ) : (
                  <p className="mt-3 text-sm">Making the code…</p>
                )}
                {showCodes && art ? (
                  <p className="mt-3 break-words rounded-xl bg-[#272b30] px-3 py-2 text-left font-mono text-xs text-[#ececec]" data-testid="qr-codes-text">{art.payload}</p>
                ) : null}
                <p className="mt-2 text-xs text-[#b9bdc2]">It holds the same item codes the copy button copies.</p>
                <button type="button" data-testid="qr-close" onClick={() => setOpen(false)} className="mt-4 h-11 w-full rounded-full bg-[#3a4047] text-base font-semibold text-white">
                  Close
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
