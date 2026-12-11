import cases from "@/data/cases.json";
import cpus from "@/data/cpus.json";
import desktops from "@/data/desktops.json";
import drives from "@/data/hard-drives.json";
import gpus from "@/data/gpus.json";
import keys from "@/data/keyboards-mice.json";
import memory from "@/data/memory.json";
import monitors from "@/data/monitors.json";
import mounts from "@/data/mounts.json";
import ssds from "@/data/ssds.json";
import boards from "@/data/motherboards.json";
import cooling from "@/data/cooling.json";
import psus from "@/data/psus.json";
import accessories from "@/data/case-accessories.json";
import controllers from "@/data/controllers.json";
import sound from "@/data/sound.json";
import desk from "@/data/desk.json";
import sim from "@/data/sim.json";
import parts from "@/data/parts.json";
import laptops from "@/data/laptops.json";

// Store product ids and item codes, looked up by product name or by product id. The older parts list has no ccId,
// so shelves built from it find their codes here. Codes come from the price data (itemCode field).
type Row = { id?: string; name: string; price?: number | null; ccId?: string | null; itemCode?: string | null };
type Codes = { ccIds: string[]; itemCodes: string[] };

/** A product a list wants the item code of: its id (when the list knows it), name, price and own code (when it has one). */
export type CodeRef = { id?: string | null; name: string; price?: number | null; itemCode?: string | null };

const BY_NAME = new Map<string, Codes>();
const BY_NORM = new Map<string, Codes>();
/** Row id -> the row's own item code (null when the row has none). */
const BY_ID = new Map<string, string | null>();
/** Older parts-list id -> the parts-list row. */
const PART_BY_ID = new Map<string, Row>();

function key(name: string): string {
  return name.replace(/\s+/g, " ").trim().toLowerCase();
}

/** Name with case, spacing, punctuation and the Hello Kitty / iCAN / ARMOURY / iHK / iSmart renaming removed. */
export function normName(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\b(ican|armoury|ismart|ihk)\b/g, "hello kitty")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function add(map: Map<string, Codes>, k: string, row: Row) {
  const have = map.get(k) ?? { ccIds: [], itemCodes: [] };
  if (row.ccId && !have.ccIds.includes(String(row.ccId))) have.ccIds.push(String(row.ccId));
  if (row.itemCode && !have.itemCodes.includes(String(row.itemCode))) have.itemCodes.push(String(row.itemCode));
  map.set(k, have);
}

const SHELVES = [cpus, gpus, memory, ssds, drives, monitors, mounts, cases, desktops, keys, boards, cooling, psus, accessories, controllers, sound, laptops] as Row[][];
for (const list of [...SHELVES, desk as Row[], sim as Row[]]) {
  for (const row of list) {
    if (row.id && !BY_ID.has(row.id)) BY_ID.set(row.id, row.itemCode ? String(row.itemCode) : null);
  }
}
for (const list of SHELVES) {
  for (const row of list) {
    if (!row.ccId && !row.itemCode) continue;
    add(BY_NAME, key(row.name), row);
    add(BY_NORM, normName(row.name), row);
  }
}
for (const row of parts as Row[]) if (row.id) PART_BY_ID.set(row.id, row);
// Older parts-list rows that carry their own item code (found on the product page, same model and part number).
for (const row of parts as Row[]) {
  if (!row.id || !row.itemCode) continue;
  if (!BY_ID.has(row.id)) BY_ID.set(row.id, String(row.itemCode));
  add(BY_NAME, key(row.name), row);
  add(BY_NORM, normName(row.name), row);
}

/** Codes recorded for these exact products in earlier item-code files, where the product page's part number
 *  names the edition that the older parts list puts in the product name. */
const RECORDED_BY_PART_ID: Record<string, string> = {
  // "Hello Kitty AMD Ryzen 7 9700F GeForce RTX 5070 32GB RAM 2TB SSD Purin": product 292840, part number Purin-DB33-A87N57
  "703a1252bf": "RTARU00415",
  // "... Kuromi": product 292839, part number Kuromi-DB33-A87N57
  "19f704fec0": "RTARU00414",
};

export function codesFor(name: string): Codes | null {
  return BY_NAME.get(key(name)) ?? BY_NAME.get(key(name.replace(/\(open box\)/i, ""))) ?? null;
}

function codesForNorm(name: string): Codes | null {
  return BY_NORM.get(normName(name)) ?? null;
}

/** Lowercase text to add to a search string: every ccId and item code for this product name. */
export function codeBlob(name: string): string {
  const found = codesFor(name);
  return found ? [...found.ccIds, ...found.itemCodes].join(" ").toLowerCase() : "";
}

function only(found: Codes | null): string | null {
  return found && found.itemCodes.length === 1 ? found.itemCodes[0] : null;
}

/** The item code to show, or null when none is known (or the name is shared by products with different codes). */
export function itemCodeFor(name: string): string | null {
  const exact = codesFor(name);
  if (exact) return only(exact);
  return only(codesForNorm(name));
}

function samePrice(a: number | null | undefined, b: number | null | undefined) {
  return typeof a === "number" && typeof b === "number" && Math.round(a * 100) === Math.round(b * 100);
}

/** Item code of the product with this id, or undefined when the id is not one we can tie to a code. */
function codeForId(id: string, price?: number | null): string | null | undefined {
  const raw = id.includes(":") ? id.slice(id.indexOf(":") + 1) : id;
  if (RECORDED_BY_PART_ID[raw]) return RECORDED_BY_PART_ID[raw];
  if (BY_ID.has(raw)) {
    const own = BY_ID.get(raw);
    if (own) return own;
    // A shelf row without its own code (desk picker, sim gear): fall through to its name.
    return undefined;
  }
  const part = PART_BY_ID.get(raw);
  if (!part) return undefined;
  // Older parts-list row: same id on a shelf first.
  if (BY_ID.get(raw)) return BY_ID.get(raw);
  const exact = codesFor(part.name);
  if (exact && exact.itemCodes.length === 1) return exact.itemCodes[0];
  if (exact && exact.itemCodes.length > 1) return byPrice(part, price, false);
  const norm = codesForNorm(part.name);
  if (norm && norm.itemCodes.length === 1) return norm.itemCodes[0];
  if (norm && norm.itemCodes.length > 1) return byPrice(part, price, true);
  return undefined;
}

/** Same-name products with different codes: pick the one whose shelf price equals this row's price, if exactly one does. */
function byPrice(part: Row, price: number | null | undefined, normalized: boolean): string | undefined {
  const want = typeof part.price === "number" ? part.price : price;
  const hits = new Set<string>();
  let seen = 0;
  for (const list of SHELVES) {
    for (const row of list) {
      const same = normalized ? normName(row.name) === normName(part.name) : key(row.name) === key(part.name);
      if (!same) continue;
      seen++;
      if (row.itemCode && samePrice(row.price, want)) hits.add(String(row.itemCode));
    }
  }
  return hits.size === 1 && seen > 0 ? [...hits][0] : undefined;
}

/** The item code for one product reference. Uses the product's own code or id first, then its name. */
export function itemCodeOf(ref: CodeRef | string): string | null {
  if (typeof ref === "string") return itemCodeFor(ref);
  if (ref.itemCode) return ref.itemCode;
  if (ref.id) {
    const byId = codeForId(ref.id, ref.price);
    if (byId) return byId;
  }
  return itemCodeFor(ref.name);
}

/** Item codes for copying, comma separated, one per entry in the order given (repeat an entry to repeat its code).
 *  Entries with no known item code, or a name shared by products with different codes, are left out.
 *  Never falls back to a name or product id. Copying does not display anything. */
export function itemCodesText(refs: Iterable<CodeRef | string>): string {
  const codes: string[] = [];
  for (const ref of refs) {
    const code = itemCodeOf(ref)?.trim();
    if (code) codes.push(code);
  }
  return codes.join(", ");
}

/** Copy text to the clipboard, with a hidden-textarea fallback when the clipboard API is refused. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall through */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
