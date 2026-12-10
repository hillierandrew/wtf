// Easy mode and AI builds for store 2222. Pure logic over the builder's items, so node --test can run it.
// Everything is ranked with facts already on the site: shelf prices, the compatibility checks in pc-build.ts,
// and the site's own Power score (Scoring v2, an estimate from the product name, not a lab test).

import { addPart, checkBuild, CORE, missingSlots, SLOT_BY_ID, totals, type BItem, type Check, type Line, type SlotId, type Status } from "./pc-build.ts";

/** The order Easy mode walks through. */
export const STEPS: SlotId[] = ["cpu", "motherboard", "cooler", "memory", "gpu", "storage", "psu", "case"];

export const STEP_WORDS: Record<string, { title: string; say: string }> = {
  cpu: { title: "Processor (CPU)", say: "The brain. Pick this first. Everything else is matched to it." },
  motherboard: { title: "Motherboard", say: "The big board everything plugs into. It has to match the processor." },
  cooler: { title: "CPU cooler", say: "Keeps the processor cool." },
  memory: { title: "Memory (RAM)", say: "Short-term memory. It has to match the motherboard." },
  gpu: { title: "Graphics card", say: "Draws the picture on the screen." },
  storage: { title: "Storage (SSD)", say: "Where your files and games are kept." },
  psu: { title: "Power supply", say: "Powers everything. It's sized to the graphics card." },
  case: { title: "Case", say: "The box it all goes in. It has to fit the motherboard." },
};

/** Products Easy mode and AI builds will suggest: new, priced, not a combo, and with the facts the checks need. */
export function easyOk(item: BItem): boolean {
  if (item.open || item.missingPrice || item.fromPrice || item.includes.length) return false;
  switch (item.slot) {
    case "cpu":
      return Boolean(item.socket) && item.power != null;
    case "motherboard":
      return Boolean(item.socket && item.ram && item.boardForm);
    case "cooler":
      return /COOLER|\bAIO\b/i.test(item.name);
    case "memory":
      return !item.sodimm && Boolean(item.ram) && item.gb != null;
    case "gpu":
      return item.power != null && item.psuMin != null;
    case "storage":
      return item.cat === "ssd" && item.kind.toLowerCase() === "internal" && item.gb != null;
    case "psu":
      return item.watts != null;
    case "case":
      return item.kind.toLowerCase() !== "other";
    default:
      return true;
  }
}

/**
 * Which coolers suit a CPU. A strong CPU (site Power score 60 or more) gets a liquid (AIO) cooler; others get any
 * cooler except a stock box cooler (a name with "Wraith"), which is only for the cheapest chips that ship with one.
 */
export const STRONG_CPU = 60;
export const isTower = (c: BItem) => /^(mid|full)/i.test(c.kind);
export function coolerSuits(cooler: BItem, cpu: BItem | undefined): boolean {
  if (/Wraith/i.test(cooler.name)) return false;
  if ((cpu?.power ?? 0) >= STRONG_CPU) return /\bAIO\b|Liquid/i.test(cooler.name);
  return true;
}

export type Fit = { worst: Status | null; ok: Check[]; unknown: number; problem: Check | null };

/** What picking this item would do: which checks it passes, and the worst problem if any. */
export function fitOf(base: Line[], item: BItem, byId: Map<string, BItem>): Fit {
  const checks = checkBuild(addPart(base, item, byId), byId).filter((c) => c.ids.includes(item.id));
  const ok = checks.filter((c) => c.status === "ok");
  const problem = checks.find((c) => c.status === "conflict") ?? checks.find((c) => c.status === "check") ?? null;
  return { worst: problem ? problem.status : ok.length ? "ok" : checks.length ? "unknown" : null, ok, unknown: checks.filter((c) => c.status === "unknown").length, problem };
}

export type Pick = { item: BItem; label: "Best match" | "Cheapest that fits" | "Most power" | "Most space"; why: string };
export type Rec = { picks: Pick[]; fits: BItem[]; hidden: number; fit: Map<string, Fit> };

function money(n: number) {
  return n.toLocaleString("en-CA", { style: "currency", currency: "CAD" });
}

/** The build without this slot's current part, so a single slot can be re-picked. */
export function baseFor(slot: SlotId, lines: Line[], byId: Map<string, BItem>): Line[] {
  const multi = SLOT_BY_ID.get(slot)?.multi;
  return multi ? lines : lines.filter((line) => byId.get(line.id)?.slot !== slot);
}

/**
 * Recommendations for one slot. Only easyOk products that cause no Conflict and no Double-check are offered.
 * Best match = passes the most checks with what's picked, then the best value
 * (CPU and GPU: price per site Power point; memory: cheapest 32 GB, else 16 GB; storage: cheapest 1 TB+;
 * power supply: cheapest at the site's comfortable size for the card; others: cheapest).
 */
export function recommend(slot: SlotId, lines: Line[], items: BItem[], byId: Map<string, BItem>): Rec {
  const base = baseFor(slot, lines, byId);
  const fit = new Map<string, Fit>();
  const fits: BItem[] = [];
  let hidden = 0;
  for (const item of items) {
    if (item.slot !== slot || !easyOk(item)) continue;
    const f = fitOf(base, item, byId);
    fit.set(item.id, f);
    if (f.problem) hidden += 1;
    else fits.push(item);
  }
  const gpu = base.map((l) => byId.get(l.id)).find((i) => i?.slot === "gpu");
  const value = (item: BItem) => (item.power ? item.price / item.power : item.price);
  const byPrice = (a: BItem, b: BItem) => a.price - b.price || a.name.localeCompare(b.name);
  fits.sort((a, b) => (fit.get(b.id)!.ok.length - fit.get(a.id)!.ok.length) || byPrice(a, b));
  const picks: Pick[] = [];
  const add = (item: BItem | undefined, label: Pick["label"], why: string) => {
    if (item && !picks.some((p) => p.item.id === item.id)) picks.push({ item, label, why });
  };
  if (fits.length) {
    const topOk = fit.get(fits[0].id)!.ok.length;
    let pool = fits.filter((i) => fit.get(i.id)!.ok.length === topOk);
    let reason = "";
    if (slot === "memory") {
      const big = pool.filter((i) => (i.gb ?? 0) >= 32);
      pool = big.length ? big : pool.filter((i) => (i.gb ?? 0) >= 16).length ? pool.filter((i) => (i.gb ?? 0) >= 16) : pool;
      reason = "The cheapest " + (pool[0]?.gb ?? "") + " GB kit that fits.";
    } else if (slot === "storage") {
      const big = pool.filter((i) => (i.gb ?? 0) >= 1000);
      pool = big.length ? big : pool;
      reason = big.length ? "The cheapest 1 TB or bigger SSD." : "The cheapest SSD.";
    } else if (slot === "psu" && gpu?.psuComfortable) {
      const roomy = pool.filter((i) => (i.watts ?? 0) >= gpu.psuComfortable!);
      pool = roomy.length ? roomy : pool;
      reason = roomy.length ? "The cheapest one at the site's comfortable size (" + gpu.psuComfortable + "W) for your card." : "The cheapest one that meets the minimum.";
    } else if (slot === "case") {
      const towers = pool.filter(isTower);
      pool = towers.length ? towers : pool;
      reason = towers.length ? "The cheapest tower case that lists your motherboard size. A tower leaves the most room, since the data has no part sizes." : "The cheapest one that passes the checks.";
    } else if (slot === "cooler") {
      const cpu = base.map((l) => byId.get(l.id)).find((i) => i?.slot === "cpu");
      const suit = pool.filter((i) => coolerSuits(i, cpu));
      pool = suit.length ? suit : pool;
      reason = suit.length && (cpu?.power ?? 0) >= STRONG_CPU ? "A liquid (AIO) cooler, because your processor is a strong one (site Power score " + cpu!.power + ")." : "The cheapest one that passes the checks.";
    } else if (slot === "cpu" || slot === "gpu") {
      reason = "The most site Power score for the money.";
    } else {
      reason = "The cheapest one that passes the checks.";
    }
    const best = pool.slice().sort((a, b) => (slot === "cpu" || slot === "gpu" ? value(a) - value(b) : 0) || byPrice(a, b))[0];
    const okWhy = fit.get(best.id)!.ok.map((c) => c.title).join(". ");
    add(best, "Best match", (okWhy ? okWhy + ". " : "") + reason);
    const cpuNow = base.map((l) => byId.get(l.id)).find((i) => i?.slot === "cpu");
    const cheapPool = slot === "cooler" && fits.some((i) => coolerSuits(i, cpuNow)) ? fits.filter((i) => coolerSuits(i, cpuNow)) : fits;
    const cheapest = cheapPool.slice().sort(byPrice)[0];
    add(cheapest, "Cheapest that fits", money(cheapest.price) + ", the lowest price that fits what you picked.");
    if (slot === "cpu" || slot === "gpu") {
      const strong = fits.slice().sort((a, b) => (b.power ?? 0) - (a.power ?? 0) || byPrice(a, b))[0];
      add(strong, "Most power", "The highest site Power score (" + strong.power + ") that fits.");
    }
    if (slot === "memory" || slot === "storage") {
      const roomy = fits.slice().sort((a, b) => (b.gb ?? 0) - (a.gb ?? 0) || byPrice(a, b))[0];
      add(roomy, "Most space", (roomy.gb! >= 1000 ? roomy.gb! / 1000 + " TB" : roomy.gb + " GB") + ", the most that fits.");
    }
  }
  return { picks, fits, hidden, fit };
}

/** The next Easy step: the first core slot that isn't picked or covered. Null when the build is complete. */
export function nextStep(lines: Line[], byId: Map<string, BItem>): SlotId | null {
  const missing = new Set(missingSlots(lines, byId).map((m) => m.slot));
  return STEPS.find((slot) => missing.has(slot)) ?? null;
}

/** How many Easy steps are done (picked, or covered by a combo or by a CPU that comes with a cooler). */
export function progress(lines: Line[], byId: Map<string, BItem>): { done: number; total: number } {
  if (lines.some((l) => byId.get(l.id)?.slot === "desktop")) return { done: STEPS.length, total: STEPS.length };
  const missing = new Set(missingSlots(lines, byId).map((m) => m.slot));
  return { done: STEPS.filter((s) => !missing.has(s)).length, total: STEPS.length };
}

// ---------- AI builds ----------

export type AiBuild = {
  id: string;
  title: string;
  platform: "AMD" | "Intel";
  socket: string;
  gpuModel: string;
  lines: Line[];
  total: number;
  score: number;
  okChecks: number;
  unknownChecks: number;
  fullyChecked: boolean;
  checks: Check[];
};

/** A card's model from its name, like "RTX 5070 Ti 16GB" or "RX 9070 XT". VRAM is kept when the name gives it. */
export function gpuModel(name: string, vram: number | null): string {
  const n = name.toUpperCase().replace(/\s+/g, " ");
  const rtx = n.match(/\b(RTX|GTX|GT) ?(\d{3,4})(?: ?(TI SUPER|TI|SUPER))?\b/);
  const rx = n.match(/\bRX ?(\d{4})(?: ?(XTX|XT|GRE))?\b/);
  const arc = n.match(/\bARC (?:PRO )?([AB]\d{2,3})\b/);
  let model = rtx ? rtx[1] + " " + rtx[2] + (rtx[3] ? " " + (rtx[3] === "TI" ? "Ti" : rtx[3] === "TI SUPER" ? "Ti Super" : "Super") : "") : rx ? "RX " + rx[1] + (rx[2] ? " " + rx[2] : "") : arc ? "Arc " + arc[1] : "";
  if (!model) return "";
  const gb = vram ?? (n.match(/\b(\d{1,2}) ?G(?:B)?\b/) ? Number(n.match(/\b(\d{1,2}) ?G(?:B)?\b/)![1]) : null);
  if (gb && gb >= 4 && gb <= 32) model += " " + gb + "GB";
  return model;
}

export function cpuModel(name: string): string {
  const n = name.replace(/\s+/g, " ");
  const m = n.match(/Ryzen \d \d{4}[A-Z0-9]*/i) ?? n.match(/Core Ultra \d \d{3}[A-Z]*(?: Plus)?/i) ?? n.match(/Core i\d-\d{4,5}[A-Z]*/i);
  return m ? m[0] : n.split(" ").slice(0, 4).join(" ");
}

function platformOf(socket: string): "AMD" | "Intel" {
  return socket.startsWith("AM") ? "AMD" : "Intel";
}

const cheapestBy = (list: BItem[]) => list.slice().sort((a, b) => a.price - b.price || a.name.localeCompare(b.name))[0];

/** Fill the rest of a build around a CPU and a card with the cheapest parts that pass every check they can. */
export function assemble(cpu: BItem, gpu: BItem, pool: BItem[], byId: Map<string, BItem>, opts: { verifiedCooler?: boolean } = {}): Line[] | null {
  const of = (slot: SlotId) => pool.filter((i) => i.slot === slot);
  // Towers only: the data has no part sizes, so a full-size case leaves the most room for the card and cooler.
  const cases = of("case").filter(isTower);
  const board = cheapestBy(of("motherboard").filter((b) => b.socket!.value === cpu.socket!.value && cases.some((c) => c.caseForms.includes(b.boardForm!.value))));
  if (!board) return null;
  const mems = of("memory").filter((m) => m.ram!.value === board.ram!.value);
  const wantGb = (gpu.power ?? 0) >= 35 ? 32 : 16;
  const memory = cheapestBy(mems.filter((m) => (m.gb ?? 0) >= wantGb)) ?? cheapestBy(mems.filter((m) => (m.gb ?? 0) >= 16));
  if (!memory) return null;
  const ssds = of("storage");
  const storage = cheapestBy(ssds.filter((d) => (d.gb ?? 0) >= 1000)) ?? cheapestBy(ssds.filter((d) => (d.gb ?? 0) >= 500));
  if (!storage) return null;
  let cooler: BItem | undefined;
  if (!cpu.coolerIncluded) {
    const coolers = of("cooler").filter((c) => coolerSuits(c, cpu) && !checkBuild(addPart(addPart([], cpu, byId), c, byId), byId).some((k) => k.status === "conflict" || k.status === "check"));
    cooler = cheapestBy(coolers.filter((c) => c.coolerSockets.includes(cpu.socket!.value)));
    if (!cooler && !opts.verifiedCooler) cooler = cheapestBy(coolers.filter((c) => !c.coolerSockets.length));
    if (!cooler) return null;
  }
  const psu = cheapestBy(of("psu").filter((p) => (p.watts ?? 0) >= (gpu.psuComfortable ?? Infinity)));
  if (!psu) return null;
  const box = cheapestBy(cases.filter((c) => c.caseForms.includes(board.boardForm!.value)));
  if (!box) return null;
  let lines: Line[] = [];
  for (const item of [cpu, board, cooler, memory, gpu, storage, psu, box]) if (item) lines = addPart(lines, item, byId);
  return lines;
}

/** Problems that keep a build off the AI page: any Conflict or Double-check, or a missing core part. */
export function buildProblems(lines: Line[], byId: Map<string, BItem>): string[] {
  const out: string[] = [];
  for (const c of checkBuild(lines, byId)) if (c.status === "conflict" || c.status === "check") out.push(c.status + ": " + c.title);
  for (const m of missingSlots(lines, byId)) out.push("missing: " + m.slot);
  for (const line of lines) {
    const item = byId.get(line.id);
    if (!item) out.push("unknown part " + line.id);
    else if (CORE.includes(item.slot) && !easyOk(item)) out.push("not a suggestable part: " + item.name);
  }
  if (lines.some((l) => byId.get(l.id)?.includes.length)) out.push("uses a combo listing");
  return out;
}

/**
 * Every AI build the shelf supports. For each graphics card model (cheapest new listing of it), one build per CPU socket
 * on the shelf (AM4, AM5, LGA1700, LGA1851): the CPU whose site Power score is closest to the card's, no dearer than
 * the card, then the cheapest parts that pass the checks. If none of those has every check verified, one more build
 * tries a CPU whose cooler fit the data can confirm. Repeats of the same CPU and card, and any build with a problem,
 * are dropped.
 */
export function makeAiBuilds(items: BItem[], byId: Map<string, BItem>, score: (parts: BItem[]) => number): AiBuild[] {
  const pool = items.filter(easyOk);
  const cpus = pool.filter((i) => i.slot === "cpu");
  // One group per card model and site Power score, so "RTX 5060 Ti 8GB" and "16GB" (scored differently) stay apart
  // while listings of the same card that only differ in how the name is written are merged. Cheapest listing wins.
  const groups = new Map<string, { base: string; gpu: BItem }>();
  for (const g of pool.filter((i) => i.slot === "gpu")) {
    const base = gpuModel(g.name, null).replace(/ \d+GB$/, "");
    if (!base) continue;
    const key = base + "|" + g.power;
    const have = groups.get(key);
    if (!have || g.price < have.gpu.price) groups.set(key, { base, gpu: g });
  }
  const bases = new Map<string, number>();
  for (const { base } of groups.values()) bases.set(base, (bases.get(base) ?? 0) + 1);
  const models = new Map<string, BItem>();
  for (const { base, gpu } of groups.values()) {
    const label = (bases.get(base) ?? 0) > 1 ? gpuModel(gpu.name, (gpu as BItem & { vram?: number | null }).vram ?? null) : base;
    models.set(label, gpu);
  }
  const out: AiBuild[] = [];
  const pairs = new Set<string>();
  const sets = new Set<string>();
  const tryCpu = (gpu: BItem, list: BItem[], opts: { verifiedCooler?: boolean }) => {
    const sorted = list.slice().sort((a, b) => Math.abs((a.power ?? 0) - (gpu.power ?? 0)) - Math.abs((b.power ?? 0) - (gpu.power ?? 0)) || a.price - b.price);
    for (const cpu of sorted) {
      const lines = assemble(cpu, gpu, pool, byId, opts);
      if (lines && !buildProblems(lines, byId).length) return { cpu, lines };
    }
    return null;
  };
  const push = (model: string, gpu: BItem, found: { cpu: BItem; lines: Line[] } | null, tag: string) => {
    if (!found) return null;
    const pair = found.cpu.id + "|" + gpu.id;
    const set = found.lines.map((l) => l.id).sort().join(",");
    if (pairs.has(pair) || sets.has(set)) return null;
    pairs.add(pair);
    sets.add(set);
    const checks = checkBuild(found.lines, byId);
    const okChecks = checks.filter((c) => c.status === "ok").length;
    const unknownChecks = checks.filter((c) => c.status === "unknown").length;
    const build: AiBuild = {
      id: ("ai-" + model + "-" + tag).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: model + " + " + cpuModel(found.cpu.name),
      platform: platformOf(found.cpu.socket!.value),
      socket: found.cpu.socket!.value,
      gpuModel: model,
      lines: found.lines,
      total: totals(found.lines, byId).total,
      score: score(found.lines.map((l) => byId.get(l.id)!)),
      okChecks,
      unknownChecks,
      fullyChecked: unknownChecks === 0,
      checks,
    };
    out.push(build);
    return build;
  };
  const sockets = [...new Set(cpus.map((c) => c.socket!.value))].sort();
  for (const [model, gpu] of models) {
    // A CPU that costs more than the card is left out, so a small card isn't paired with a top processor.
    const fair = cpus.filter((c) => c.price <= gpu.price);
    const made = sockets.map((socket) => push(model, gpu, tryCpu(gpu, fair.filter((c) => c.socket!.value === socket), {}), socket));
    if (!made.some((b) => b?.fullyChecked)) push(model, gpu, tryCpu(gpu, fair, { verifiedCooler: true }), "checked");
  }
  return out.sort((a, b) => a.total - b.total);
}

export type Band = { id: string; label: string; test: (total: number) => boolean };
export const BUDGETS: Band[] = [
  { id: "all", label: "Any price", test: () => true },
  { id: "u1500", label: "Under $1,500", test: (t) => t < 1500 },
  { id: "u2500", label: "$1,500 to $2,500", test: (t) => t >= 1500 && t < 2500 },
  { id: "u4000", label: "$2,500 to $4,000", test: (t) => t >= 2500 && t < 4000 },
  { id: "top", label: "$4,000 and up", test: (t) => t >= 4000 },
];

/** Plain words for the site's own rank bands (Brown/Bronze, Silver, Gold, Crystal). */
export const POWER_WORDS: { id: string; label: string; ranks: string[] }[] = [
  { id: "all", label: "Any power", ranks: [] },
  { id: "basic", label: "Basic (Brown, Bronze)", ranks: ["Brown", "Bronze"] },
  { id: "good", label: "Good (Silver)", ranks: ["Silver"] },
  { id: "great", label: "Great (Gold)", ranks: ["Gold"] },
  { id: "best", label: "Best (Crystal)", ranks: ["Crystal"] },
];

export function rankName(score: number): "Crystal" | "Gold" | "Silver" | "Bronze" | "Brown" {
  const n = Math.max(0, Math.min(100, Math.round(score)));
  return n >= 90 ? "Crystal" : n >= 75 ? "Gold" : n >= 55 ? "Silver" : n >= 35 ? "Bronze" : "Brown";
}
