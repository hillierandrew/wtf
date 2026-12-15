// Store 2222 PC builder. Pure logic, no data imports, so node --test can run it.
// Rule for this file: every attribute comes from the site's own data (a product name, a kind, or a field
// already in the JSON). Nothing here knows outside specs. When a fact is missing, the check says "not checked".

export type SlotId =
  | "cpu"
  | "motherboard"
  | "cooler"
  | "memory"
  | "gpu"
  | "storage"
  | "psu"
  | "case"
  | "fans"
  | "cooling-parts"
  | "power-cables"
  | "case-parts"
  | "expansion"
  | "monitor"
  | "mount"
  | "keyboard"
  | "mouse"
  | "headset"
  | "speaker"
  | "pad"
  | "keyboard-parts"
  | "desktop";

export type SlotDef = { id: SlotId; label: string; group: "core" | "extra" | "desk" | "prebuilt"; multi: boolean; hint: string };

export const SLOTS: SlotDef[] = [
  { id: "cpu", label: "CPU", group: "core", multi: false, hint: "Processors, and CPU combo bundles from the shelf." },
  { id: "motherboard", label: "Motherboard", group: "core", multi: false, hint: "Socket, memory type and size come from the site's parts list." },
  { id: "cooler", label: "CPU cooler", group: "core", multi: false, hint: "Air coolers and AIO liquid coolers." },
  { id: "memory", label: "Memory (RAM)", group: "core", multi: true, hint: "Memory type is read from the product name." },
  { id: "gpu", label: "Graphics card", group: "core", multi: false, hint: "Graphics cards and GPU bundles from the shelf." },
  { id: "storage", label: "Storage", group: "core", multi: true, hint: "SSDs and hard drives. Add more than one." },
  { id: "psu", label: "Power supply", group: "core", multi: false, hint: "Wattage comes from the listing." },
  { id: "case", label: "Case", group: "core", multi: false, hint: "Board sizes are read from the case name when it lists them." },
  { id: "fans", label: "Case fans", group: "extra", multi: true, hint: "Fans from the cooling shelf." },
  { id: "cooling-parts", label: "Cooling parts", group: "extra", multi: true, hint: "Thermal paste, custom loop parts, controllers and the rest of the cooling shelf." },
  { id: "power-cables", label: "Power cables", group: "extra", multi: true, hint: "Cables from the power supply shelf." },
  { id: "case-parts", label: "Case accessories", group: "extra", multi: true, hint: "Panels, brackets, lighting, hubs and front I/O." },
  { id: "expansion", label: "Expansion cards", group: "extra", multi: true, hint: "Sound cards and controller cards (USB, M.2, SATA)." },
  { id: "monitor", label: "Monitors", group: "desk", multi: true, hint: "Every monitor on the shelf." },
  { id: "mount", label: "Mounts and stands", group: "desk", multi: true, hint: "Monitor arms, TV mounts and stands." },
  { id: "keyboard", label: "Keyboards", group: "desk", multi: true, hint: "Keyboards and keyboard and mouse combos." },
  { id: "mouse", label: "Mice", group: "desk", multi: true, hint: "Gaming, office and ergonomic mice." },
  { id: "headset", label: "Headsets", group: "desk", multi: true, hint: "Headsets on the shelf." },
  { id: "speaker", label: "Speakers", group: "desk", multi: true, hint: "Speakers on the shelf." },
  { id: "pad", label: "Mouse pads", group: "desk", multi: true, hint: "Mouse pads and desk mats." },
  { id: "keyboard-parts", label: "Switches and keycaps", group: "desk", multi: true, hint: "Keyboard switches and keycap sets." },
  { id: "desktop", label: "Prebuilt desktop", group: "prebuilt", multi: false, hint: "A finished computer instead of parts. Monitors and desk gear still add on." },
];

export const SLOT_BY_ID = new Map(SLOTS.map((slot) => [slot.id, slot]));
export const CORE: SlotId[] = ["cpu", "motherboard", "cooler", "memory", "gpu", "storage", "psu", "case"];

/** Which builder slot a shelf product goes in, from its shelf category and kind. Null keeps it out of the builder. */
export function slotOf(cat: string, kind: string, name = ""): SlotId | null {
  const k = kind.toLowerCase();
  switch (cat) {
    case "cpu":
    case "motherboard":
    case "memory":
    case "gpu":
    case "case":
    case "monitor":
    case "mount":
    case "keyboard":
    case "mouse":
    case "headset":
    case "speaker":
    case "pad":
    case "desktop":
      return cat;
    case "cooler":
      // Kind first. A few AIOs are filed under another kind, so a name that says it is a CPU cooler or AIO counts too.
      return k === "aio" || k === "air" || isCpuCoolerName(name) ? "cooler" : "cooling-parts";
    case "fan":
      return "fans";
    case "ssd":
    case "hdd":
      return "storage";
    case "psu":
      return k === "cable" ? "power-cables" : "psu";
    case "case-parts":
      return "case-parts";
    case "sound":
    case "controller":
      return "expansion";
    case "switch":
    case "keycap":
      return "keyboard-parts";
    default:
      return null;
  }
}

/** The name itself says CPU cooler, air cooler, or AIO (and is not a bracket, frame or mount). */
export function isCpuCoolerName(name: string): boolean {
  const n = name.toUpperCase();
  if (/BRACKET|MOUNTING|FRAME|KIT\b|FITTING|TUBE|PASTE|BLOCK/.test(n)) return false;
  return /\bAIO\b|CPU (?:AIR |LIQUID )?COOLER|AIR\s?COOLER|LIQUID CPU COOLER/.test(n);
}

export type Attr = { value: string; source: "name" | "parts list" };

export type BItem = {
  id: string;
  name: string;
  brand: string;
  cat: string;
  kind: string;
  slot: SlotId;
  price: number;
  missingPrice: boolean;
  /** The listing price is a "from" price (the shelf says from or and up). */
  fromPrice: boolean;
  open: boolean;
  itemCode: string | null;
  ccId: string | null;
  socket: Attr | null;
  ram: Attr | null;
  boardForm: Attr | null;
  caseForms: string[];
  sodimm: boolean;
  includes: SlotId[];
  coolerIncluded: boolean;
  coolerSockets: string[];
  watts: number | null;
  /** The site's own Power score (Scoring v2, an estimate from the product name). Null when the site has none. */
  power: number | null;
  /** Capacity in GB from the name (memory and storage). */
  gb: number | null;
  /** Graphics cards only: the site's own power supply table for this card (src/lib/catalog.ts psuForGpu). */
  psuMin: number | null;
  psuComfortable: number | null;
};

// ---------- parsing, only from text that is in the data ----------

export function normSocket(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.toUpperCase().replace(/[\s-]+/g, "");
  if (v === "STR5") return "sTR5";
  if (/^AM[45]$/.test(v) || /^LGA\d{4}$/.test(v) || v === "SP5") return v;
  return null;
}

/** Socket written in a name, like "AM5" or "LGA1700" / "LGA 1700". Null when none or more than one. */
export function socketFromText(name: string): string | null {
  const found = new Set<string>();
  for (const m of name.matchAll(/\b(AM[45])\b/gi)) found.add(m[1].toUpperCase());
  for (const m of name.matchAll(/\bLGA\s?-?(\d{4})\b/gi)) found.add("LGA" + m[1]);
  if (/\bsTR5\b/i.test(name)) found.add("sTR5");
  if (/\bSP5\b/.test(name)) found.add("SP5");
  return found.size === 1 ? [...found][0] : null;
}

/** Memory type written in a name: DDR2 to DDR5. D4 / D5 count only when allowShort (bundle and board names use it). */
export function ddrFromText(name: string, allowShort = false): string | null {
  const found = new Set<string>();
  for (const m of name.matchAll(/DDR\s?([2345])(?![0-9])/gi)) found.add("DDR" + m[1]);
  if (allowShort) for (const m of name.matchAll(/\bD([45])\b/g)) found.add("DDR" + m[1]);
  return found.size === 1 ? [...found][0] : null;
}

export function normForm(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.toLowerCase();
  return v === "atx" || v === "matx" || v === "itx" || v === "eatx" ? v : null;
}

const FORM_LABEL: Record<string, string> = { itx: "Mini-ITX", matx: "Micro-ATX", atx: "ATX", eatx: "E-ATX" };
const FORM_RANK: Record<string, number> = { itx: 1, matx: 2, atx: 3, eatx: 4 };
export function formLabel(form: string): string {
  return FORM_LABEL[form] ?? form;
}

/** Every board size a name spells out, smallest first. "ATX" inside E-ATX or M-ATX is not counted twice. */
export function formsFromText(name: string): string[] {
  let n = name.toUpperCase();
  const found = new Set<string>();
  const take = (re: RegExp, form: string) => {
    if (re.test(n)) {
      found.add(form);
      n = n.replace(new RegExp(re.source, "gi"), " ");
    }
  };
  take(/\bE-?ATX/i, "eatx");
  take(/\bMICRO[\s-]?ATX|\bM-?ATX/i, "matx");
  take(/\bMINI[\s-]?ITX|\bITX/i, "itx");
  take(/ATX/i, "atx");
  return [...found].sort((a, b) => FORM_RANK[a] - FORM_RANK[b]);
}

/** Board size from a name, only when exactly one is written. */
export function boardFormFromText(name: string): string | null {
  const forms = formsFromText(name);
  return forms.length === 1 ? forms[0] : null;
}

/** Sockets a cooler name mentions, like "S1700 AM5" or "(1700/1200)". */
export function coolerSocketsFromText(name: string): string[] {
  const n = name.toUpperCase();
  const found = new Set<string>();
  if (/\bAM5\b/.test(n)) found.add("AM5");
  if (/\bAM4\b/.test(n)) found.add("AM4");
  for (const m of n.matchAll(/(?:\bLGA\s?|\bS|\b)(1851|1700|1200|1151|1150|1155|1156)\b(?!\s?(?:RPM|W\b|MM\b|MAH\b))/g)) found.add("LGA" + m[1]);
  if (/\bSTR5\b/.test(n)) found.add("sTR5");
  if (/\bSTRX4\b/.test(n)) found.add("sTRX4");
  if (/\bTR4\b/.test(n)) found.add("TR4");
  return [...found];
}

/** Parts named after a "+" in a combo listing, like "CPU + B650 Motherboard + 32GB D5 RAM". */
export function splitCombo(name: string): string[] {
  return name.split(/\s\+\s?|\+(?=[A-Za-z]{3,})/).map((part) => part.trim()).filter(Boolean);
}

export function comboPartSlot(text: string): SlotId | null {
  const t = text.toUpperCase();
  if (/MOTHERBOARD/.test(t)) return "motherboard";
  if (/GRAPHICS CARD|\bGPU\b/.test(t)) return "gpu";
  if (/\bPSU\b|POWER SUPPLY/.test(t)) return "psu";
  if (/COOLER|\bAIO\b/.test(t)) return "cooler";
  if (/\bRAM\b|\bDDR[45]\b|\bD[45]\b/.test(t)) return "memory";
  if (/\bCPU\b|PROCESSOR/.test(t)) return "cpu";
  return null;
}

/** Other builder slots a combo listing covers. Only for core slots, and only when the name has a "+". */
export function comboIncludes(name: string, own: SlotId): SlotId[] {
  if (!CORE.includes(own)) return [];
  const parts = splitCombo(name);
  if (parts.length < 2) return [];
  const out = new Set<SlotId>();
  for (const part of parts) {
    // One "+" piece can still name more than one part, split by commas: "Case, RM850x PSU, 360 AIO".
    for (const piece of part.split(/[,，]/)) {
      const slot = comboPartSlot(piece);
      if (slot && slot !== own) out.add(slot);
    }
  }
  return [...out];
}

// ---------- the build ----------

export type Line = { id: string; qty: number };
export const MAX_QTY = 8;

/** Clean a saved or shared build: known ids only, one line per id, qty 1 to 8, one item in single slots (last one wins). */
export function sanitize(lines: unknown, byId: Map<string, BItem>): Line[] {
  if (!Array.isArray(lines)) return [];
  const out: Line[] = [];
  for (const raw of lines) {
    if (!raw || typeof raw !== "object") continue;
    const id = (raw as { id?: unknown }).id;
    const qtyRaw = Number((raw as { qty?: unknown }).qty);
    if (typeof id !== "string") continue;
    const item = byId.get(id);
    if (!item) continue;
    const slot = SLOT_BY_ID.get(item.slot);
    if (!slot) continue;
    const qty = slot.multi ? Math.min(MAX_QTY, Math.max(1, Number.isFinite(qtyRaw) ? Math.floor(qtyRaw) : 1)) : 1;
    const existing = out.findIndex((line) => line.id === id);
    if (existing >= 0) out.splice(existing, 1);
    if (!slot.multi) {
      const same = out.findIndex((line) => byId.get(line.id)?.slot === item.slot);
      if (same >= 0) out.splice(same, 1);
    }
    out.push({ id, qty });
  }
  return out;
}

/** Pick a part. Single slots swap the old part out. Multi slots add a line, or one more of a line already there. */
export function addPart(lines: Line[], item: BItem, byId: Map<string, BItem>): Line[] {
  const slot = SLOT_BY_ID.get(item.slot);
  if (!slot) return lines;
  if (!slot.multi) return [...lines.filter((line) => byId.get(line.id)?.slot !== item.slot), { id: item.id, qty: 1 }];
  const at = lines.findIndex((line) => line.id === item.id);
  if (at < 0) return [...lines, { id: item.id, qty: 1 }];
  return lines.map((line, i) => (i === at ? { ...line, qty: Math.min(MAX_QTY, line.qty + 1) } : line));
}

/** Swap one line for another product in the same slot, keeping its place and quantity. */
export function swapPart(lines: Line[], fromId: string, item: BItem, byId: Map<string, BItem>): Line[] {
  const from = byId.get(fromId);
  if (!from || from.slot !== item.slot) return addPart(lines, item, byId);
  if (fromId === item.id) return lines;
  const dup = lines.find((line) => line.id === item.id);
  const kept = lines.filter((line) => line.id !== item.id);
  return kept.map((line) => (line.id === fromId ? { id: item.id, qty: Math.min(MAX_QTY, line.qty + (dup ? dup.qty : 0)) } : line));
}

export function removePart(lines: Line[], id: string): Line[] {
  return lines.filter((line) => line.id !== id);
}

export function setQty(lines: Line[], id: string, qty: number, byId: Map<string, BItem>): Line[] {
  const item = byId.get(id);
  const multi = item ? SLOT_BY_ID.get(item.slot)?.multi : false;
  const q = multi ? Math.min(MAX_QTY, Math.max(1, Math.floor(qty))) : 1;
  return lines.map((line) => (line.id === id ? { ...line, qty: q } : line));
}

export type Totals = { total: number; cents: number; priced: number; unpriced: number; fromPrices: number; count: number; bySlot: Partial<Record<SlotId, number>> };

/** Sum of shelf price × quantity, in whole cents so it adds up exactly. Parts with no price are counted, not guessed. */
export function totals(lines: Line[], byId: Map<string, BItem>): Totals {
  let cents = 0;
  let priced = 0;
  let unpriced = 0;
  let fromPrices = 0;
  let count = 0;
  const bySlotCents: Partial<Record<SlotId, number>> = {};
  for (const line of lines) {
    const item = byId.get(line.id);
    if (!item) continue;
    count += line.qty;
    if (item.missingPrice) {
      unpriced += 1;
      continue;
    }
    priced += 1;
    if (item.fromPrice) fromPrices += 1;
    const c = Math.round(item.price * 100) * line.qty;
    cents += c;
    bySlotCents[item.slot] = (bySlotCents[item.slot] ?? 0) + c;
  }
  const bySlot: Partial<Record<SlotId, number>> = {};
  for (const [slot, c] of Object.entries(bySlotCents)) bySlot[slot as SlotId] = (c ?? 0) / 100;
  return { total: cents / 100, cents, priced, unpriced, fromPrices, count, bySlot };
}

// ---------- compatibility ----------

export type Status = "conflict" | "check" | "ok" | "unknown";
export type Check = { key: string; status: Status; title: string; detail: string; ids: string[] };

const SOURCE: Record<Attr["source"], string> = { name: "from its name", "parts list": "from the site's parts list" };

function itemsIn(lines: Line[], byId: Map<string, BItem>, slot: SlotId): BItem[] {
  return lines.map((line) => byId.get(line.id)).filter((item): item is BItem => Boolean(item && item.slot === slot));
}

/** When a cooler's name names only AMD (or Ryzen) and the CPU is an Intel socket, or only Intel and the CPU is AMD: which brand it names. */
export function coolerBrandClash(name: string, socket: string): string | null {
  const amd = /\b(AMD|Ryzen)\b/i.test(name);
  const intel = /\b(Intel|LGA)/i.test(name);
  if (amd && !intel && /^LGA/.test(socket)) return "AMD";
  if (intel && !amd && /^AM\d/.test(socket)) return "Intel";
  return null;
}

/** Slots that a picked combo listing already covers, with the combo that covers each. */
export function coveredBy(lines: Line[], byId: Map<string, BItem>): Map<SlotId, BItem> {
  const out = new Map<SlotId, BItem>();
  for (const line of lines) {
    const item = byId.get(line.id);
    if (!item) continue;
    for (const slot of item.includes) if (!out.has(slot)) out.set(slot, item);
    if (item.coolerIncluded && !out.has("cooler")) out.set("cooler", item);
  }
  const loop = loopCoolsCpu(lines, byId);
  if (loop && !out.has("cooler")) out.set("cooler", loop);
  return out;
}

/**
 * Every check the data allows for this build. Statuses:
 * conflict = both facts are in the data and they disagree.
 * check = the data points to a problem but does not prove it.
 * ok = both facts are in the data and they agree (only that one fact, not the whole part).
 * unknown = a fact is missing, so nothing is claimed.
 */
export function checkBuild(lines: Line[], byId: Map<string, BItem>): Check[] {
  const out: Check[] = [];
  const one = (slot: SlotId) => itemsIn(lines, byId, slot)[0];
  const cpu = one("cpu");
  const board = one("motherboard");
  const cooler = one("cooler");
  const box = one("case");
  const psu = one("psu");
  const desktop = one("desktop");
  const memory = itemsIn(lines, byId, "memory");
  const covered = coveredBy(lines, byId);

  if (cpu && board) {
    const key = "socket:" + cpu.id + ":" + board.id;
    if (cpu.socket && board.socket) {
      const same = cpu.socket.value === board.socket.value;
      out.push({
        key,
        status: same ? "ok" : "conflict",
        title: same ? "CPU and motherboard sockets match" : "CPU and motherboard sockets don't match",
        detail: "CPU socket " + cpu.socket.value + " (" + SOURCE[cpu.socket.source] + "). Motherboard socket " + board.socket.value + " (" + SOURCE[board.socket.source] + ").",
        ids: [cpu.id, board.id],
      });
    } else {
      const missing = [!cpu.socket ? "the CPU" : "", !board.socket ? "the motherboard" : ""].filter(Boolean).join(" and ");
      out.push({ key, status: "unknown", title: "CPU socket not checked", detail: "The data has no socket for " + missing + ".", ids: [cpu.id, board.id] });
    }
  }

  if (board) {
    for (const stick of memory) {
      const key = "ram:" + stick.id + ":" + board.id;
      if (stick.ram && board.ram) {
        const same = stick.ram.value === board.ram.value;
        out.push({
          key,
          status: same ? "ok" : "conflict",
          title: same ? "Memory type matches the motherboard" : "Memory type doesn't match the motherboard",
          detail: shortName(stick) + " is " + stick.ram.value + " (" + SOURCE[stick.ram.source] + "). Motherboard is " + board.ram.value + " (" + SOURCE[board.ram.source] + ").",
          ids: [stick.id, board.id],
        });
      } else {
        const missing = [!stick.ram ? "this memory" : "", !board.ram ? "the motherboard" : ""].filter(Boolean).join(" and ");
        out.push({ key, status: "unknown", title: "Memory type not checked", detail: "The data has no memory type for " + missing + ".", ids: [stick.id, board.id] });
      }
    }
  }

  for (const stick of memory) {
    if (stick.sodimm && (board || cpu || box || desktop)) {
      out.push({
        key: "sodimm:" + stick.id,
        status: "check",
        title: "Laptop memory in a desktop build",
        detail: shortName(stick) + " is listed as laptop memory (SODIMM). Desktop memory is on the same shelf.",
        ids: [stick.id],
      });
    }
  }

  if (cooler && cpu) {
    const key = "cooler:" + cooler.id + ":" + cpu.id;
    if (!cpu.socket) {
      out.push({ key, status: "unknown", title: "Cooler fit not checked", detail: "The data has no socket for the CPU.", ids: [cooler.id, cpu.id] });
    } else if (!cooler.coolerSockets.length && coolerBrandClash(cooler.name, cpu.socket.value)) {
      out.push({
        key,
        status: "check",
        title: "Cooler name is for the other CPU brand",
        detail: "The cooler's name says " + coolerBrandClash(cooler.name, cpu.socket.value) + ". The CPU is " + cpu.socket.value + ". The data doesn't say whether it fits.",
        ids: [cooler.id, cpu.id],
      });
    } else if (!cooler.coolerSockets.length) {
      out.push({ key, status: "unknown", title: "Cooler fit not checked", detail: "The cooler's name doesn't list sockets, and the data has no other socket list for it.", ids: [cooler.id, cpu.id] });
    } else if (cooler.coolerSockets.includes(cpu.socket.value)) {
      out.push({ key, status: "ok", title: "Cooler name lists the CPU socket", detail: "The cooler's name mentions " + cpu.socket.value + ".", ids: [cooler.id, cpu.id] });
    } else {
      out.push({
        key,
        status: "check",
        title: "Cooler name doesn't list the CPU socket",
        detail: "The cooler's name mentions " + cooler.coolerSockets.join(", ") + ". The CPU is " + cpu.socket.value + ". The data doesn't say whether it fits.",
        ids: [cooler.id, cpu.id],
      });
    }
  }

  if (board && box) {
    const key = "case:" + box.id + ":" + board.id;
    const form = board.boardForm?.value ?? null;
    if (!form) {
      out.push({ key, status: "unknown", title: "Case size not checked", detail: "The data has no size (ATX, Micro-ATX, Mini-ITX) for the motherboard.", ids: [box.id, board.id] });
    } else if (!box.caseForms.length) {
      out.push({ key, status: "unknown", title: "Case size not checked", detail: "The case's name doesn't list board sizes.", ids: [box.id, board.id] });
    } else if (box.caseForms.includes(form)) {
      out.push({ key, status: "ok", title: "Case name lists the board size", detail: "The case's name mentions " + formLabel(form) + ". The motherboard is " + formLabel(form) + " (" + SOURCE[board.boardForm!.source] + ").", ids: [box.id, board.id] });
    } else {
      const biggest = box.caseForms[box.caseForms.length - 1];
      const bigger = FORM_RANK[form] > FORM_RANK[biggest];
      out.push({
        key,
        status: bigger ? "check" : "unknown",
        title: bigger ? "Board may be too big for the case" : "Case size not checked",
        detail: bigger
          ? "The case's name lists " + box.caseForms.map(formLabel).join(", ") + ". The motherboard is " + formLabel(form) + ", which is larger."
          : "The case's name lists " + box.caseForms.map(formLabel).join(", ") + ". It doesn't mention " + formLabel(form) + ".",
        ids: [box.id, board.id],
      });
    }
  }

  const gpu = one("gpu");
  if (psu) {
    const key = "psu:" + psu.id;
    if (!gpu) {
      out.push({ key, status: "unknown", title: "Power supply size not checked", detail: "No graphics card picked, and the site's power table is for graphics cards.", ids: [psu.id] });
    } else if (!psu.watts) {
      out.push({ key, status: "unknown", title: "Power supply size not checked", detail: "The listing doesn't give a wattage.", ids: [psu.id, gpu.id] });
    } else if (gpu.psuMin == null || gpu.psuComfortable == null) {
      out.push({ key, status: "unknown", title: "Power supply size not checked", detail: "This graphics card isn't in the site's power table.", ids: [psu.id, gpu.id] });
    } else if (psu.watts >= gpu.psuComfortable) {
      out.push({ key, status: "ok", title: "Power supply is big enough", detail: psu.watts + "W. The site's power table says " + gpu.psuMin + "W at least and " + gpu.psuComfortable + "W to be comfortable for this card.", ids: [psu.id, gpu.id] });
    } else if (psu.watts >= gpu.psuMin) {
      out.push({ key, status: "ok", title: "Power supply meets the minimum", detail: psu.watts + "W. The site's power table says " + gpu.psuMin + "W at least and " + gpu.psuComfortable + "W to be comfortable for this card.", ids: [psu.id, gpu.id] });
    } else {
      out.push({ key, status: "check", title: "Power supply may be too small", detail: psu.watts + "W. The site's power table says " + gpu.psuMin + "W at least for this card.", ids: [psu.id, gpu.id] });
    }
  }

  for (const [slot, combo] of covered) {
    const extra = itemsIn(lines, byId, slot).filter((item) => item.id !== combo.id);
    if (!extra.length) continue;
    const label = lowerLabel(SLOT_BY_ID.get(slot)?.label ?? slot);
    out.push({
      key: "double:" + slot + ":" + combo.id,
      status: "check",
      title: "You may be buying a " + label + " twice",
      detail: (combo.coolerIncluded && slot === "cooler" ? shortName(combo) + " says it comes with a cooler." : loopRole(combo) === "cpu-block" && slot === "cooler" ? "Your custom loop (" + shortName(combo) + ") already cools the CPU." : shortName(combo) + " already includes a " + label + ".") + " You also picked " + extra.map(shortName).join(", ") + ".",
      ids: [combo.id, ...extra.map((item) => item.id)],
    });
  }

  out.push(...loopChecks(lines, byId, cpu, gpu, box));

  if (desktop) {
    const parts = lines.map((line) => byId.get(line.id)).filter((item): item is BItem => Boolean(item && CORE.includes(item.slot)));
    if (parts.length) {
      out.push({
        key: "desktop:" + desktop.id,
        status: "check",
        title: "Prebuilt desktop plus separate parts",
        detail: shortName(desktop) + " is a finished computer. You also picked " + parts.map(shortName).join(", ") + ".",
        ids: [desktop.id, ...parts.map((item) => item.id)],
      });
    }
  }
  return out;
}

const RANK: Record<Status, number> = { conflict: 3, check: 2, unknown: 1, ok: 0 };

/** What happens to the build if this product is picked: the worst check that involves it. */
export function candidateStatus(lines: Line[], item: BItem, byId: Map<string, BItem>): Check | null {
  const next = addPart(lines, item, byId);
  let worst: Check | null = null;
  for (const check of checkBuild(next, byId)) {
    if (!check.ids.includes(item.id)) continue;
    if (check.status === "unknown") continue;
    if (!worst || RANK[check.status] > RANK[worst.status]) worst = check;
  }
  return worst;
}

export type Missing = { slot: SlotId; note: string };

/** Core slots not filled yet. A prebuilt desktop fills them all. Combos fill what their name lists. */
export function missingSlots(lines: Line[], byId: Map<string, BItem>): Missing[] {
  if (itemsIn(lines, byId, "desktop").length) return [];
  const covered = coveredBy(lines, byId);
  const out: Missing[] = [];
  for (const slot of CORE) {
    if (itemsIn(lines, byId, slot).length || covered.has(slot)) continue;
    const note = slot === "gpu" ? "Optional if the CPU has built-in graphics. The data doesn't say which CPUs do." : "";
    out.push({ slot, note });
  }
  return out;
}

export function summaryHeadline(checks: Check[]): { status: Status; text: string } {
  const conflicts = checks.filter((c) => c.status === "conflict").length;
  const warns = checks.filter((c) => c.status === "check").length;
  const unknown = checks.filter((c) => c.status === "unknown").length;
  if (conflicts) return { status: "conflict", text: conflicts + (conflicts === 1 ? " conflict" : " conflicts") + " found" + (warns ? ", and " + warns + " to double-check" : "") };
  if (warns) return { status: "check", text: warns + (warns === 1 ? " thing" : " things") + " to double-check" };
  if (!checks.length) return { status: "unknown", text: "Nothing to check yet" };
  return { status: unknown ? "unknown" : "ok", text: "No conflicts in the checks the data allows" + (unknown ? " (" + unknown + " not checked)" : "") };
}

/** "CPU cooler" stays "CPU cooler", "Motherboard" becomes "motherboard", "Memory (RAM)" becomes "memory (RAM)". */
export function lowerLabel(label: string): string {
  return label
    .split(" ")
    .map((word) => (/^\(?[A-Z]{2,}\)?$/.test(word) ? word : word.toLowerCase()))
    .join(" ");
}

export function shortName(item: { name: string }): string {
  const n = item.name.replace(/\s+/g, " ").trim();
  return n.length > 60 ? n.slice(0, 57).trimEnd() + "…" : n;
}

/** One line for the finished build: core parts by name, then a count of desk gear. */
export function buildFacts(lines: Line[], byId: Map<string, BItem>): string {
  const bits: string[] = [];
  for (const slot of CORE) {
    const items = lines.map((line) => byId.get(line.id)).filter((item): item is BItem => !!item && item.slot === slot);
    if (items.length) bits.push(items.map(shortName).join(", "));
  }
  const desk = lines.map((line) => byId.get(line.id)).filter((item): item is BItem => !!item && !CORE.includes(item.slot) && item.slot !== "desktop");
  if (desk.length) bits.push(desk.length + (desk.length === 1 ? " desk item" : " desk items"));
  const desktop = lines.map((line) => byId.get(line.id)).find((item) => item?.slot === "desktop");
  if (desktop) bits.unshift(shortName(desktop));
  return bits.join(" · ");
}

// ---------- share codes ----------

const SHARE_PREFIX = "PC2222-";

/** A text code for a build: the shelf ids and quantities, base64. Paste it into Load to get the same build back. */
export function encodeBuild(lines: Line[]): string {
  const body = lines.map((line) => (line.qty > 1 ? line.id + "*" + line.qty : line.id)).join(",");
  const bytes = new TextEncoder().encode(body);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return SHARE_PREFIX + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeBuild(code: string): Line[] | null {
  const t = code.trim();
  const at = t.indexOf(SHARE_PREFIX);
  if (at < 0) return null;
  const raw = t.slice(at + SHARE_PREFIX.length).split(/\s/)[0].replace(/-/g, "+").replace(/_/g, "/");
  try {
    const bin = atob(raw + "=".repeat((4 - (raw.length % 4)) % 4));
    const body = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    if (!body) return [];
    return body.split(",").map((part) => {
      const star = part.lastIndexOf("*");
      return star > 0 ? { id: part.slice(0, star), qty: Number(part.slice(star + 1)) } : { id: part, qty: 1 };
    });
  } catch {
    return null;
  }
}

export function money(n: number): string {
  return n.toLocaleString("en-CA", { style: "currency", currency: "CAD" });
}

/** The plain-text build list for copying. Item codes are included because this only runs in store 2222. */
export function buildText(lines: Line[], byId: Map<string, BItem>): string {
  const rows: string[] = ["drew.wtf PC build (store 2222)"];
  for (const slot of SLOTS) {
    for (const line of lines) {
      const item = byId.get(line.id);
      if (!item || item.slot !== slot.id) continue;
      const price = item.missingPrice ? "no price" : (item.fromPrice ? "from " : "") + money(item.price) + (line.qty > 1 ? " × " + line.qty + " = " + money((Math.round(item.price * 100) * line.qty) / 100) : "");
      rows.push(slot.label + ": " + item.name + " | Item code: " + (item.itemCode ?? "none in data") + " | " + price);
    }
  }
  const t = totals(lines, byId);
  rows.push("Total: " + money(t.total) + (t.unpriced ? " (" + t.unpriced + " part(s) with no price not included)" : "") + (t.fromPrices ? " (includes " + t.fromPrices + " \"from\" price(s))" : ""));
  rows.push("Share code: " + encodeBuild(lines));
  return rows.join("\n");
}


/** The order list for copying in store 2222: only the item codes, separated by commas, in the order the finish screen shows the parts.
 *  A part with quantity above 1 repeats its code once per unit. Parts with no item code are left out (never a name or product id). */
export function orderCodesText(lines: Line[], byId: Map<string, BItem>): string {
  const codes: string[] = [];
  for (const slot of SLOTS) {
    for (const line of lines) {
      const item = byId.get(line.id);
      if (!item || item.slot !== slot.id) continue;
      const code = item.itemCode?.trim();
      if (!code) continue;
      for (let n = 0; n < Math.max(1, line.qty); n++) codes.push(code);
    }
  }
  return codes.join(", ");
}

// ---------- Custom loops ----------
// Loop parts live on the cooling shelf ("Cooling parts" slot). Their role, tube size, radiator size and fan count are
// read from the product name only. When a name doesn't say, the check says the fit isn't in the data.

export type LoopRole = "kit" | "cpu-block" | "gpu-block" | "block" | "pump-res" | "pump" | "reservoir" | "radiator" | "fitting" | "tubing" | "coolant" | "distro" | "accessory";

export function loopRole(item: { slot: SlotId; name: string }): LoopRole | null {
  if (item.slot !== "cooling-parts") return null;
  const n = item.name.toUpperCase();
  if (/\bKIT\b/.test(n) && /WATER COOLING|CUSTOM COOLING/.test(n)) return "kit";
  if (/COOLANT/.test(n)) return "coolant";
  if (/DISTRO|DIVERSION PLATE|DISTRIBUTION PLATE/.test(n)) return "distro";
  if (/\bGPU\b/.test(n) && /WATER ?BLOCK|WATERBLOCK/.test(n)) return "gpu-block";
  if (/\bCPU\b/.test(n) && /BLOCK/.test(n)) return "cpu-block";
  if (/WATER ?BLOCK|WATERBLOCK/.test(n)) return "block";
  if ((/\bPUMP\b|\bDDC\b|\bD5\b/.test(n) && /RESERVOIR|\bRES\b/.test(n)) || /PUMP RESERVOIR|RESERVOIR COMBO/.test(n)) return "pump-res";
  if (/RESERVOIR/.test(n)) return "reservoir";
  if (/\bPUMP\b/.test(n)) return "pump";
  if (/RADIATOR|COOLSTREAM/.test(n) && !/BRACKET|\bAIO\b|CPU COOLER/.test(n)) return "radiator";
  if (/FITTING|COUPLER|ADAPTER|ELBOW|COMPRESSION/.test(n)) return "fitting";
  if (/\bTUB(E|ING)\b|\bPIPE\b/.test(n)) return "tubing";
  return "accessory";
}

export const LOOP_WORDS: Record<LoopRole, string> = {
  kit: "loop kit",
  "cpu-block": "CPU water block",
  "gpu-block": "GPU water block",
  block: "water block",
  "pump-res": "pump and reservoir",
  pump: "pump",
  reservoir: "reservoir",
  radiator: "radiator",
  fitting: "fittings",
  tubing: "tubing",
  coolant: "coolant",
  distro: "distro plate",
  accessory: "loop accessory",
};

export type TubeSpec = { type: "soft" | "hard" | null; id: number | null; od: number | null };

/** Tube or fitting size from the name: soft or hard, inner and outer size in mm. */
export function tubeSpec(name: string): TubeSpec | null {
  const n = name.toUpperCase();
  const type = /FLEX|PVC|SOFT ?TUBE|SOFTLINE/.test(n) ? "soft" : /RIGID|PETG|HARDLINE|HARD ?TUBE|\(HARD\)|ACRYLIC/.test(n) ? "hard" : null;
  let id: number | null = null;
  let od: number | null = null;
  let m = n.match(/(\d{1,2})\s?MM\s?ID\s?[X/]\s?(\d{1,2})\s?MM\s?OD/);
  if (m) {
    id = Number(m[1]);
    od = Number(m[2]);
  } else if ((m = n.match(/\b(\d{1,2})\s?MM\s?X\s?(\d{1,2})\s?MM\b/))) {
    id = Number(m[1]);
    od = Number(m[2]);
  } else if ((m = n.match(/\b(\d{1,2})\s?MM\s?OD\b/))) {
    od = Number(m[1]);
  } else if (type === "hard" && (m = n.match(/\b(12|14|16)\s?MM\b/))) {
    od = Number(m[1]);
  }
  if (!type && od == null) return null;
  return { type, id, od };
}

/** How many fittings one listing holds ("4-pack" is 4). */
export function fittingCount(name: string): number {
  const m = name.match(/(\d)\s?-?\s?pack/i);
  return m ? Number(m[1]) : 1;
}

/** Tube length from the name ("3 Meters", "1x 500mm", "1000mm"), times the pack count. Null when the name doesn't say. */
export function tubeLengthMm(name: string): number | null {
  const n = name.toUpperCase();
  const m = n.match(/\b(\d+(?:\.\d+)?)\s?METERS?\b/);
  const mm = n.match(/\b(\d{3,4})\s?MM\b/);
  const one = m ? Number(m[1]) * 1000 : mm ? Number(mm[1]) : null;
  return one ? one * fittingCount(name) : null;
}

/** This store's rule for a full loop: at least 2 metres of tubing, read from the listing lengths. */
export const LOOP_TUBE_MM = 2000;

/** Radiator size and its fan spots from the name, like "360mm x 30mm ... 120mm x 3" or "(2x120mm radiator". */
export function radiatorSpec(name: string): { mm: number | null; fans: number | null; fanMm: number | null } {
  const n = name.toUpperCase();
  const size = n.match(/\b(120|140|240|280|360|420|480)\s?MM\b/) ?? n.match(/\b(?:XR\d|XE|PE|SE)\s(120|140|240|280|360|420|480)\b/);
  const a = n.match(/\b(120|140)\s?MM\s?X\s?(\d)\b/);
  const b = n.match(/\b(\d)\s?X\s?(120|140)\s?MM/);
  const fans = a ? Number(a[2]) : b ? Number(b[1]) : null;
  const fanMm = a ? Number(a[1]) : b ? Number(b[2]) : null;
  return { mm: size ? Number(size[1]) : null, fans, fanMm };
}

/** A case fan's size, and whether the listing is a single fan (packs and kits don't say how many). */
export function fanSpec(name: string): { mm: number | null; single: boolean } {
  const n = name.toUpperCase();
  const m = n.match(/\b(120|140)\s?MM\b/);
  const pack = /PACK|\bKIT\b|\b\d\s?X\b|\bX\s?\d\b|TRIPLE|DUAL|\bTWO\b|\bTHREE\b|\d\s?-?IN\s?-?1|\bSET\b|\bFANS\b/.test(n);
  return { mm: m ? Number(m[1]) : null, single: !pack };
}

const PUMPED: LoopRole[] = ["pump-res"];

/** True when the picked loop parts include a CPU block, a pump with a reservoir, and a radiator. */
export function loopCoolsCpu(lines: Line[], byId: Map<string, BItem>): BItem | null {
  const items = lines.map((l) => byId.get(l.id)).filter((i): i is BItem => Boolean(i));
  const roles = new Set(items.map((i) => loopRole(i)));
  const block = items.find((i) => loopRole(i) === "cpu-block");
  const pump = PUMPED.some((r) => roles.has(r)) || (roles.has("pump") && roles.has("reservoir"));
  return block && pump && roles.has("radiator") ? block : null;
}

function loopChecks(lines: Line[], byId: Map<string, BItem>, cpu: BItem | undefined, gpu: BItem | undefined, box: BItem | undefined): Check[] {
  const out: Check[] = [];
  const picked = lines.map((l) => ({ item: byId.get(l.id)!, qty: l.qty })).filter((p) => p.item);
  const loop = picked.filter((p) => {
    const r = loopRole(p.item);
    return r && r !== "accessory" && r !== "kit";
  });
  if (!loop.length) return out;
  const of = (role: LoopRole) => loop.filter((p) => loopRole(p.item) === role);
  const ids = loop.map((p) => p.item.id);
  const hasPump = of("pump-res").length > 0 || (of("pump").length > 0 && of("reservoir").length > 0);
  const missing: string[] = [];
  if (!of("cpu-block").length && !of("gpu-block").length && !of("block").length) missing.push("a water block");
  if (!hasPump) missing.push("a pump with a reservoir");
  if (!of("radiator").length) missing.push("a radiator");
  if (!of("fitting").length) missing.push("fittings");
  if (!of("tubing").length) missing.push("tubing");
  if (!of("coolant").length) missing.push("coolant");
  out.push(
    missing.length
      ? { key: "loop:parts", status: "check", title: "Custom loop is missing parts", detail: "The loop parts picked have no " + missing.join(", ") + " (read from the product names).", ids }
      : { key: "loop:parts", status: "ok", title: "Custom loop has every part type", detail: "Water block, pump and reservoir, radiator, fittings, tubing and coolant, read from the product names.", ids },
  );

  const block = of("cpu-block")[0]?.item;
  if (block && cpu) {
    const key = "loop-block:" + block.id + ":" + cpu.id;
    const sockets = coolerSocketsFromText(block.name);
    const clash = cpu.socket ? coolerBrandClash(block.name, cpu.socket.value) : null;
    if (!cpu.socket) out.push({ key, status: "unknown", title: "Water block fit not checked", detail: "The data has no socket for the CPU.", ids: [block.id, cpu.id] });
    else if (sockets.includes(cpu.socket.value)) out.push({ key, status: "ok", title: "Water block name lists the CPU socket", detail: "The block's name mentions " + cpu.socket.value + ".", ids: [block.id, cpu.id] });
    else if (sockets.length) out.push({ key, status: "check", title: "Water block name doesn't list the CPU socket", detail: "The block's name mentions " + sockets.join(", ") + ". The CPU is " + cpu.socket.value + ".", ids: [block.id, cpu.id] });
    else if (clash) out.push({ key, status: "check", title: "Water block name is for the other CPU brand", detail: "The block's name says " + clash + ". The CPU is " + cpu.socket.value + ".", ids: [block.id, cpu.id] });
    else out.push({ key, status: "unknown", title: "Water block fit not checked", detail: "The block's name doesn't list sockets" + (/\bAMD\b/i.test(block.name) ? " (it says AMD)" : /\bINTEL\b/i.test(block.name) ? " (it says Intel)" : "") + ".", ids: [block.id, cpu.id] });
  }

  const tubes = of("tubing").map((p) => ({ p, s: tubeSpec(p.item.name) }));
  const fits = of("fitting").map((p) => ({ p, s: tubeSpec(p.item.name) }));
  if (tubes.length && fits.length) {
    const key = "loop-tube";
    const tid = [...tubes, ...fits].map((t) => t.p.item.id);
    let bad: string | null = null;
    let known = true;
    for (const t of tubes) {
      for (const f of fits) {
        if (!t.s || !f.s || t.s.od == null || f.s.od == null) {
          known = false;
          continue;
        }
        if ((t.s.type && f.s.type && t.s.type !== f.s.type) || t.s.od !== f.s.od || (t.s.id != null && f.s.id != null && t.s.id !== f.s.id)) bad = shortName(t.p.item) + " and " + shortName(f.p.item);
      }
    }
    const say = (s: TubeSpec | null) => (s ? [s.type ?? "", s.id ? s.id + "mm ID" : "", s.od ? s.od + "mm OD" : ""].filter(Boolean).join(" ") : "no size");
    if (bad) out.push({ key, status: "check", title: "Fittings and tubing sizes don't match", detail: "By name: " + bad + " give different sizes.", ids: tid });
    else if (known) out.push({ key, status: "ok", title: "Fittings and tubing sizes match", detail: "Tubing " + say(tubes[0].s) + ", fittings " + say(fits[0].s) + ", read from the names.", ids: tid });
    else out.push({ key, status: "unknown", title: "Fitting and tube sizes not checked", detail: "A tube or fitting name doesn't give its size.", ids: tid });
  }

  if (tubes.length) {
    const lens = tubes.map((t) => ({ t, len: tubeLengthMm(t.p.item.name) }));
    const total = lens.reduce((n, x) => n + (x.len ?? 0) * x.t.p.qty, 0);
    const tid = tubes.map((t) => t.p.item.id);
    if (lens.some((x) => x.len == null)) out.push({ key: "loop-length", status: "unknown", title: "Tubing length not checked", detail: "A tubing name doesn't give its length.", ids: tid });
    else if (total >= LOOP_TUBE_MM) out.push({ key: "loop-length", status: "ok", title: "Enough tubing", detail: total / 1000 + " m of tubing by the listing lengths. This store's rule for a loop is at least " + LOOP_TUBE_MM / 1000 + " m.", ids: tid });
    else out.push({ key: "loop-length", status: "check", title: "May be short on tubing", detail: total / 1000 + " m of tubing by the listing lengths. This store's rule for a loop is at least " + LOOP_TUBE_MM / 1000 + " m.", ids: tid });
  }

  const ported = loop.filter((p) => ["cpu-block", "gpu-block", "block", "pump-res", "pump", "reservoir", "radiator"].includes(loopRole(p.item)!));
  const ports = ported.reduce((n, p) => n + 2 * p.qty, 0);
  const fittingsHave = of("fitting").reduce((n, p) => n + p.qty * fittingCount(p.item.name), 0);
  if (ports && fittingsHave) {
    out.push(
      fittingsHave >= ports
        ? { key: "loop-ports", status: "ok", title: "Enough fittings for the loop", detail: fittingsHave + " fittings for " + ports + " ports, counting two per block, pump and reservoir, and radiator.", ids }
        : { key: "loop-ports", status: "check", title: "May be short on fittings", detail: fittingsHave + " fittings for " + ports + " ports, counting two per block, pump and reservoir, and radiator.", ids },
    );
  }

  for (const r of of("radiator")) {
    const spec = radiatorSpec(r.item.name);
    const key = "loop-fans:" + r.item.id;
    if (!spec.fans || !spec.fanMm) {
      out.push({ key, status: "unknown", title: "Radiator fans not checked", detail: "The radiator's name doesn't say how many fans it takes.", ids: [r.item.id] });
      continue;
    }
    const fans = picked.filter((p) => p.item.slot === "fans" && fanSpec(p.item.name).mm === spec.fanMm && fanSpec(p.item.name).single);
    const count = fans.reduce((n, p) => n + p.qty, 0);
    const need = spec.fans * r.qty;
    out.push(
      count >= need
        ? { key, status: "ok", title: "Radiator fans match", detail: "The radiator's name says " + spec.fans + " x " + spec.fanMm + "mm. The build has " + count + " single " + spec.fanMm + "mm fans.", ids: [r.item.id, ...fans.map((p) => p.item.id)] }
        : { key, status: "check", title: "Radiator needs fans", detail: "The radiator's name says " + spec.fans + " x " + spec.fanMm + "mm. The build has " + count + " single " + spec.fanMm + "mm fans.", ids: [r.item.id, ...fans.map((p) => p.item.id)] },
    );
    if (box) {
      const caseRad = box.name.toUpperCase().match(/\b(\d{3})\s?MM\s?(?:RADIATOR|RAD)\b/);
      const fitsCase = caseRad && spec.mm && Number(caseRad[1]) >= spec.mm;
      out.push(
        fitsCase
          ? { key: "loop-case:" + r.item.id, status: "ok", title: "Case name lists the radiator size", detail: "The case's name mentions a " + caseRad![1] + "mm radiator.", ids: [r.item.id, box.id] }
          : { key: "loop-case:" + r.item.id, status: "unknown", title: "Radiator fit in the case not checked", detail: "The data has no radiator mounts for the case.", ids: [r.item.id, box.id] },
      );
    }
  }

  const gblock = of("gpu-block")[0]?.item;
  if (gblock && gpu) {
    const key = "loop-gpu:" + gblock.id + ":" + gpu.id;
    const nums = [...gblock.name.matchAll(/(?<!\d)(\d{4})(?!\d)/g)].map((m) => m[1]);
    const mine = gpu.name.match(/(?<!\d)(\d{4})(?!\d)/)?.[1];
    if (nums.length && mine && !nums.includes(mine)) out.push({ key, status: "check", title: "GPU block name is for another card", detail: "The block's name mentions " + nums.join(", ") + ". The card is a " + mine + ".", ids: [gblock.id, gpu.id] });
    else out.push({ key, status: "unknown", title: "GPU block fit not checked", detail: "The data doesn't say which board versions the block fits.", ids: [gblock.id, gpu.id] });
  }
  return out;
}
