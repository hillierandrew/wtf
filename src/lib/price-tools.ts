// Pure helpers for price history and Ontario store stock (no imports, so node --test can load them).

export type Point = [string, number]; // [YYYY-MM-DD in Toronto time, price]
export type Dir = "up" | "down" | "flat";

/** Direction of the current price against the previous distinct recorded price. */
export function priceDirection(points: Point[]): { dir: Dir; prev: number | null; diff: number } {
  if (points.length < 2) return { dir: "flat", prev: null, diff: 0 };
  const cur = points[points.length - 1][1];
  const prev = points[points.length - 2][1];
  const diff = Math.round((cur - prev) * 100) / 100;
  return { dir: diff > 0 ? "up" : diff < 0 ? "down" : "flat", prev, diff };
}

/** Drop consecutive repeats, keep one point per date (the latest), sorted by date. */
export function cleanPoints(points: Point[]): Point[] {
  const byDate = new Map<string, number>();
  for (const [d, p] of points) if (Number.isFinite(p) && p > 0) byDate.set(d, p);
  const out: Point[] = [];
  for (const d of [...byDate.keys()].sort()) {
    const p = byDate.get(d)!;
    if (!out.length || out[out.length - 1][1] !== p) out.push([d, p]);
  }
  return out;
}

export function lowHigh(points: Point[]): { low: number; high: number } | null {
  if (!points.length) return null;
  const prices = points.map((p) => p[1]);
  return { low: Math.min(...prices), high: Math.max(...prices) };
}

/** Quantity text as the store shows it ("0", "3", "10+") to a number of units (10+ counts as 10). */
export function qtyOf(q: string | number): number {
  if (typeof q === "number") return q;
  const n = parseInt(q, 10);
  return Number.isFinite(n) ? n : 0;
}

export type StoreQty = { store: string; qty: string };

/** In-stock stores first (most units first), then sold-out stores, each alphabetical on ties. */
export function sortStores(rows: StoreQty[]): StoreQty[] {
  return [...rows].sort((a, b) => qtyOf(b.qty) - qtyOf(a.qty) || a.store.localeCompare(b.store));
}

/** One-line summary for a card, optionally from the shopper's chosen store's point of view. */
export function stockLine(rows: StoreQty[], mine?: string | null): string {
  const inStock = rows.filter((r) => qtyOf(r.qty) > 0);
  const n = inStock.length;
  const plural = (k: number) => k + " Ontario store" + (k === 1 ? "" : "s");
  if (mine) {
    const at = rows.find((r) => r.store === mine);
    if (at) {
      const others = inStock.filter((r) => r.store !== mine).length;
      if (qtyOf(at.qty) > 0) return "In stock at " + mine + " (" + at.qty + ")" + (others ? " · " + others + " other Ontario store" + (others === 1 ? "" : "s") : "");
      return "Sold out at " + mine + (others ? " · in stock at " + plural(others) : " · out of stock across Ontario");
    }
  }
  return n ? "In stock at " + plural(n) : "Out of stock across Ontario";
}
