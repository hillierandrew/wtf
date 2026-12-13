import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";

/** A "QR code" button that sits next to a copy-list button. It shows a QR code of the very same text the copy button
 *  copies: the item codes, separated by commas. It does not change the list or leave the page. */
export function QrButton({ text, className, label = "QR code" }: { text: string; className?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUrl("");
    setFailed(false);
    if (!text) return;
    let stop = false;
    QRCode.toDataURL(text, { margin: 2, width: 320, errorCorrectionLevel: "M" })
      .then((next) => {
        if (!stop) setUrl(next);
      })
      .catch(() => {
        if (!stop) setFailed(true);
      });
    return () => {
      stop = true;
    };
  }, [open, text]);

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
        className={className ?? "mt-2 h-10 w-full rounded-full border border-[#8a8a8a] bg-white text-sm font-medium text-[#111]"}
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
              <div className="w-full max-w-xs rounded-3xl bg-white p-5 text-center text-[#111] shadow-2xl" onClick={(event) => event.stopPropagation()}>
                <p className="text-lg font-semibold">QR code</p>
                {!text ? (
                  <p className="mt-3 text-sm" data-testid="qr-empty">There are no item codes on this list yet, so there is nothing to show.</p>
                ) : failed ? (
                  <p className="mt-3 text-sm">This list is too long for one QR code.</p>
                ) : url ? (
                  <img src={url} alt="QR code for the item codes on this list" className="mx-auto mt-3 size-64 rounded-xl bg-white" data-testid="qr-image" />
                ) : (
                  <p className="mt-3 text-sm">Making the code…</p>
                )}
                <p className="mt-2 text-xs text-[#444]">It holds the same item codes the copy button copies.</p>
                <button type="button" data-testid="qr-close" onClick={() => setOpen(false)} className="mt-4 h-11 w-full rounded-full bg-[#111] text-base font-semibold text-white">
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
