// Individual part look-up for store 2222. Pure math over facts already on a shelf row.
// Price is divided only when the row has a real divisor: gigabytes, a graphics speed point
// from the site's card table, a processor power point, or watts. Everything else stays "no unit".

import { formLabel, money, SLOTS, slotOf, type SlotId } from "./pc-build.ts";

export type LookSort = "unit-asc" | "price-asc" | "price-desc" | "name" | "size-desc" | "mhz-desc" | "power-desc";

/** The fields the look-up reads. A stock row and a shelf row both satisfy this. */
export type LookRow = {
  name: string;
  cat: string;
  kind: string;
  price: number;
  missingPrice: boolean;
  open: boolean;
  gb: number | null;
  mhz: number | null;
  ddr: string | null;
  gen: string | null;
  watts: number | null;
  rpm: number | null;
  cmr: boolean | null;
  vram: number | null;
  hz: number | null;
  res: string | null;
  power: number | null;
};

export type LookFacts = {
  socket: { value: string } | null;
  ram: { value: string } | null;
  boardForm: { value: string } | null;
  caseForms: string[];
  coolerSockets: string[];
  sodimm: boolean;
  psuMin: number | null;
  psuComfortable: number | null;
};

export type LookMeasure = { amount: number; headline: string; math: string };

const BRACKET = /\bBRACKET\b/i;

export function isBracket(item: { kind: string; name: string }): boolean {
  return item.kind.toLowerCase() === "bracket" || BRACKET.test(item.name);
}

export function matchesLook(item: { cat: string; kind: string; name: string }, id: string): boolean {
  if (id === "bracket") return isBracket(item);
  return slotOf(item.cat, item.kind, item.name) === id;
}

type LookCat = { id: string; label: string; hint: string };

const HINT: Record<string, string> = {
  memory: "Price per gigabyte. Lower is more memory for the money. Capacity and speed come from the product name.",
  motherboard: "Socket, memory type and board size. A board has no price per gigabyte and no speed score.",
  bracket: "GPU brackets, radiator brackets and mounting brackets. Price only. No per-unit math.",
  gpu: "Price per speed point, from this site's card table. An RX 9070 is 100. A 5090 is 180. Not a lab test.",
  cpu: "Price per power point. The points are this site's chip table. A 9800X3D-class chip is the top. Not a lab test.",
  storage: "Price per gigabyte, and the same math as price per terabyte. Lower is more space for the money.",
  psu: "Price per watt from the wattage on the name. That is size, not a quality score.",
  cooler: "Sockets and size from the name. Coolers are not priced per watt or per point.",
  case: "Board sizes the name lists. Cases are not priced per litre.",
  monitor: "Resolution and refresh from the name. Screens are not given a price-per-point.",
};

function labelFor(slot: { id: string; label: string }): string {
  if (slot.id === "memory") return "RAM";
  if (slot.id === "gpu") return "GPU";
  if (slot.id === "cpu") return "CPU";
  if (slot.id === "psu") return "Power supply";
  return slot.label;
}

/** Categories, with the ones people look up by name first: RAM, board, brackets, GPU. */
export const LOOKS: LookCat[] = (() => {
  const slots: LookCat[] = SLOTS.map((slot) => ({
    id: slot.id,
    label: labelFor(slot),
    hint: HINT[slot.id] ?? slot.hint,
  }));
  const board = slots.findIndex((slot) => slot.id === "motherboard");
  slots.splice(board + 1, 0, { id: "bracket", label: "Brackets", hint: HINT.bracket });
  const first = ["memory", "motherboard", "bracket", "gpu", "cpu", "cooler", "storage", "psu", "case", "monitor"];
  const rank = new Map(first.map((id, index) => [id, index]));
  return slots.sort((a, b) => (rank.get(a.id) ?? 100) - (rank.get(b.id) ?? 100));
})();

export function lookSorts(id: string): { id: LookSort; label: string }[] {
  const price: { id: LookSort; label: string }[] = [
    { id: "price-asc", label: "Lowest price" },
    { id: "price-desc", label: "Highest price" },
    { id: "name", label: "Name A to Z" },
  ];
  if (id === "memory") {
    return [
      { id: "unit-asc", label: "Lowest price per GB" },
      ...price,
      { id: "size-desc", label: "Most gigabytes" },
      { id: "mhz-desc", label: "Highest MHz" },
    ];
  }
  if (id === "storage") {
    return [{ id: "unit-asc", label: "Lowest price per GB" }, ...price, { id: "size-desc", label: "Most capacity" }];
  }
  if (id === "gpu") {
    return [
      { id: "unit-asc", label: "Lowest price per speed point" },
      ...price,
      { id: "power-desc", label: "Highest speed score" },
      { id: "size-desc", label: "Most video memory" },
    ];
  }
  if (id === "cpu") {
    return [{ id: "unit-asc", label: "Lowest price per power point" }, ...price, { id: "power-desc", label: "Highest power score" }];
  }
  if (id === "psu") {
    return [{ id: "unit-asc", label: "Lowest price per watt" }, ...price, { id: "size-desc", label: "Most watts" }];
  }
  if (id === "monitor") return [...price, { id: "size-desc", label: "Highest refresh" }];
  return price;
}

/**
 * The line that sits under the price.
 * gpuSpeed is catalog.gpuKnown for a graphics card, and null everywhere else.
 * Null means this part has nothing honest to divide the price by.
 */
export function lookMeasure(item: Pick<LookRow, "cat" | "price" | "missingPrice" | "gb" | "watts" | "power">, gpuSpeed: number | null): LookMeasure | null {
  if (item.missingPrice || !(item.price > 0)) return null;
  const price = money(item.price);
  if ((item.cat === "memory" || item.cat === "ssd" || item.cat === "hdd") && item.gb) {
    const amount = item.price / item.gb;
    const math = `${price} ÷ ${item.gb} GB`;
    if (item.cat === "memory") return { amount, headline: `${money(amount)} per GB`, math };
    const perTb = money(item.price / (item.gb / 1000));
    return { amount, headline: `${money(amount)} per GB`, math: `${math} · ${perTb} per TB` };
  }
  if (item.cat === "gpu" && gpuSpeed && gpuSpeed > 0) {
    const amount = item.price / gpuSpeed;
    return {
      amount,
      headline: `${money(amount)} per speed point`,
      math: `${price} ÷ ${gpuSpeed} speed points. An RX 9070 is 100. A 5090 is 180. Not a lab test.`,
    };
  }
  if (item.cat === "cpu" && item.power && item.power > 0) {
    const amount = item.price / item.power;
    return {
      amount,
      headline: `${money(amount)} per power point`,
      math: `${price} ÷ ${item.power} power points. Site chip table, not a lab test.`,
    };
  }
  if (item.cat === "psu" && item.watts && item.watts > 0) {
    const amount = item.price / item.watts;
    return {
      amount,
      headline: `${money(amount)} per watt`,
      math: `${price} ÷ ${item.watts} W. Wattage only, not a quality score.`,
    };
  }
  return null;
}

/** Why the line under the price is missing. */
export function lookGap(item: Pick<LookRow, "cat" | "kind" | "name" | "missingPrice" | "gb" | "watts" | "power">, gpuSpeed: number | null): string {
  if (item.missingPrice) return "No price on this listing, so there is no per-unit price.";
  if (item.cat === "memory" || item.cat === "ssd" || item.cat === "hdd") return "No capacity in the name, so there is no price per GB.";
  if (item.cat === "gpu") return gpuSpeed ? "No price, so there is no price per speed point." : "Not in the speed table, so there is no price per speed point.";
  if (item.cat === "cpu") return "Not in the chip table, so there is no price per power point.";
  if (item.cat === "psu") return "No wattage on the name, so there is no price per watt.";
  if (item.cat === "motherboard") return "Boards are not priced per gigabyte or per speed point.";
  if (isBracket(item)) return "Brackets are not priced per gigabyte or per speed point.";
  if (item.cat === "monitor") return "Screens are not priced per point. Resolution and refresh are listed above.";
  return "No per-unit price for this kind. The shelf divides price by gigabytes, speed points, power points, or watts.";
}

export type Spec = { label: string; value: string };

function capacity(gb: number, cat: string): string {
  if (cat !== "memory" && gb >= 1000 && gb % 1000 === 0) return `${gb / 1000} TB (${gb} GB)`;
  if (gb >= 1000) return `${gb / 1000} TB (${gb} GB)`;
  return `${gb} GB`;
}

/** Specs this row actually has. Missing facts are left off, not filled in as guesses. */
export function lookSpecs(item: LookRow, facts: LookFacts | null): Spec[] {
  const rows: Spec[] = [];
  const add = (label: string, value: string | null | undefined) => {
    if (value) rows.push({ label, value });
  };
  if (facts?.socket) add("Socket", facts.socket.value);
  if (item.ddr) add("Memory type", item.ddr);
  else if (facts?.ram) add("Memory type", facts.ram.value);
  if (facts?.boardForm) add("Board size", formLabel(facts.boardForm.value));
  if ((item.cat === "memory" || item.cat === "ssd" || item.cat === "hdd") && item.gb) add("Capacity", capacity(item.gb, item.cat));
  if (item.cat === "memory") {
    add("Speed", item.mhz ? `${item.mhz} MHz` : null);
    add("Fit", facts?.sodimm ? "Laptop (SODIMM)" : "Desktop");
    const sticks = item.name.match(/\((\d+)\s*[x×]/i);
    if (sticks) add("Sticks", sticks[1]);
  }
  if (item.cat === "gpu") {
    add("Video memory", item.vram ? `${item.vram} GB` : null);
    if (facts?.psuMin && facts.psuComfortable) add("Supply the site lists", `${facts.psuMin} W minimum, ${facts.psuComfortable} W with room`);
  }
  if (item.cat === "ssd" || item.cat === "hdd") {
    add("Interface", item.gen);
    if (item.cat === "hdd") {
      add("RPM", item.rpm ? String(item.rpm) : null);
      add("Recording", item.cmr == null ? null : item.cmr ? "CMR" : "SMR");
    }
  }
  if (item.cat === "psu" && item.watts) add("Wattage", `${item.watts} W`);
  if (item.cat === "psu") {
    const eff = item.name.toUpperCase().match(/TITANIUM|PLATINUM|GOLD|BRONZE/);
    if (eff) add("Efficiency on the name", eff[0][0] + eff[0].slice(1).toLowerCase());
  }
  if (item.cat === "cpu" && item.power) add("Power score", String(item.power));
  if (item.cat === "gpu" && item.power) add("Speed score", `${item.power} / 100`);
  if (item.cat === "monitor") {
    add("Resolution", item.res);
    add("Refresh", item.hz ? `${item.hz} Hz` : null);
  }
  if (item.cat === "case" && facts?.caseForms.length) add("Sizes the name lists", facts.caseForms.map(formLabel).join(", "));
  if (facts?.coolerSockets.length) add("Sockets the name lists", facts.coolerSockets.join(", "));
  if (item.kind && item.kind.toLowerCase() !== "other") add("Kind", item.kind);
  if (item.open) add("Condition", "Open box");
  return rows;
}

function missingLast(value: number | null, other: number | null, desc: boolean): number {
  if (value == null && other == null) return 0;
  if (value == null) return 1;
  if (other == null) return -1;
  return desc ? other - value : value - other;
}

function sizeOf(item: LookRow): number | null {
  if (item.cat === "psu") return item.watts;
  if (item.cat === "gpu") return item.vram;
  if (item.cat === "monitor") return item.hz;
  return item.gb;
}

export function compareLook(a: LookRow, b: LookRow, sort: LookSort, speedOf: (item: LookRow) => number | null): number {
  const price = (item: LookRow) => (item.missingPrice ? Number.POSITIVE_INFINITY : item.price);
  if (sort === "name") return a.name.localeCompare(b.name);
  if (sort === "price-desc") return price(b) - price(a) || a.name.localeCompare(b.name);
  if (sort === "unit-asc") {
    const unit = (item: LookRow) => lookMeasure(item, speedOf(item))?.amount ?? Number.POSITIVE_INFINITY;
    return unit(a) - unit(b) || price(a) - price(b);
  }
  if (sort === "size-desc") return missingLast(sizeOf(a), sizeOf(b), true) || price(a) - price(b);
  if (sort === "mhz-desc") return missingLast(a.mhz, b.mhz, true) || price(a) - price(b);
  if (sort === "power-desc") return missingLast(a.power, b.power, true) || price(a) - price(b);
  return price(a) - price(b) || a.name.localeCompare(b.name);
}

export function isSlotId(id: string): id is SlotId {
  return SLOTS.some((slot) => slot.id === id);
}
