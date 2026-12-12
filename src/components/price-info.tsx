import { useEffect, useState, type MouseEvent, type ReactNode, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import dirs from "@/data/price-dir.json";
import { cleanPoints, lowHigh, priceDirection, sortStores, stockLine, type Point, type StoreQty } from "@/lib/price-tools";

// Clickable price with a circled-i badge and an up/down arrow; opens price history and Ontario store stock.
// History and stock load on demand in their own files so first load stays fast.

type HistoryFile = { date: string; h: Record<string, Point[]> };
type StockFile = { date: string; stores: string[]; s: Record<string, [number, string][]> };
const DIRS = dirs as unknown as Record<string, ["u" | "d", number]>;
let histP: Promise<HistoryFile> | null = null;
let stockP: Promise<StockFile> | null = null;
export function loadHistory() {
  return (histP ??= import("@/data/price-history.json").then((m) => m.default as unknown as HistoryFile));
}
export function loadStock() {
  return (stockP ??= import("@/data/ontario-stock.json").then((m) => m.default as unknown as StockFile));
}
const MY_STORE = "wtf-my-ontario-store";
function myStore(): string | null {
  try { return localStorage.getItem(MY_STORE); } catch { return null; }
}
function cad(n: number) {
  return n.toLocaleString("en-CA", { style: "currency", currency: "CAD" });
}
function plainId(id: string | null | undefined) {
  return id ? String(id).replace(/^s/, "") : "";
}
function stop(e: MouseEvent | KeyboardEvent) {
  e.stopPropagation();
  e.preventDefault();
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" className="inline-block shrink-0">
      <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="8" cy="4.6" r="1" fill="currentColor" />
      <path d="M8 7v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Wraps a price. With an item code id it becomes a button with the info badge and arrow. */
export function PriceInfo({ ccId, name, price, was, children, className = "" }: { ccId: string | null | undefined; name: string; price: number; was?: number | null; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState<null | "price" | "stock">(null);
  const id = plainId(ccId);
  if (!id) return <span className={className}>{children}</span>;
  const d = DIRS[id];
  const dir = d?.[0];
  const label = "Price history" + (dir === "u" ? ", price went up" : dir === "d" ? ", price went down" : "");
  return (
    <>
      <span
        role="button"
        tabIndex={0}
        aria-label={label}
        title={label}
        data-testid="price-info"
        data-dir={dir === "u" ? "up" : dir === "d" ? "down" : "flat"}
        onClick={(e) => { stop(e); setOpen("price"); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { stop(e); setOpen("price"); } }}
        className={"inline-flex cursor-pointer items-center gap-1 rounded-md underline decoration-dotted underline-offset-4 hover:bg-subtle " + className}
      >
        {children}
        <span className="inline-flex items-center gap-0.5 text-muted no-underline">
          <InfoIcon />
          {dir === "u" ? <span className="text-[0.85em] font-bold text-orange-600" data-testid="arrow-up">↑</span> : null}
          {dir === "d" ? <span className="text-[0.85em] font-bold text-green-600" data-testid="arrow-down">↓</span> : null}
        </span>
      </span>
      {open ? <PriceModal id={id} name={name} price={price} was={was ?? null} tab={open} onTab={setOpen} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

/** Short Ontario stock line that opens the store list. Renders nothing when tonight's check has no store list for the item. */
export function OntarioStock({ ccId, name, price, className = "" }: { ccId: string | null | undefined; name: string; price: number; className?: string }) {
  const id = plainId(ccId);
  const [rows, setRows] = useState<StoreQty[] | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!id) return;
    let live = true;
    loadStock().then((f) => { if (live && f.s[id]) setRows(f.s[id].map(([i, q]) => ({ store: f.stores[i], qty: q }))); }).catch(() => {});
    return () => { live = false; };
  }, [id]);
  if (!id || !rows) return null;
  return (
    <>
      <span role="button" tabIndex={0} data-testid="ontario-stock" onClick={(e) => { stop(e); setOpen(true); }} onKeyDown={(e) => { if (e.key === "Enter") { stop(e); setOpen(true); } }}
        className={"inline-flex cursor-pointer items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs hover:bg-subtle " + className}>
        <span aria-hidden="true">📍</span>{stockLine(rows, myStore())}
      </span>
      {open ? <PriceModal id={id} name={name} price={price} was={null} tab="stock" onTab={() => {}} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function Chart({ pts }: { pts: Point[] }) {
  const W = 320, H = 120, P = 10;
  const lh = lowHigh(pts)!;
  const span = lh.high - lh.low || 1;
  const t0 = Date.parse(pts[0][0]), t1 = Date.parse(pts[pts.length - 1][0]);
  const x = (d: string) => P + ((Date.parse(d) - t0) / (t1 - t0 || 1)) * (W - 2 * P);
  const y = (p: number) => H - P - ((p - lh.low) / span) * (H - 2 * P);
  // Step line: a price holds until the next recorded change.
  let path = "";
  pts.forEach(([d, p], i) => { path += i ? " H" + x(d).toFixed(1) + " V" + y(p).toFixed(1) : "M" + x(d).toFixed(1) + " " + y(p).toFixed(1); });
  return (
    <svg viewBox={"0 0 " + W + " " + H} className="w-full" role="img" aria-label="Price history chart" data-testid="price-chart">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" className="text-accent" />
      {pts.map(([d, p]) => <circle key={d} cx={x(d)} cy={y(p)} r="3.5" className="fill-current text-accent" />)}
    </svg>
  );
}

function PriceModal({ id, name, price, was, tab, onTab, onClose }: { id: string; name: string; price: number; was: number | null; tab: "price" | "stock"; onTab: (t: "price" | "stock") => void; onClose: () => void }) {
  const [hist, setHist] = useState<HistoryFile | null>(null);
  const [stock, setStock] = useState<StockFile | null>(null);
  const [mine, setMine] = useState<string | null>(myStore());
  useEffect(() => { loadHistory().then(setHist).catch(() => {}); loadStock().then(setStock).catch(() => {}); }, []);
  useEffect(() => {
    const k = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const pts = hist ? cleanPoints(hist.h[id] ?? []) : [];
  const d = priceDirection(pts);
  const lh = lowHigh(pts);
  const rows = stock?.s[id] ? sortStores(stock.s[id].map(([i, q]) => ({ store: stock.stores[i], qty: q }))) : null;
  const pickStore = (s: string) => { setMine(s || null); try { if (s) localStorage.setItem(MY_STORE, s); else localStorage.removeItem(MY_STORE); } catch { /* private mode */ } };
  const tabBtn = (t: "price" | "stock", label: string) => (
    <button type="button" onClick={() => onTab(t)} className={"rounded-full px-3 py-1 text-sm " + (tab === t ? "bg-accent text-accent-fg" : "border border-line")}>{label}</button>
  );
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/50 sm:items-center" onClick={(e) => { e.stopPropagation(); onClose(); }}
      style={{ paddingTop: "max(env(safe-area-inset-top), 12px)", paddingBottom: "max(env(safe-area-inset-bottom), 12px)", paddingLeft: "max(env(safe-area-inset-left), 12px)", paddingRight: "max(env(safe-area-inset-right), 12px)" }}>
      <div role="dialog" aria-modal="true" aria-label={"Price history for " + name} data-testid="price-modal" onClick={(e) => e.stopPropagation()}
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-elevated p-4 text-fg shadow-xl">
        <div className="flex items-start gap-3">
          <h2 className="flex-1 text-lg font-semibold leading-snug">{name}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-full border border-line text-lg">×</button>
        </div>
        <div className="mt-3 flex gap-2">{tabBtn("price", "Price history")}{tabBtn("stock", "Ontario stores")}</div>
        {tab === "price" ? (
          <div className="mt-3" data-testid="history-view">
            <p className="text-2xl font-semibold tabular-nums">{cad(price)}
              {d.dir === "up" ? <span className="ml-2 text-base text-orange-600">↑ {cad(d.diff)} since {cad(d.prev!)}</span> : null}
              {d.dir === "down" ? <span className="ml-2 text-base text-green-600">↓ {cad(-d.diff)} since {cad(d.prev!)}</span> : null}
            </p>
            {was != null && was > price ? <p className="text-sm text-muted">Regular price listed by the store: <s>{cad(was)}</s> (not a recorded price)</p> : null}
            {!hist ? <p className="mt-2 text-sm text-muted">Loading…</p> : pts.length === 0 ? <p className="mt-2 text-sm text-muted">No recorded prices yet.</p> : (
              <>
                {lh ? <p className="mt-1 text-sm">Lowest recorded {cad(lh.low)} · Highest recorded {cad(lh.high)}</p> : null}
                {pts.length >= 2 ? <div className="mt-2"><Chart pts={pts} /></div> : <p className="mt-2 text-sm text-muted">One recorded price so far. Changes show here after the next price check.</p>}
                <table className="mt-2 w-full text-sm">
                  <thead className="text-muted"><tr><th className="py-1 text-left font-medium">Date</th><th className="py-1 text-right font-medium">Price</th><th className="py-1 text-right font-medium">Change</th></tr></thead>
                  <tbody>
                    {[...pts].reverse().map(([dt, p], i, arr) => {
                      const prev = arr[i + 1]?.[1];
                      const ch = prev == null ? 0 : Math.round((p - prev) * 100) / 100;
                      return (
                        <tr key={dt} className="border-t border-line" data-testid="history-row">
                          <td className="py-1">{dt}</td>
                          <td className="py-1 text-right tabular-nums">{cad(p)}</td>
                          <td className={"py-1 text-right tabular-nums " + (ch > 0 ? "text-orange-600" : ch < 0 ? "text-green-600" : "text-muted")}>{prev == null ? "First seen" : ch > 0 ? "↑ " + cad(ch) : ch < 0 ? "↓ " + cad(-ch) : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="mt-2 text-xs text-muted">Recorded from this site's price checks (Toronto dates).</p>
              </>
            )}
          </div>
        ) : (
          <div className="mt-3" data-testid="stock-view">
            {!stock ? <p className="text-sm text-muted">Loading…</p> : !rows ? <p className="text-sm text-muted">No Ontario store stock was recorded for this item in the {stock.date} check.</p> : (
              <>
                <label className="block text-sm">My store{" "}
                  <select value={mine ?? ""} onChange={(e) => pickStore(e.target.value)} className="ml-1 rounded-lg border border-line bg-elevated px-2 py-1" data-testid="store-pick">
                    <option value="">Any Ontario store</option>
                    {[...stock.stores].sort().map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <p className="mt-2 font-medium" data-testid="stock-line">{stockLine(rows, mine)}</p>
                <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
                  {rows.map((r) => {
                    const n = parseInt(r.qty, 10) || 0;
                    return (
                      <li key={r.store} className={"flex justify-between px-3 py-1.5 text-sm " + (r.store === mine ? "bg-subtle font-semibold" : "")} data-testid="store-row">
                        <span>{r.store}</span>
                        <span className={n > 0 ? "text-green-700" : "text-muted"}>{n > 0 ? r.qty + " in stock" : "Sold out"}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 text-xs text-muted">Store counts checked {stock.date} (Toronto time).</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
