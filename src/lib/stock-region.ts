/**
 * Store stock by region. Mississauga is the home store and always comes first. The shopper picks one of two
 * scopes, shared across the whole site: "905" (the 905-area stores around Mississauga) or "all" (every Ontario
 * store in the data). Store names are city / branch names only.
 */
export type StockScope = "905" | "all";
export type StoreQty = { store: string; qty: string };

export const HOME_STORE = "Mississauga";

/** 905-area branches in the stock data, Mississauga first, then roughly by distance. */
export const STORES_905 = [
  "Mississauga",
  "Brampton",
  "Oakville",
  "Burlington",
  "Vaughan",
  "Hamilton",
  "Richmond Hill",
  "Markham",
  "Newmarket",
  "Ajax",
  "Whitby",
  "Oshawa",
  "St Catharines",
] as const;

export const DEFAULT_SCOPE: StockScope = "905";
export const SCOPE_KEY = "wtf-stock-scope";
export const SCOPE_LABEL: Record<StockScope, string> = { "905": "905", all: "All stores" };

const IN_905 = new Set<string>(STORES_905);

export function qty(q: string | number | null | undefined): number {
  const n = parseInt(String(q ?? "0"), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function parseScope(v: string | null | undefined): StockScope {
  return v === "all" ? "all" : DEFAULT_SCOPE;
}

export function inScope(store: string, scope: StockScope): boolean {
  return scope === "all" || IN_905.has(store);
}

/** Mississauga first, then the rest of the scope with the most units first, then (All stores) nothing else is hidden. */
export function scopeRows(rows: StoreQty[], scope: StockScope): StoreQty[] {
  const order = (s: string) => (s === HOME_STORE ? 0 : 1);
  return rows
    .filter((r) => inScope(r.store, scope))
    .sort((a, b) => order(a.store) - order(b.store) || qty(b.qty) - qty(a.qty) || a.store.localeCompare(b.store));
}

export type StockSummary = { home: number; others: number; units: number; any: boolean; line: string };

/** Short line for a card, from Mississauga's point of view. rows null means the item was never checked. */
export function summarize(rows: StoreQty[] | null | undefined, scope: StockScope): StockSummary {
  if (!rows) return { home: 0, others: 0, units: 0, any: false, line: "Stock not checked yet" };
  const scoped = scopeRows(rows, scope);
  const home = qty(rows.find((r) => r.store === HOME_STORE)?.qty);
  const otherRows = scoped.filter((r) => r.store !== HOME_STORE && qty(r.qty) > 0);
  const others = otherRows.length;
  const units = scoped.reduce((n, r) => n + qty(r.qty), 0);
  const where = scope === "905" ? "905 store" : "store";
  const plural = (k: number) => k + " other " + where + (k === 1 ? "" : "s");
  let line: string;
  if (home > 0) line = "In stock at " + HOME_STORE + " (" + home + ")" + (others ? " · " + plural(others) + " too" : "");
  else if (others) line = "Not at " + HOME_STORE + " · " + plural(others) + (others === 1 ? " has it" : " have it");
  else line = scope === "905" ? "Not at " + HOME_STORE + " · none in 905" : "Sold out at every store";
  return { home, others, units, any: home > 0 || others > 0, line };
}

/** Sort key for "in stock" ordering: Mississauga stock beats other stores, which beat none, which beat unchecked. */
export function stockRank(rows: StoreQty[] | null | undefined, scope: StockScope): number {
  if (!rows) return 0;
  const s = summarize(rows, scope);
  return s.home > 0 ? 3 : s.others > 0 ? 2 : 1;
}
