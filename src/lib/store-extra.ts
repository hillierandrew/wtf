import data from "@/data/store.json";
import { fillUnits, take, type Row, type StockItem } from "@/lib/stock";

// The whole-store catalog: every product the store lists that has no shelf of its own on this site
// (air fryers, light bulbs, cables, TVs, phones and so on), with its item code, price, department and stock.
// Loaded on demand by the search (Prices), so the PC builder and the store pages stay as they were.
type Packed = { date: string; depts: string[]; subs: string[]; rows: [string, string | null, string, number | null, number | null, number, number, number][] };
const pack = data as unknown as Packed;

function slug(text: string) {
  return text.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function stockText(a: number) {
  if (a === 8) return "Stock not shown by the store";
  const online = (a & 4) !== 0;
  const retail = (a & 2) !== 0;
  const orderable = (a & 1) !== 0;
  if (online && retail) return "In stock online and in stores";
  if (online) return "In stock online";
  if (retail) return "In stores only";
  if (orderable) return "Not in stock, can be ordered";
  return "Out of stock";
}

export const EXTRA_CATS: { id: string; title: string; count: number }[] = [];
export const EXTRA: StockItem[] = [];

const counts = new Map<number, number>();
const byDept = new Map<number, { rows: Row[]; stock: Map<string, string> }>();
for (const [ccId, code, name, price, was, d, s, a] of pack.rows) {
  const bucket = byDept.get(d) ?? { rows: [] as Row[], stock: new Map<string, string>() };
  bucket.rows.push({ id: `s${ccId}`, name, price: price ?? 0, was, brand: name.split(" ")[0], kind: pack.subs[s] ?? pack.depts[d], ccId, itemCode: code ?? undefined, updated: pack.date });
  bucket.stock.set(`s${ccId}`, stockText(a));
  byDept.set(d, bucket);
  counts.set(d, (counts.get(d) ?? 0) + 1);
}
const order = [...byDept.keys()].sort((a, b) => pack.depts[a].localeCompare(pack.depts[b]));
for (const d of order) {
  const id = `x-${slug(pack.depts[d])}`;
  const title = pack.depts[d];
  const bucket = byDept.get(d)!;
  const items = take(bucket.rows, id);
  for (const item of items) {
    item.title = title;
    item.availability = bucket.stock.get(item.id.slice(item.id.indexOf(":") + 1));
  }
  fillUnits(items);
  for (const item of items) item.blob = `${item.blob} ${(item.availability ?? "").toLowerCase()}`;
  EXTRA.push(...items);
  EXTRA_CATS.push({ id, title, count: counts.get(d) ?? 0 });
}
