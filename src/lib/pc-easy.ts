// Easy mode and AI builds for store 2222. Pure logic over the builder's items, so node --test can run it.
// Everything is ranked with facts already on the site: shelf prices, the compatibility checks in pc-build.ts,
// and the site's own Power score (Scoring v2, an estimate from the product name, not a lab test).

import { addPart, checkBuild, coolerBrandClash, LOOP_TUBE_MM, tubeLengthMm, coolerSocketsFromText, CORE, fanSpec, fittingCount, loopRole, missingSlots, radiatorSpec, SLOT_BY_ID, totals, tubeSpec, type BItem, type Check, type Line, type LoopRole, type SlotId, type Status } from "./pc-build.ts";
import { gameSplit, PLAY_GAMES } from "./games.ts";

export { PLAY_GAMES };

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
      // A whole cooler, not a fan module, bracket, kit or other add-on that sits on the cooling shelf.
      return /COOLER|\bAIO\b/i.test(item.name) && !/\bMODULE\b|BRACKET|MOUNTING|UPGRADE|REPLACEMENT|\bCAP\b|CABLE|\bHUB\b|\bKIT\b/i.test(item.name);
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
  /** standard = card and processor matched by Power score; loop = custom water loop; quiet = parts named quiet; creator = 64 GB + 2 TB. */
  variant: "standard" | "loop" | "quiet" | "creator";
  /** Games the site's own 1080p table (games.ts) says this card and memory run, and ones it runs on low settings. */
  games: string[];
  gamesLow: string[];
  note: string;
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
export function assemble(cpu: BItem, gpu: BItem, pool: BItem[], byId: Map<string, BItem>, opts: { verifiedCooler?: boolean; quiet?: boolean } = {}): Line[] | null {
  // Quiet: the case, cooler and power supply must be ones whose own names say silent, quiet or low noise.
  const QUIET_SLOTS: SlotId[] = ["case", "cooler", "psu"];
  const of = (slot: SlotId) => pool.filter((i) => i.slot === slot && (!opts.quiet || !QUIET_SLOTS.includes(slot) || quietByName(i.name)));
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
  // A quiet build always gets a quiet-named cooler, even when the processor ships with a box cooler.
  if (!cpu.coolerIncluded || opts.quiet) {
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
  const tryCpu = (gpu: BItem, list: BItem[], opts: { verifiedCooler?: boolean; quiet?: boolean }) => {
    const sorted = list.slice().sort((a, b) => Math.abs((a.power ?? 0) - (gpu.power ?? 0)) - Math.abs((b.power ?? 0) - (gpu.power ?? 0)) || a.price - b.price);
    for (const cpu of sorted) {
      const lines = assemble(cpu, gpu, pool, byId, opts);
      if (lines && !buildProblems(lines, byId).length) return { cpu, lines };
    }
    return null;
  };
  const push = (model: string, gpu: BItem, found: { cpu: BItem; lines: Line[] } | null, tag: string, variant: AiBuild["variant"] = "standard") => {
    if (!found) return null;
    const pair = found.cpu.id + "|" + gpu.id;
    const set = found.lines.map((l) => l.id + "x" + l.qty).sort().join(",");
    if ((variant === "standard" && pairs.has(pair)) || sets.has(set)) return null;
    if (buildProblems(found.lines, byId).length) return null;
    if (variant === "standard") pairs.add(pair);
    sets.add(set);
    const games = buildGames(found.lines, byId);
    const prefix = variant === "loop" ? "Custom loop: " : variant === "quiet" ? "Quiet build: " : variant === "creator" ? "Creator: " : "";
    const checks = checkBuild(found.lines, byId);
    const okChecks = checks.filter((c) => c.status === "ok").length;
    const unknownChecks = checks.filter((c) => c.status === "unknown").length;
    const build: AiBuild = {
      id: ("ai-" + (variant === "standard" ? "" : variant + "-") + model + "-" + tag).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: prefix + model + " + " + cpuModel(found.cpu.name),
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
      variant,
      games: games.yes,
      gamesLow: games.low,
      note:
        variant === "loop"
          ? "Custom water loop instead of a cooler: CPU block, pump and reservoir, radiator with its fans, fittings, tubing and coolant, all from the cooling shelf."
          : variant === "quiet"
            ? "Case, CPU cooler and power supply are ones whose own names say Silent, Quiet or Low-Noise. The data has no decibel numbers, so this is not a measured noise level."
            : variant === "creator"
              ? "Same computer with 64 GB or more memory and 2 TB or more of storage, for big projects."
              : "",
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
  const standard = out.slice();
  const cpuOf = (b: AiBuild) => byId.get(b.lines.find((l) => byId.get(l.id)?.slot === "cpu")!.id)!;
  const gpuOf = (b: AiBuild) => byId.get(b.lines.find((l) => byId.get(l.id)?.slot === "gpu")!.id)!;
  // Custom loops: the three highest-scoring builds on each socket get a loop version.
  for (const socket of sockets) {
    const top = standard.filter((b) => b.socket === socket).sort((a, b) => b.score - a.score || a.total - b.total).slice(0, 3);
    for (const b of top) {
      const lines = withLoop(b.lines, pool, byId);
      if (lines) push(b.gpuModel, gpuOf(b), { cpu: cpuOf(b), lines }, socket, "loop");
    }
  }
  // Quiet: for a light, a middle and a strong card, one build on each platform with quiet-named case, cooler and PSU.
  const ranked = [...models.entries()].sort((a, b) => (a[1].power ?? 0) - (b[1].power ?? 0));
  for (const target of [40, 60, 80]) {
    const near = ranked.slice().sort((a, b) => Math.abs((a[1].power ?? 0) - target) - Math.abs((b[1].power ?? 0) - target)).slice(0, 4);
    for (const amdSide of [true, false]) {
      for (const [model, gpu] of near) {
        const list = cpus.filter((c) => c.price <= gpu.price && c.socket!.value.startsWith("AM") === amdSide);
        if (push(model, gpu, tryCpu(gpu, list, { quiet: true }), (amdSide ? "amd" : "intel") + "-" + target, "quiet")) break;
      }
    }
  }
  // Creator: builds with a card scored 60 or more get a 64 GB + 2 TB version.
  for (const b of standard) {
    if ((gpuOf(b).power ?? 0) < 60) continue;
    const lines = withMoreRoom(b.lines, pool, byId);
    if (lines) push(b.gpuModel, gpuOf(b), { cpu: cpuOf(b), lines }, b.socket, "creator");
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


// ---------- Build styles: custom loop, quiet, creator ----------

/** Words in a product's own name that say it is made to be quiet. The brand "be quiet!" alone doesn't count. */
export const QUIET_WORDS = /\b(silent|quiet|low[- ]?noise|fanless|passive|zero ?rpm|noiseless|whisper|silence)\b/i;
export function quietByName(name: string): boolean {
  return QUIET_WORDS.test(name.replace(/be quiet!?/gi, ""));
}

const PACK_FREE = (i: BItem) => !i.open && !i.missingPrice && !i.fromPrice && !i.includes.length;

/** Swap the cooler for a custom loop built from the cooling shelf. Null when the shelf can't make a full loop that passes the checks. */
export function withLoop(lines: Line[], pool: BItem[], byId: Map<string, BItem>): Line[] | null {
  const items = lines.map((l) => byId.get(l.id)!);
  const cpu = items.find((i) => i.slot === "cpu");
  if (!cpu?.socket) return null;
  const parts = pool.filter((i) => PACK_FREE(i) && i.slot === "cooling-parts");
  const role = (r: LoopRole) => parts.filter((i) => loopRole(i) === r);
  const amd = cpu.socket.value.startsWith("AM");
  const blocks = role("cpu-block");
  const block =
    cheapestBy(blocks.filter((b) => coolerSocketsFromText(b.name).includes(cpu.socket!.value))) ??
    cheapestBy(blocks.filter((b) => !coolerSocketsFromText(b.name).length && !coolerBrandClash(b.name, cpu.socket!.value) && (amd ? /\bAMD\b/i : /\bINTEL\b/i).test(b.name)));
  const pump = cheapestBy(role("pump-res"));
  const wantMm = (cpu.power ?? 0) >= STRONG_CPU ? 360 : 240;
  const rads = role("radiator").filter((r) => radiatorSpec(r.name).fans && radiatorSpec(r.name).fanMm);
  const rad = cheapestBy(rads.filter((r) => radiatorSpec(r.name).mm === wantMm)) ?? cheapestBy(rads);
  const coolant = cheapestBy(role("coolant"));
  if (!block || !pump || !rad || !coolant) return null;
  const spec = radiatorSpec(rad.name);
  const fan = cheapestBy(pool.filter((i) => PACK_FREE(i) && i.slot === "fans" && fanSpec(i.name).single && fanSpec(i.name).mm === spec.fanMm));
  if (!fan) return null;
  const ports = 2 * 3;
  let best: { tube: BItem; fit: BItem; fitQty: number; tubeQty: number; cost: number } | null = null;
  for (const tube of role("tubing")) {
    const t = tubeSpec(tube.name);
    const len = tubeLengthMm(tube.name);
    if (!t || t.od == null || !len) continue;
    const tubeQty = Math.ceil(LOOP_TUBE_MM / len);
    for (const fit of role("fitting")) {
      const f = tubeSpec(fit.name);
      if (!f || f.od == null || f.od !== t.od || (t.type && f.type && t.type !== f.type) || (t.id != null && f.id != null && t.id !== f.id)) continue;
      const fitQty = Math.ceil(ports / fittingCount(fit.name));
      const cost = tube.price * tubeQty + fit.price * fitQty;
      if (!best || cost < best.cost) best = { tube, fit, fitQty, tubeQty, cost };
    }
  }
  if (!best) return null;
  const out: Line[] = lines.filter((l) => byId.get(l.id)?.slot !== "cooler").map((l) => ({ ...l }));
  out.push({ id: block.id, qty: 1 }, { id: pump.id, qty: 1 }, { id: rad.id, qty: 1 }, { id: best.fit.id, qty: best.fitQty }, { id: best.tube.id, qty: best.tubeQty }, { id: coolant.id, qty: 1 }, { id: fan.id, qty: spec.fans! });
  return out;
}

/** Build a creator version: 64 GB or more memory and 2 TB or more of SSD, the cheapest that still pass the checks. */
export function withMoreRoom(lines: Line[], pool: BItem[], byId: Map<string, BItem>): Line[] | null {
  const items = lines.map((l) => byId.get(l.id)!);
  const board = items.find((i) => i.slot === "motherboard");
  if (!board?.ram) return null;
  const mem = cheapestBy(pool.filter((i) => i.slot === "memory" && easyOk(i) && i.ram?.value === board.ram!.value && (i.gb ?? 0) >= 64));
  const ssd = cheapestBy(pool.filter((i) => i.slot === "storage" && easyOk(i) && (i.gb ?? 0) >= 2000));
  if (!mem || !ssd) return null;
  return lines.map((l) => {
    const slot = byId.get(l.id)?.slot;
    return slot === "memory" ? { id: mem.id, qty: 1 } : slot === "storage" ? { id: ssd.id, qty: 1 } : { ...l };
  });
}

/** Game tags from the site's own game table (games.ts): the 1080p store estimate for the build's card and memory. */
export function buildGames(lines: Line[], byId: Map<string, BItem>): { yes: string[]; low: string[] } {
  const items = lines.map((l) => ({ item: byId.get(l.id)!, qty: l.qty }));
  const gpu = items.find((p) => p.item.slot === "gpu")?.item;
  const gb = items.filter((p) => p.item.slot === "memory").reduce((n, p) => n + (p.item.gb ?? 0) * p.qty, 0);
  if (!gpu) return { yes: [], low: [] };
  const split = gameSplit({ name: gpu.name, specs: gb + "GB RAM" });
  return { yes: split.yes, low: split.low };
}


// ---------- One-handed easy flow (store 2222): plain words, upstream-only picks, auto-repair ----------

/** Friendly step names for the one-handed flow. Zero jargon first, the real name in brackets. */
export const STEP_KID: Record<string, { emoji: string; title: string; say: string }> = {
  cpu: { emoji: "🧠", title: "The Brain (CPU)", say: "Does all the thinking. Pick it first and we match everything else to it." },
  motherboard: { emoji: "🧩", title: "The Board (Motherboard)", say: "Everything plugs into it. You only see boards that fit your Brain." },
  cooler: { emoji: "❄️", title: "Cooling (Cooler)", say: "Keeps the Brain from getting too hot." },
  memory: { emoji: "🧮", title: "Memory (RAM)", say: "Lets it juggle lots of things at once. Only kinds your Board takes." },
  gpu: { emoji: "🎮", title: "Graphics (GPU)", say: "Draws everything you see. Bigger means smoother games." },
  storage: { emoji: "💾", title: "Storage (SSD)", say: "Where your games, apps and files live." },
  psu: { emoji: "🔌", title: "Power (PSU)", say: "Feeds power to everything. Only ones strong enough for your Graphics." },
  case: { emoji: "📦", title: "The Box (Case)", say: "Holds it all together. Only boxes your Board fits in." },
};

const isBad = (c: Check) => c.status === "conflict" || c.status === "check";

/** The parts picked in Easy steps that come before this one. Re-picking an early part is matched to these only. */
export function upstreamFor(slot: SlotId, lines: Line[], byId: Map<string, BItem>): Line[] {
  const at = STEPS.indexOf(slot);
  return lines.filter((l) => {
    const s = byId.get(l.id)?.slot;
    const k = s ? STEPS.indexOf(s) : -1;
    return k >= 0 && k < at;
  });
}

/** Recommendations for an Easy step, matched to the earlier steps only, so an early part can always be changed. */
export function recommendStep(slot: SlotId, lines: Line[], items: BItem[], byId: Map<string, BItem>): Rec {
  return recommend(slot, upstreamFor(slot, lines, byId), items, byId);
}

/** A part the repair changed: swapped for the best one that fits, or taken out (to) null. */
export type Fix = { slot: SlotId; from: BItem; to: BItem | null };

/**
 * Make a build airtight: while any Conflict or Double-check is left, take the later-step part of each problem (never
 * the one in keepId), earliest first, and swap it for the best match that fits everything else, else the best match for the earlier steps
 * (later problems are then fixed in turn), else take it out. Parts outside the Easy steps are taken out.
 */
export function repairBuild(lines: Line[], items: BItem[], byId: Map<string, BItem>, keepId: string | null = null): { lines: Line[]; fixed: Fix[] } {
  let next = lines.map((l) => ({ ...l }));
  const fixed: Fix[] = [];
  const touched = new Set<SlotId>();
  const rank = (i: BItem) => {
    const k = STEPS.indexOf(i.slot);
    return k < 0 ? 99 : k;
  };
  for (let guard = 0; guard < 24; guard++) {
    const problems = checkBuild(next, byId).filter(isBad);
    if (!problems.length) break;
    // For each problem the later-step part gives way (the earlier one it clashes with is kept); fix the earliest of those first.
    const culprits: BItem[] = [];
    for (const c of problems) {
      const parts = c.ids.filter((id) => id !== keepId).map((id) => byId.get(id)).filter((i): i is BItem => Boolean(i && next.some((l) => l.id === i.id)));
      parts.sort((a, b) => rank(b) - rank(a));
      if (parts[0]) culprits.push(parts[0]);
    }
    if (!culprits.length) break;
    culprits.sort((a, b) => rank(a) - rank(b));
    const from = culprits[0];
    next = next.filter((l) => l.id !== from.id);
    let to: BItem | null = null;
    if (STEPS.includes(from.slot) && !touched.has(from.slot)) {
      to = recommend(from.slot, next, items, byId).picks[0]?.item ?? recommendStep(from.slot, next, items, byId).picks[0]?.item ?? null;
      if (to && to.id === from.id) to = null;
      if (to) next = addPart(next, to, byId);
    }
    touched.add(from.slot);
    fixed.push({ slot: from.slot, from, to });
  }
  return { lines: next, fixed };
}

/** Pick a part in the Easy flow: it replaces that step's part (and any prebuilt desktop), then the build is repaired. */
export function pickAndFix(lines: Line[], item: BItem, items: BItem[], byId: Map<string, BItem>): { lines: Line[]; fixed: Fix[] } {
  const base = lines.filter((l) => {
    const s = byId.get(l.id)?.slot;
    return s !== item.slot && s !== "desktop";
  });
  return repairBuild(addPart(base, item, byId), items, byId, item.id);
}

/** True when nothing in the build is a Conflict or a Double-check. */
export function isAirtight(lines: Line[], byId: Map<string, BItem>): boolean {
  return !checkBuild(lines, byId).some(isBad);
}

export type Goal = "gaming" | "school" | "creator" | "budget";
export const GOALS: { id: Goal; emoji: string; title: string; say: string }[] = [
  { id: "gaming", emoji: "🎮", title: "Gaming", say: "Smooth, good-looking games" },
  { id: "school", emoji: "📚", title: "School & Work", say: "Quiet homework and office PC" },
  { id: "creator", emoji: "🎬", title: "Creator", say: "Video, photos, big projects" },
  { id: "budget", emoji: "💸", title: "Budget", say: "Cheapest complete PC" },
];

/** A one-tap starter computer for a goal, chosen from the AI builds (each already passes every check). */
export function starterFor(goal: Goal, builds: AiBuild[]): AiBuild | null {
  const cheapest = (list: AiBuild[]) => list.slice().sort((a, b) => a.total - b.total || a.id.localeCompare(b.id))[0] ?? null;
  const checked = (list: AiBuild[]) => (list.some((b) => b.fullyChecked) ? list.filter((b) => b.fullyChecked) : list);
  const standard = builds.filter((b) => b.variant === "standard");
  if (goal === "budget") return cheapest(checked(standard));
  if (goal === "school") {
    const quiet = builds.filter((b) => b.variant === "quiet");
    return cheapest(checked(quiet.length ? quiet : standard));
  }
  if (goal === "creator") {
    const creator = builds.filter((b) => b.variant === "creator");
    return cheapest(checked(creator.length ? creator : standard.filter((b) => b.score >= 60)));
  }
  const gold = standard.filter((b) => b.score >= 75);
  return cheapest(checked(gold)) ?? standard.slice().sort((a, b) => b.score - a.score || a.total - b.total)[0] ?? null;
}

