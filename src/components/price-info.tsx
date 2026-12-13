import { useEffect, useState, useSyncExternalStore, type MouseEvent, type ReactNode, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import dirs from "@/data/price-dir.json";
import { cleanPoints, lowHigh, priceDirection, type Point } from "@/lib/price-tools";
import { HOME_STORE, parseScope, qty, SCOPE_KEY, SCOPE_LABEL, scopeRows, summarize, type StockScope, type StoreQty } from "@/lib/stock-region";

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
// One stock scope ("905" or "All stores") for the whole site, saved in localStorage and shared live.
const scopeSubs = new Set<() => void>();
let scopeNow: StockScope | null = null;
function readScope(): StockScope {
  if (scopeNow) return scopeNow;
  try { scopeNow = parseScope(localStorage.getItem(SCOPE_KEY)); } catch { scopeNow = parseScope(null); }
  return scopeNow;
}
export function setStockScope(next: StockScope) {
  scopeNow = next;
  try { localStorage.setItem(SCOPE_KEY, next); } catch { /* private mode keeps it for this visit */ }
  scopeSubs.forEach((f) => f());
}
function subscribeScope(f: () => void) {
  scopeSubs.add(f);
  const onStorage = (e: StorageEvent) => { if (e.key === SCOPE_KEY) { scopeNow = null; f(); } };
  window.addEventListener("storage", onStorage);
  return () => { scopeSubs.delete(f); window.removeEventListener("storage", onStorage); };
}
export function useStockScope(): StockScope {
  return useSyncExternalStore(subscribeScope, readScope, () => "905" as StockScope);
}

/** Two-option switch: 905 (default) or All stores. Same choice everywhere on the site. */
export function StockScopeSwitch({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const scope = useStockScope();
  const base = tone === "dark" ? "bg-white/10 text-white" : "bg-subtle text-fg";
  return (
    <div role="radiogroup" aria-label="Stock shown for" data-testid="stock-scope" data-scope={scope} className={"inline-flex shrink-0 items-center gap-1 rounded-full p-1 text-sm font-semibold " + base + " " + className}>
      <span className="pl-2 pr-1 text-xs font-medium opacity-80">📍 Stock</span>
      {(["905", "all"] as StockScope[]).map((s) => (
        <button key={s} type="button" role="radio" aria-checked={scope === s} data-testid={"stock-scope-" + s}
          onClick={(e) => { e.stopPropagation(); setStockScope(s); }}
          className={"min-h-9 rounded-full px-3 transition-colors " + (scope === s ? "bg-accent text-accent-fg shadow-sm" : "opacity-80")}>
          {SCOPE_LABEL[s]}
        </button>
      ))}
    </div>
  );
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
          {dir === "u" ? <span className="text-[0.85em] font-bold text-orange-400" data-testid="arrow-up">↑</span> : null}
          {dir === "d" ? <span className="text-[0.85em] font-bold text-green-400" data-testid="arrow-down">↓</span> : null}
        </span>
      </span>
      {open ? <PriceModal id={id} name={name} price={price} was={was ?? null} tab={open} onTab={setOpen} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

/** Short stock line from Mississauga's point of view that opens the store list. Items the stock check has not reached yet say so. */
export function OntarioStock({ ccId, name, price, className = "" }: { ccId: string | null | undefined; name: string; price: number; className?: string }) {
  const id = plainId(ccId);
  const scope = useStockScope();
  const [rows, setRows] = useState<StoreQty[] | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!id) return;
    let live = true;
    loadStock().then((f) => { if (live) setRows(f.s[id] ? f.s[id].map(([i, q]) => ({ store: f.stores[i], qty: q })) : null); }).catch(() => { if (live) setRows(null); });
    return () => { live = false; };
  }, [id]);
  if (!id || rows === undefined) return null;
  if (rows === null) {
    return <span data-testid="ontario-stock" data-state="unchecked" className={"inline-flex items-center gap-1 rounded-full border border-dashed border-line px-2 py-0.5 text-xs text-muted " + className}><span aria-hidden="true">📍</span>Stock not checked yet</span>;
  }
  const sum = summarize(rows, scope);
  return (
    <>
      <span role="button" tabIndex={0} data-testid="ontario-stock" data-state={sum.home > 0 ? "home" : sum.any ? "near" : "none"} onClick={(e) => { stop(e); setOpen(true); }} onKeyDown={(e) => { if (e.key === "Enter") { stop(e); setOpen(true); } }}
        className={"inline-flex max-w-full cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-xs leading-snug hover:bg-subtle " + (sum.home > 0 ? "border-green-400/40 text-green-300 dark:text-green-300" : "border-line") + " " + className}>
        <span aria-hidden="true">📍</span><span className="min-w-0">{sum.line}</span>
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
  const scope = useStockScope();
  useEffect(() => { loadHistory().then(setHist).catch(() => {}); loadStock().then(setStock).catch(() => {}); }, []);
  useEffect(() => {
    const k = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const pts = hist ? cleanPoints(hist.h[id] ?? []) : [];
  const d = priceDirection(pts);
  const lh = lowHigh(pts);
  const allRows = stock?.s[id] ? stock.s[id].map(([i, q]) => ({ store: stock.stores[i], qty: q })) : null;
  const rows = allRows ? scopeRows(allRows, scope) : null;
  const hiddenStores = allRows && rows ? allRows.length - rows.length : 0;
  const tabBtn = (t: "price" | "stock", label: string) => (
    <button type="button" onClick={() => onTab(t)} className={"rounded-full px-3 py-1 text-sm " + (tab === t ? "bg-accent text-accent-fg" : "border border-line")}>{label}</button>
  );
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/65 sm:items-center" onClick={(e) => { e.stopPropagation(); onClose(); }}
      style={{ paddingTop: "max(var(--sa-t), 12px)", paddingBottom: "max(var(--sa-b), 12px)", paddingLeft: "max(var(--sa-l), 12px)", paddingRight: "max(var(--sa-r), 12px)", overscrollBehavior: "contain" }}>
      <div role="dialog" aria-modal="true" aria-label={"Price history for " + name} data-testid="price-modal" onClick={(e) => e.stopPropagation()}
        className="max-h-full w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-line bg-elevated p-4 text-fg shadow-xl">
        <div className="flex items-start gap-3">
          <h2 className="flex-1 text-lg font-semibold leading-snug">{name}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-full border border-line text-lg">×</button>
        </div>
        <div className="mt-3 flex gap-2">{tabBtn("price", "Price history")}{tabBtn("stock", "Store stock")}</div>
        {tab === "price" ? (
          <div className="mt-3" data-testid="history-view">
            <p className="text-2xl font-semibold tabular-nums">{cad(price)}
              {d.dir === "up" ? <span className="ml-2 text-base text-orange-400">↑ {cad(d.diff)} since {cad(d.prev!)}</span> : null}
              {d.dir === "down" ? <span className="ml-2 text-base text-green-400">↓ {cad(-d.diff)} since {cad(d.prev!)}</span> : null}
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
                          <td className={"py-1 text-right tabular-nums " + (ch > 0 ? "text-orange-400" : ch < 0 ? "text-green-400" : "text-muted")}>{prev == null ? "First seen" : ch > 0 ? "↑ " + cad(ch) : ch < 0 ? "↓ " + cad(-ch) : "—"}</td>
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
            <StockScopeSwitch />
            {!stock ? <p className="mt-2 text-sm text-muted">Loading…</p> : !rows ? <p className="mt-2 text-sm text-muted">Stock not checked yet for this item. The nightly stock check hasn't reached it ({stock.date} check).</p> : (
              <>
                <p className="mt-2 font-medium" data-testid="stock-line">{summarize(allRows, scope).line}</p>
                <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
                  {rows.map((r) => {
                    const n = qty(r.qty);
                    return (
                      <li key={r.store} className={"flex justify-between px-3 py-2 text-sm " + (r.store === HOME_STORE ? "bg-subtle font-semibold" : "")} data-testid="store-row">
                        <span>{r.store}{r.store === HOME_STORE ? " · home store" : ""}</span>
                        <span className={n > 0 ? "text-green-300 dark:text-green-400" : "text-muted"}>{n > 0 ? n + " in stock" : "Sold out"}</span>
                      </li>
                    );
                  })}
                </ul>
                {hiddenStores > 0 ? <p className="mt-2 text-xs text-muted">Showing 905 stores. Tap All stores to see {hiddenStores} more.</p> : null}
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
