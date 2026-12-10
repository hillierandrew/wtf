import cooling from "@/data/cooling.json";
import keys from "@/data/keyboards-mice.json";
import psus from "@/data/psus.json";
import boardRows from "@/data/motherboards.json";
import { PARTS, byId as partById, gpuTier, machineScore, psuForGpu, type Part } from "@/lib/catalog";
import { STOCK, type StockItem } from "@/lib/stock";
import {
  boardFormFromText,
  comboIncludes,
  coolerSocketsFromText,
  ddrFromText,
  formsFromText,
  normForm,
  normSocket,
  slotOf,
  socketFromText,
  type Attr,
  type BItem,
} from "@/lib/pc-build";

// The builder's shelf: the same products and prices as the store 2222 price list (STOCK), with the
// few facts the compatibility checks use. Facts come from the product name first, then from fields
// already in the site's parts list (src/data/parts.json). Nothing is added from outside.

type Flagged = { id: string; fromPrice?: boolean; andUp?: boolean };
const FROM = new Set<string>();
for (const row of [...(cooling as Flagged[]), ...(psus as Flagged[]), ...(keys as Flagged[])]) {
  if (row.fromPrice || row.andUp) FROM.add(row.id);
}

function nameKey(name: string): string {
  return name.replace(/\(open box\)/i, "").replace(/\s+/g, " ").trim().toLowerCase();
}

/** CPU sockets in the parts list, by product name. Only names with one socket on record are kept. */
const CPU_SOCKET = new Map<string, string | null>();
for (const part of PARTS) {
  if (part.cat !== "cpu") continue;
  const socket = normSocket(part.socket);
  if (!socket) continue;
  const k = nameKey(part.name);
  const have = CPU_SOCKET.get(k);
  if (have === undefined) CPU_SOCKET.set(k, socket);
  else if (have !== socket) CPU_SOCKET.set(k, null);
}

/** Board facts kept in the board list (socket, memory type, size), for boards that are not in the older parts list. */
type BoardFacts = { id: string; socket: string | null; ram: string | null; form: string | null };
const BOARD_BY_ID = new Map<string, BoardFacts>((boardRows as BoardFacts[]).map((row) => [row.id, row]));

function rawId(item: StockItem): string {
  return item.id.slice(item.id.indexOf(":") + 1);
}

function attr(value: string | null, source: Attr["source"]): Attr | null {
  return value ? { value, source } : null;
}

/** The site's own power supply table, for graphics cards it recognises by name. */
function psuNeed(slot: string, name: string, combo: boolean): { psuMin: number | null; psuComfortable: number | null } {
  if (slot !== "gpu" || combo) return { psuMin: null, psuComfortable: null };
  const card: Part = { id: "", name, price: 0, was: null, cat: "gpu", brand: "", socket: null, ram: null, watt: null, form: null };
  if (!gpuTier(card)) return { psuMin: null, psuComfortable: null };
  const need = psuForGpu(card);
  return { psuMin: need.min, psuComfortable: need.comfortable };
}

/**
 * The site's own desktop score (catalog.ts machineScore, the same one the shelf's prebuilt desktops get), fed the
 * build written out the way a desktop listing is: CPU, card, memory GB, SSD size, and Mini-ITX when the case is.
 */
export function siteBuildScore(parts: BItem[]): number {
  const of = (slot: string) => parts.find((p) => p.slot === slot);
  const cpu = of("cpu");
  const gpu = of("gpu");
  const mem = of("memory");
  const ssd = of("storage");
  const box = of("case");
  const text = [
    cpu ? cpuModel(cpu.name) : "",
    gpu ? gpuModel(gpu.name, null).replace(/ \d+GB$/, "") : "",
    mem?.gb ? mem.gb + "GB RAM" : "",
    ssd?.gb ? (ssd.gb >= 1000 ? ssd.gb / 1000 + "TB" : ssd.gb + "GB") + " SSD" : "",
    box && box.caseForms.length === 1 && box.caseForms[0] === "itx" ? "Mini-ITX" : "",
  ].filter(Boolean).join(" ");
  return machineScore(text);
}

function toItem(item: StockItem): BItem | null {
  const slot = slotOf(item.cat, item.kind, item.name);
  if (!slot) return null;
  const name = item.name;
  let socket: Attr | null = null;
  let ram: Attr | null = null;
  let boardForm: Attr | null = null;
  const includes = comboIncludes(name, slot);
  const combo = includes.length > 0;

  if (slot === "cpu" && !combo) {
    socket = attr(socketFromText(name), "name") ?? attr(CPU_SOCKET.get(nameKey(name)) ?? null, "parts list");
  }
  if (slot === "motherboard") {
    const part = partById.get(rawId(item)) ?? BOARD_BY_ID.get(rawId(item));
    // Name first. Where a board's name and its parts-list field both give a value they agree (checked in pc-build.test.ts).
    socket = attr(socketFromText(name), "name") ?? attr(normSocket(part?.socket), "parts list");
    ram = attr(ddrFromText(name, true), "name") ?? attr(part?.ram === "DDR4" || part?.ram === "DDR5" ? part.ram : null, "parts list");
    boardForm = attr(boardFormFromText(name), "name") ?? attr(normForm(part?.form), "parts list");
  }
  if (slot === "memory") ram = attr(ddrFromText(name), "name");

  return {
    id: item.id,
    name,
    brand: item.brand,
    cat: item.cat,
    kind: item.kind,
    slot,
    price: item.price,
    missingPrice: item.missingPrice,
    fromPrice: FROM.has(rawId(item)),
    open: item.open,
    itemCode: item.itemCode,
    ccId: item.ccId,
    socket,
    ram,
    boardForm,
    caseForms: slot === "case" ? formsFromText(name) : [],
    sodimm: slot === "memory" && (/SO-?DIMM/i.test(name) || item.kind.toLowerCase() === "laptop"),
    includes,
    coolerIncluded: slot === "cpu" && /\bwith\s+cooler\b|\bWraith\b/i.test(name),
    coolerSockets: slot === "cooler" ? coolerSocketsFromText(name) : [],
    watts: slot === "psu" ? item.watts : null,
    power: item.power,
    gb: item.gb,
    ...psuNeed(slot, name, includes.length > 0),
  };
}

export type ShelfItem = BItem & { blob: string; gb: number | null; res: string | null; hz: number | null; vram: number | null; gen: string | null; mhz: number | null };

export const SHELF: ShelfItem[] = STOCK.flatMap((item) => {
  const b = toItem(item);
  if (!b) return [];
  const blob = [item.blob, item.name.toLowerCase(), item.itemCode?.toLowerCase() ?? "", item.ccId ?? ""].join(" ");
  return [{ ...b, blob, gb: item.gb, res: item.res, hz: item.hz, vram: item.vram, gen: item.gen, mhz: item.mhz }];
});

export const SHELF_BY_ID = new Map<string, ShelfItem>(SHELF.map((item) => [item.id, item]));

import { cpuModel, gpuModel, makeAiBuilds } from "@/lib/pc-easy";
/** Every AI build, made from the shelf when the page loads, so prices always match. */
export const AI_BUILDS = makeAiBuilds(SHELF, SHELF_BY_ID, siteBuildScore);
