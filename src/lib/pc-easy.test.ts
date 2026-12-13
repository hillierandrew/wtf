import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkBuild, type BItem, type Line, type SlotId } from "./pc-build.ts";
import { coolerBrandClash } from "./pc-build.ts";
import { coolerSuits, isTower, assemble, buildProblems, easyOk, gpuModel, cpuModel, makeAiBuilds, nextStep, progress, rankName, recommend, STEPS, GOALS, isAirtight, pickAndFix, recommendStep, repairBuild, starterFor, upstreamFor } from "./pc-easy.ts";

const A = (value: string) => ({ value, source: "name" as const });
function item(id: string, slot: SlotId, extra: Partial<BItem> = {}): BItem {
  return {
    id, name: extra.name ?? id, brand: "", cat: slot, kind: "", slot, price: 100, missingPrice: false, fromPrice: false, open: false,
    itemCode: null, ccId: null, socket: null, ram: null, boardForm: null, caseForms: [], sodimm: false, includes: [], coolerIncluded: false,
    coolerSockets: [], watts: null, power: null, gb: null, psuMin: null, psuComfortable: null, ...extra,
  };
}
const map = (...items: BItem[]) => new Map(items.map((i) => [i.id, i]));
const L = (...ids: string[]): Line[] => ids.map((id) => ({ id, qty: 1 }));

// A small fake shelf: two sockets, two memory types, a few of everything.
const cpuA = item("cpuA", "cpu", { name: "AMD Ryzen 5 7600 AM5", socket: A("AM5"), power: 60, price: 250 });
const cpuA2 = item("cpuA2", "cpu", { name: "AMD Ryzen 7 9800X3D AM5", socket: A("AM5"), power: 100, price: 600 });
const cpuI = item("cpuI", "cpu", { name: "Intel Core i5-14400F LGA1700", socket: A("LGA1700"), power: 62, price: 240 });
const cpuBox = item("cpuBox", "cpu", { name: "AMD Ryzen 5 5500 with Cooler", socket: A("AM4"), power: 40, price: 100, coolerIncluded: true });
const boardA = item("boardA", "motherboard", { socket: A("AM5"), ram: A("DDR5"), boardForm: A("atx"), price: 200 });
const boardA2 = item("boardA2", "motherboard", { socket: A("AM5"), ram: A("DDR5"), boardForm: A("matx"), price: 150 });
const boardI = item("boardI", "motherboard", { socket: A("LGA1700"), ram: A("DDR4"), boardForm: A("atx"), price: 140 });
const board4 = item("board4", "motherboard", { socket: A("AM4"), ram: A("DDR4"), boardForm: A("matx"), price: 90 });
const mem5 = item("mem5", "memory", { ram: A("DDR5"), gb: 32, price: 120 });
const mem5s = item("mem5s", "memory", { ram: A("DDR5"), gb: 16, price: 70 });
const mem4 = item("mem4", "memory", { ram: A("DDR4"), gb: 32, price: 80 });
const coolU = item("coolU", "cooler", { name: "Air COOLER", price: 30 });
const coolA = item("coolA", "cooler", { name: "AIO 360 AM5", coolerSockets: ["AM5"], price: 90 });
const coolI = item("coolI", "cooler", { name: "AIO LGA 1851", coolerSockets: ["LGA1851"], price: 20 });
const gpu1 = item("gpu1", "gpu", { name: "GIGABYTE GeForce RTX 5070 12GB", power: 60, psuMin: 650, psuComfortable: 750, price: 800 });
const gpu2 = item("gpu2", "gpu", { name: "ASUS GeForce RTX 5060 8GB", power: 30, psuMin: 550, psuComfortable: 650, price: 400 });
const ssd = item("ssd", "storage", { cat: "ssd", kind: "Internal", gb: 1000, price: 90 });
const ssd2 = item("ssd2", "storage", { cat: "ssd", kind: "Internal", gb: 2000, price: 150 });
const psu6 = item("psu6", "psu", { watts: 650, price: 80 });
const psu7 = item("psu7", "psu", { watts: 750, price: 100 });
const psu8 = item("psu8", "psu", { watts: 850, price: 130 });
const caseB = item("caseB", "case", { kind: "Mid Tower", caseForms: ["matx", "atx"], price: 90 });
const caseS = item("caseS", "case", { kind: "Mini", caseForms: ["matx"], price: 60 });
const openCpu = item("openCpu", "cpu", { socket: A("AM5"), power: 99, price: 10, open: true });
const combo = item("combo", "cpu", { socket: A("AM5"), power: 80, price: 20, includes: ["motherboard"] });
const SHELF = [cpuA, cpuA2, cpuI, cpuBox, boardA, boardA2, boardI, board4, mem5, mem5s, mem4, coolU, coolA, coolI, gpu1, gpu2, ssd, ssd2, psu6, psu7, psu8, caseB, caseS, openCpu, combo];
const BY = map(...SHELF);
const score = (parts: BItem[]) => Math.max(...parts.map((p) => p.power ?? 0));

describe("easyOk", () => {
  it("leaves out open box, combos, unpriced, from-prices and parts missing the facts checks need", () => {
    assert.equal(easyOk(cpuA), true);
    assert.equal(easyOk(openCpu), false);
    assert.equal(easyOk(combo), false);
    assert.equal(easyOk(item("x", "cpu", { socket: A("AM5"), power: 50, missingPrice: true })), false);
    assert.equal(easyOk(item("x", "psu", { watts: 750, fromPrice: true })), false);
    assert.equal(easyOk(item("x", "cpu", { socket: A("AM5") })), false);
    assert.equal(easyOk(item("x", "gpu", { power: 50 })), false);
    assert.equal(easyOk(item("x", "memory", { ram: A("DDR5"), gb: 16, sodimm: true })), false);
    assert.equal(easyOk(item("x", "storage", { cat: "hdd", kind: "Internal", gb: 1000 })), false);
    assert.equal(easyOk(item("x", "cooler", { name: "Case fan 120mm" })), false);
    assert.equal(easyOk(item("x", "case", { kind: "other" })), false);
  });
});

describe("recommend", () => {
  it("only offers parts that fit, and counts the hidden ones", () => {
    const rec = recommend("motherboard", L("cpuA"), SHELF, BY);
    assert.deepEqual(rec.fits.map((i) => i.id).sort(), ["boardA", "boardA2"]);
    assert.equal(rec.hidden, 2);
    assert.equal(rec.picks[0].label, "Best match");
    for (const p of rec.picks) assert.ok(["boardA", "boardA2"].includes(p.item.id));
  });
  it("never recommends open box or combo parts", () => {
    const rec = recommend("cpu", [], SHELF, BY);
    for (const p of rec.fits) assert.ok(p.id !== "openCpu" && p.id !== "combo");
    assert.ok(rec.picks.some((p) => p.label === "Most power" && p.item.id === "cpuA2"));
    assert.ok(rec.picks.some((p) => p.item.id === "cpuBox"), "the cheapest is offered (as Best match when it is also the best value)");
  });
  it("picks memory that matches the board, 32 GB first", () => {
    const rec = recommend("memory", L("boardA"), SHELF, BY);
    assert.equal(rec.picks[0].item.id, "mem5");
    assert.ok(!rec.fits.some((i) => i.id === "mem4"));
  });
  it("sizes the power supply to the card's comfortable wattage", () => {
    const rec = recommend("psu", L("gpu1"), SHELF, BY);
    assert.equal(rec.picks[0].item.id, "psu7");
    assert.match(rec.picks[0].why, /750W/);
    assert.ok(rec.fits.some((i) => i.id === "psu6"), "650W meets the minimum, so it still fits");
    assert.ok(!recommend("psu", L("gpu1"), [...SHELF, item("psu5", "psu", { watts: 500, price: 10 })], map(...SHELF, item("psu5", "psu", { watts: 500, price: 10 }))).fits.some((i) => i.id === "psu5"), "below the minimum is hidden");
  });
  it("hides coolers whose name lists another socket", () => {
    const rec = recommend("cooler", L("cpuA"), SHELF, BY);
    assert.ok(!rec.fits.some((i) => i.id === "coolI"));
    assert.equal(rec.picks[0].item.id, "coolA");
  });
  it("prefers 1 TB storage and offers the most space", () => {
    const rec = recommend("storage", [], SHELF, BY);
    assert.equal(rec.picks[0].item.id, "ssd");
    assert.ok(rec.picks.some((p) => p.label === "Most space" && p.item.id === "ssd2"));
  });
});

describe("nextStep and progress", () => {
  it("walks the steps in order and skips a cooler the CPU comes with", () => {
    assert.equal(nextStep([], BY), "cpu");
    assert.deepEqual(progress([], BY), { done: 0, total: STEPS.length });
    assert.equal(nextStep(L("cpuBox", "board4"), BY), "memory");
    assert.equal(progress(L("cpuBox", "board4"), BY).done, 3);
    assert.equal(nextStep(L("cpuA", "boardA"), BY), "cooler");
    assert.equal(nextStep(L("cpuA", "boardA", "coolA", "mem5", "gpu1", "ssd", "psu7", "caseB"), BY), null);
    assert.equal(progress(L("cpuA", "boardA", "coolA", "mem5", "gpu1", "ssd", "psu7", "caseB"), BY).done, 8);
  });
});

describe("assemble and buildProblems", () => {
  it("fills a full, conflict-free build around a CPU and card", () => {
    const lines = assemble(cpuA, gpu1, SHELF.filter(easyOk), BY)!;
    assert.ok(lines);
    assert.deepEqual(buildProblems(lines, BY), []);
    const ids = lines.map((l) => l.id);
    assert.ok(ids.includes("boardA2"), "cheapest matching board");
    assert.ok(ids.includes("psu7"), "comfortable PSU");
    assert.ok(ids.includes("mem5"), "32 GB for a strong card");
    assert.ok(ids.includes("caseB"), "cheapest tower case that lists the board size (never the small case)");
    assert.ok(ids.includes("coolA"), "a strong CPU gets a liquid (AIO) cooler");
    assert.ok(!checkBuild(lines, BY).some((c) => c.status === "conflict" || c.status === "check"));
  });
  it("uses 16 GB for a small card and no cooler when the CPU has one", () => {
    const lines = assemble(cpuBox, gpu2, SHELF.filter(easyOk), BY)!;
    const ids = lines.map((l) => l.id);
    assert.ok(!ids.some((id) => BY.get(id)!.slot === "cooler"));
    assert.deepEqual(buildProblems(lines, BY), []);
  });
  it("flags conflicts, missing parts, open box and combos", () => {
    assert.ok(buildProblems(L("cpuA", "boardI"), BY).some((p) => p.startsWith("conflict")));
    assert.ok(buildProblems(L("cpuA"), BY).some((p) => p === "missing: motherboard"));
    assert.ok(buildProblems(L("openCpu", "boardA", "coolA", "mem5", "gpu1", "ssd", "psu7", "caseB"), BY).some((p) => p.startsWith("not a suggestable")));
    assert.ok(buildProblems(L("combo", "coolA", "mem5", "gpu1", "ssd", "psu7", "caseB"), BY).includes("uses a combo listing"));
    assert.ok(buildProblems(L("cpuA", "boardA", "coolA", "mem5", "gpu1", "ssd", "psu6", "caseB"), BY).length === 0, "650W meets the minimum");
  });
});

describe("makeAiBuilds", () => {
  const builds = makeAiBuilds(SHELF, BY, score);
  it("makes valid, distinct builds sorted by price", () => {
    assert.ok(builds.length >= 3);
    for (const b of builds) {
      assert.deepEqual(buildProblems(b.lines, BY), [], b.id);
      assert.ok(!b.lines.some((l) => BY.get(l.id)!.open));
    }
    const sets = builds.map((b) => b.lines.map((l) => l.id).sort().join(","));
    assert.equal(new Set(sets).size, sets.length);
    assert.equal(new Set(builds.map((b) => b.id)).size, builds.length);
    for (let i = 1; i < builds.length; i++) assert.ok(builds[i].total >= builds[i - 1].total);
  });
  it("never pairs a CPU that costs more than the card", () => {
    for (const b of builds) {
      const cpu = b.lines.map((l) => BY.get(l.id)!).find((i) => i.slot === "cpu")!;
      const gpu = b.lines.map((l) => BY.get(l.id)!).find((i) => i.slot === "gpu")!;
      assert.ok(cpu.price <= gpu.price, b.id);
    }
  });
  it("marks fully checked builds honestly", () => {
    for (const b of builds) assert.equal(b.fullyChecked, b.checks.every((c) => c.status === "ok"));
    assert.ok(builds.some((b) => b.fullyChecked));
  });
});

describe("cooler and case sense", () => {
  it("flags a cooler named for the other CPU brand", () => {
    assert.equal(coolerBrandClash("AMD Wraith Stealth Ryzen Cooler", "LGA1700"), "AMD");
    assert.equal(coolerBrandClash("AMD Wraith Stealth Ryzen Cooler", "AM5"), null);
    assert.equal(coolerBrandClash("Intel Laminar RM1 Cooler", "AM4"), "Intel");
    assert.equal(coolerBrandClash("Cooler for Intel LGA1700 and AMD AM5", "AM5"), null);
    const wraith = item("w", "cooler", { name: "AMD Wraith Stealth Ryzen Cooler" });
    const checks = checkBuild(L("cpuI", "w"), map(cpuI, wraith));
    assert.equal(checks.find((c) => c.key.startsWith("cooler:"))!.status, "check");
  });
  it("gives strong CPUs a liquid cooler and never suggests a stock box cooler", () => {
    assert.equal(coolerSuits(coolU, cpuA2), false);
    assert.equal(coolerSuits(coolA, cpuA2), true);
    assert.equal(coolerSuits(coolU, cpuBox), true);
    assert.equal(coolerSuits(item("w", "cooler", { name: "AMD Wraith Stealth Ryzen Cooler" }), cpuBox), false);
  });
  it("knows a tower case", () => {
    assert.equal(isTower(caseB), true);
    assert.equal(isTower(caseS), false);
    assert.equal(isTower(item("f", "case", { kind: "full" })), true);
  });
});

describe("names and ranks", () => {
  it("shortens card and CPU names", () => {
    assert.equal(gpuModel("GIGABYTE GeForce RTX 5070 Ti WINDFORCE 16GB", 16).startsWith("RTX 5070 Ti"), true);
    assert.equal(gpuModel("PowerColor Radeon RX 9070 XT Reaper 16GB", null).startsWith("RX 9070 XT"), true);
    assert.match(cpuModel("AMD Ryzen 7 9800X3D 8-Core AM5"), /Ryzen 7 9800X3D/);
  });
  it("uses the site's rank bands", () => {
    assert.equal(rankName(95), "Crystal");
    assert.equal(rankName(80), "Gold");
    assert.equal(rankName(60), "Silver");
    assert.equal(rankName(40), "Bronze");
    assert.equal(rankName(10), "Brown");
  });
});


describe("one-handed easy flow", () => {
  const full = L("cpuA", "boardA", "coolA", "mem5", "gpu1", "ssd", "psu7", "caseB");
  it("a full AMD build starts airtight", () => {
    assert.equal(isAirtight(full, BY), true);
  });
  it("changing the Brain to Intel auto-swaps the board, memory and cooler so the build stays airtight", () => {
    const out = pickAndFix(full, cpuI, SHELF, BY);
    assert.equal(isAirtight(out.lines, BY), true);
    const ids = out.lines.map((l) => l.id);
    assert.ok(ids.includes("cpuI") && !ids.includes("cpuA"));
    assert.ok(ids.includes("boardI"), "board swapped to the Intel one");
    assert.ok(ids.includes("mem4") && !ids.includes("mem5"), "memory swapped to DDR4 for the new board");
    assert.ok(!ids.includes("coolA"), "AM5-only cooler taken out or swapped");
    assert.ok(out.fixed.some((f) => f.slot === "motherboard" && f.to?.id === "boardI"));
    assert.ok(out.fixed.some((f) => f.slot === "memory"));
    for (const keep of ["gpu1", "ssd", "psu7", "caseB"]) assert.ok(ids.includes(keep), keep + " kept");
  });
  it("re-picking an early step is matched to earlier steps only, so the other platform is offered", () => {
    const rec = recommendStep("cpu", full, SHELF, BY);
    assert.ok(rec.fits.some((i) => i.id === "cpuI"));
    assert.deepEqual(upstreamFor("memory", full, BY).map((l) => l.id).sort(), ["boardA", "coolA", "cpuA"]);
  });
  it("repairs a broken build loaded from elsewhere", () => {
    const out = repairBuild(L("cpuA", "boardI", "mem5"), SHELF, BY);
    assert.equal(isAirtight(out.lines, BY), true);
    assert.ok(out.lines.some((l) => l.id === "cpuA"), "the earliest part is kept");
  });
  it("a small power supply is swapped when a bigger card is picked", () => {
    const out = pickAndFix(L("cpuA", "boardA", "mem5", "gpu2", "psu6"), gpu1, SHELF, BY);
    assert.equal(isAirtight(out.lines, BY), true);
    assert.ok(!out.lines.some((l) => l.id === "gpu2"));
  });
  it("one-tap starter builds pick from the AI builds for each goal", () => {
    const builds = makeAiBuilds(SHELF, BY, score);
    for (const g of GOALS) {
      const b = starterFor(g.id, builds);
      if (b) assert.equal(buildProblems(b.lines, BY).length, 0, g.id);
    }
    assert.ok(starterFor("budget", builds));
  });
});

