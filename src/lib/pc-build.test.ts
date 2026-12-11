import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  addPart,
  boardFormFromText,
  buildText,
  candidateStatus,
  checkBuild,
  comboIncludes,
  coolerSocketsFromText,
  ddrFromText,
  decodeBuild,
  encodeBuild,
  formsFromText,
  missingSlots,
  orderCodesText,
  removePart,
  sanitize,
  setQty,
  slotOf,
  socketFromText,
  summaryHeadline,
  swapPart,
  totals,
  type BItem,
  type Line,
  type SlotId,
} from "./pc-build.ts";

function item(id: string, slot: SlotId, extra: Partial<BItem> = {}): BItem {
  return {
    id,
    name: extra.name ?? id,
    brand: "",
    cat: slot,
    kind: "",
    slot,
    price: 100,
    missingPrice: false,
    fromPrice: false,
    open: false,
    itemCode: null,
    ccId: null,
    socket: null,
    ram: null,
    boardForm: null,
    caseForms: [],
    sodimm: false,
    includes: [],
    coolerIncluded: false,
    coolerSockets: [],
    watts: null,
    power: null,
    gb: null,
    psuMin: null,
    psuComfortable: null,
    ...extra,
  };
}
const map = (...items: BItem[]) => new Map(items.map((i) => [i.id, i]));
const L = (...ids: string[]): Line[] => ids.map((id) => ({ id, qty: 1 }));
const status = (checks: ReturnType<typeof checkBuild>, prefix: string) => checks.find((c) => c.key.startsWith(prefix))?.status;

describe("parsing from product names", () => {
  it("reads sockets only when one is written", () => {
    assert.equal(socketFromText("AMD Ryzen 7 9800X3D 8-Core 4nm AM5 104MB Cache 120W ZEN 5 CPU"), "AM5");
    assert.equal(socketFromText("Intel Core i5-14600K Desktop Processor 14 cores (6P+8E) LGA1700"), "LGA1700");
    assert.equal(socketFromText("MSI B760 GAMING PLUS WIFI Intel LGA 1700 ATXMotherboard"), "LGA1700");
    assert.equal(socketFromText("AMD Ryzen 9 9950X3D 16-Core/32Thread 4nm ZEN 5 CPU"), null);
    assert.equal(socketFromText("Supports AM4 and AM5"), null);
    assert.equal(socketFromText("AM50 thing"), null);
  });
  it("reads memory type", () => {
    assert.equal(ddrFromText("TEAMGROUP T-FORCE VULCAN 32GB (2x16GB) DDR5 6000MHz CL30 UDIMM"), "DDR5");
    assert.equal(ddrFromText("G.SKILL Ripjaws 16GB DDR4 3200MHz SODIMM"), "DDR4");
    assert.equal(ddrFromText("T-Force 32GB D5 6000MHz"), null);
    assert.equal(ddrFromText("T-Force 32GB D5 6000MHz", true), "DDR5");
    assert.equal(ddrFromText("ASUS B760M-AYW D4", true), "DDR4");
    assert.equal(ddrFromText("DDR4 and DDR5 combo"), null);
  });
  it("reads board sizes without double counting ATX", () => {
    assert.deepEqual(formsFromText("DeepCool CH260 Micro-ATX Mini Tower PC Case"), ["matx"]);
    assert.deepEqual(formsFromText("Asus ROG Hyperion GR701 E-ATX Full-tower Computer Case"), ["eatx"]);
    assert.deepEqual(formsFromText("FRACTAL DESIGN Focus 2 Black ATX mATX Mini ITX Clear Tinted"), ["itx", "matx", "atx"]);
    assert.deepEqual(formsFromText("ASUS Prime AP201 Tempered Glass MicroATX Case"), ["matx"]);
    assert.deepEqual(formsFromText("PCCOOLER C3 B310 Mesh Airflow M-ATX PC Case"), ["matx"]);
    assert.deepEqual(formsFromText("DeepCool CH170 DIGITAL Mini-ITX PC Case"), ["itx"]);
    assert.deepEqual(formsFromText("CORSAIR 3500X RS-R ARGB Mid-Tower PC Case"), []);
    assert.equal(boardFormFromText("MSI B760 GAMING PLUS WIFI Intel LGA 1700 ATXMotherboard"), "atx");
    assert.equal(boardFormFromText("ATX mATX"), null);
  });
  it("reads cooler sockets and ignores RPM and watts", () => {
    assert.deepEqual(coolerSocketsFromText("Arctic Freezer 36 CO S1700 AM5 Direct touch").sort(), ["AM5", "LGA1700"]);
    assert.deepEqual(coolerSocketsFromText("CORSAIR XC5 CPU Water Block (1700/1200)").sort(), ["LGA1200", "LGA1700"]);
    assert.deepEqual(coolerSocketsFromText("AIO Cooler, Compatible with LGA 1851 Socket"), ["LGA1851"]);
    assert.deepEqual(coolerSocketsFromText("Fan 1200 RPM 1700RPM 1200W"), []);
  });
  it("reads combo listings", () => {
    assert.deepEqual(comboIncludes("AMD R7 7800X3D CPU + GIGABYTE B650 EAGLE AX Motherboard + T-Force 32GB D5 6000MHz CL30 RAM", "cpu"), ["motherboard", "memory"]);
    assert.deepEqual(comboIncludes("CORSAIR 3500X RS-R ARGB, RM850x PSU, NAUTILUS 360 ARGB AIO + XFX Swift AMD Radeon RX 9060 XT OC GPU, White", "case").sort(), ["cooler", "gpu", "psu"]);
    assert.deepEqual(comboIncludes("JONSBO BO400 ATX Computer Case+DarkFlash UV360 AIO CPU Cooler", "case"), ["cooler"]);
    assert.deepEqual(comboIncludes("Intel Core i5-14600K Desktop Processor 14 cores (6P+8E) LGA1700", "cpu"), []);
    assert.deepEqual(comboIncludes("MSI MAG A850GL PCIE5, Fully Modular Compact, 80+ Gold, Power Supply", "psu"), []);
    assert.deepEqual(comboIncludes("Some keyboard + mouse", "keyboard"), []);
  });
  it("puts shelf products in slots", () => {
    assert.equal(slotOf("cooler", "aio"), "cooler");
    assert.equal(slotOf("cooler", "custom", "GIGABYTE AORUS WATERFORCE 240 AIO Liquid CPU Cooler"), "cooler");
    assert.equal(slotOf("cooler", "custom", "CORSAIR Hydro X Series XC5 RGB PRO CPU Water Block"), "cooling-parts");
    assert.equal(slotOf("cooler", "thermal", "Thermal Grizzly AM5 Contact Sealing Frame"), "cooling-parts");
    assert.equal(slotOf("ssd", "internal"), "storage");
    assert.equal(slotOf("hdd", "internal"), "storage");
    assert.equal(slotOf("psu", "cable"), "power-cables");
    assert.equal(slotOf("laptop", "game"), null);
  });
});

describe("checks use only facts on record", () => {
  const am5 = item("cpu-am5", "cpu", { socket: { value: "AM5", source: "name" } });
  const nosock = item("cpu-x", "cpu");
  const boardAm5 = item("b-am5", "motherboard", { socket: { value: "AM5", source: "parts list" }, ram: { value: "DDR5", source: "parts list" }, boardForm: { value: "atx", source: "parts list" } });
  const boardAm4 = item("b-am4", "motherboard", { socket: { value: "AM4", source: "parts list" }, ram: { value: "DDR4", source: "parts list" }, boardForm: { value: "matx", source: "parts list" } });
  const ddr5 = item("m5", "memory", { ram: { value: "DDR5", source: "name" } });
  const ddr4 = item("m4", "memory", { ram: { value: "DDR4", source: "name" } });
  const sodimm = item("so", "memory", { ram: { value: "DDR5", source: "name" }, sodimm: true });
  const itxCase = item("c-itx", "case", { caseForms: ["itx"] });
  const atxCase = item("c-atx", "case", { caseForms: ["atx"] });
  const plainCase = item("c-plain", "case");
  const coolerAm5 = item("k-am5", "cooler", { coolerSockets: ["AM5", "LGA1700"] });
  const cooler1851 = item("k-1851", "cooler", { coolerSockets: ["LGA1851"] });
  const coolerNone = item("k-none", "cooler");
  const psu = item("p", "psu", { watts: 850 });
  const combo = item("combo", "cpu", { includes: ["motherboard", "memory"] });
  const withCooler = item("cpu-wc", "cpu", { socket: { value: "AM4", source: "parts list" }, coolerIncluded: true });
  const desk = item("d", "desktop");
  const all = map(am5, nosock, boardAm5, boardAm4, ddr5, ddr4, sodimm, itxCase, atxCase, plainCase, coolerAm5, cooler1851, coolerNone, psu, combo, withCooler, desk);

  it("socket match and mismatch", () => {
    assert.equal(status(checkBuild(L("cpu-am5", "b-am5"), all), "socket:"), "ok");
    assert.equal(status(checkBuild(L("cpu-am5", "b-am4"), all), "socket:"), "conflict");
    assert.equal(status(checkBuild(L("cpu-x", "b-am5"), all), "socket:"), "unknown");
  });
  it("memory type match and mismatch, laptop memory flagged", () => {
    assert.equal(status(checkBuild(L("b-am5", "m5"), all), "ram:"), "ok");
    assert.equal(status(checkBuild(L("b-am5", "m4"), all), "ram:"), "conflict");
    assert.equal(status(checkBuild(L("b-am5", "so"), all), "sodimm:"), "check");
    assert.equal(status(checkBuild(L("m5"), all), "ram:"), undefined);
  });
  it("cooler socket is ok only when the name lists it, never a conflict", () => {
    assert.equal(status(checkBuild(L("cpu-am5", "k-am5"), all), "cooler:"), "ok");
    assert.equal(status(checkBuild(L("cpu-am5", "k-1851"), all), "cooler:"), "check");
    assert.equal(status(checkBuild(L("cpu-am5", "k-none"), all), "cooler:"), "unknown");
    assert.equal(status(checkBuild(L("cpu-x", "k-am5"), all), "cooler:"), "unknown");
  });
  it("case size is ok only when the name lists the board size", () => {
    assert.equal(status(checkBuild(L("b-am5", "c-atx"), all), "case:"), "ok");
    assert.equal(status(checkBuild(L("b-am5", "c-itx"), all), "case:"), "check");
    assert.equal(status(checkBuild(L("b-am4", "c-atx"), all), "case:"), "unknown");
    assert.equal(status(checkBuild(L("b-am5", "c-plain"), all), "case:"), "unknown");
  });
  it("power supply size uses only the site's own table for the card", () => {
    const card = item("g", "gpu", { psuMin: 650, psuComfortable: 750 });
    const unknownCard = item("g0", "gpu");
    const p550 = item("p550", "psu", { watts: 550 });
    const p650 = item("p650", "psu", { watts: 650 });
    const pNone = item("pn", "psu");
    const m = map(card, unknownCard, p550, p650, pNone, psu);
    assert.equal(status(checkBuild(L("p"), m), "psu:"), "unknown");
    assert.equal(status(checkBuild(L("g", "p"), m), "psu:"), "ok");
    assert.match(checkBuild(L("g", "p"), m).find((c) => c.key.startsWith("psu:"))!.title, /big enough/);
    assert.match(checkBuild(L("g", "p650"), m).find((c) => c.key.startsWith("psu:"))!.title, /minimum/);
    assert.equal(status(checkBuild(L("g", "p550"), m), "psu:"), "check");
    assert.equal(status(checkBuild(L("g0", "p"), m), "psu:"), "unknown");
    assert.equal(status(checkBuild(L("g", "pn"), m), "psu:"), "unknown");
  });
  it("labels keep acronyms", async () => {
    const { lowerLabel } = await import("./pc-build.ts");
    assert.equal(lowerLabel("CPU cooler"), "CPU cooler");
    assert.equal(lowerLabel("Memory (RAM)"), "memory (RAM)");
    assert.equal(lowerLabel("Motherboard"), "motherboard");
    assert.match(checkBuild(L("cpu-wc", "k-am5"), all).find((c) => c.key.startsWith("double:"))!.title, /CPU cooler twice/);
  });
  it("flags paying twice for parts in a combo or a prebuilt", () => {
    assert.equal(status(checkBuild(L("combo", "b-am5"), all), "double:motherboard"), "check");
    assert.equal(status(checkBuild(L("cpu-wc", "k-am5"), all), "double:cooler"), "check");
    assert.equal(status(checkBuild(L("d", "cpu-am5"), all), "desktop:"), "check");
    assert.equal(checkBuild(L("combo"), all).length, 0);
  });
  it("never says the whole build is compatible", () => {
    const head = summaryHeadline(checkBuild(L("cpu-am5", "b-am5", "m5", "c-atx", "k-am5", "p"), all));
    assert.equal(head.status, "unknown");
    assert.match(head.text, /No conflicts in the checks the data allows \(1 not checked\)/);
    assert.ok(!/compatible/i.test(head.text));
    assert.equal(summaryHeadline(checkBuild(L("cpu-am5", "b-am4"), all)).status, "conflict");
    assert.equal(summaryHeadline([]).text, "Nothing to check yet");
  });
  it("candidate badges show the worst check that involves the candidate", () => {
    assert.equal(candidateStatus(L("cpu-am5"), boardAm4, all)?.status, "conflict");
    assert.equal(candidateStatus(L("cpu-am5"), boardAm5, all)?.status, "ok");
    assert.equal(candidateStatus(L("cpu-am5"), coolerNone, all), null);
    assert.equal(candidateStatus(L("cpu-am5", "b-am4"), boardAm5, all)?.status, "ok");
  });
  it("lists the core parts still missing, and combos fill slots", () => {
    assert.deepEqual(missingSlots([], all).map((m) => m.slot), ["cpu", "motherboard", "cooler", "memory", "gpu", "storage", "psu", "case"]);
    assert.deepEqual(missingSlots(L("combo"), all).map((m) => m.slot), ["cooler", "gpu", "storage", "psu", "case"]);
    assert.deepEqual(missingSlots(L("cpu-wc"), all).map((m) => m.slot), ["motherboard", "memory", "gpu", "storage", "psu", "case"]);
    assert.deepEqual(missingSlots(L("d"), all), []);
  });
});

describe("build edits and totals", () => {
  const a = item("a", "cpu", { price: 619.99 });
  const b = item("b", "cpu", { price: 289.99 });
  const m = item("m", "memory", { price: 0.1 });
  const s = item("s", "storage", { price: 0.2 });
  const s2 = item("s2", "storage", { price: 129.99, fromPrice: true });
  const none = item("n", "monitor", { price: 0, missingPrice: true });
  const all = map(a, b, m, s, s2, none);

  it("single slots swap, multi slots stack", () => {
    let lines = addPart([], a, all);
    lines = addPart(lines, b, all);
    assert.deepEqual(lines, [{ id: "b", qty: 1 }]);
    lines = addPart(lines, s, all);
    lines = addPart(lines, s, all);
    lines = addPart(lines, s2, all);
    assert.deepEqual(lines, [{ id: "b", qty: 1 }, { id: "s", qty: 2 }, { id: "s2", qty: 1 }]);
    lines = swapPart(lines, "s", s2, all);
    assert.deepEqual(lines, [{ id: "b", qty: 1 }, { id: "s2", qty: 3 }]);
    lines = swapPart(lines, "b", a, all);
    assert.deepEqual(lines, [{ id: "a", qty: 1 }, { id: "s2", qty: 3 }]);
    lines = removePart(lines, "a");
    assert.deepEqual(lines, [{ id: "s2", qty: 3 }]);
    assert.deepEqual(setQty(lines, "s2", 99, all), [{ id: "s2", qty: 8 }]);
    assert.deepEqual(setQty(lines, "s2", 0, all), [{ id: "s2", qty: 1 }]);
    assert.deepEqual(setQty([{ id: "a", qty: 1 }], "a", 3, all), [{ id: "a", qty: 1 }]);
  });
  it("adds up in cents with no float drift and skips missing prices", () => {
    const t = totals([{ id: "a", qty: 1 }, { id: "m", qty: 1 }, { id: "s", qty: 1 }, { id: "s2", qty: 2 }, { id: "n", qty: 1 }], all);
    assert.equal(t.total, 880.27);
    assert.equal(t.cents, 88027);
    assert.equal(t.unpriced, 1);
    assert.equal(t.fromPrices, 1);
    assert.equal(t.count, 6);
    assert.equal(t.bySlot.storage, 260.18);
    assert.equal(totals([], all).total, 0);
  });
  it("share codes round trip and junk is dropped", () => {
    const lines: Line[] = [{ id: "cpu:1b8de29c9b", qty: 1 }, { id: "storage:x", qty: 3 }];
    assert.deepEqual(decodeBuild(encodeBuild(lines)), lines);
    assert.deepEqual(decodeBuild("look at my build: " + encodeBuild(lines) + " thanks"), lines);
    assert.equal(decodeBuild("nonsense"), null);
    assert.deepEqual(sanitize([{ id: "a" }, { id: "b", qty: 1 }, { id: "zzz", qty: 1 }, { id: "s", qty: 50 }, { id: "s", qty: 2 }, "x", null], all), [{ id: "b", qty: 1 }, { id: "s", qty: 2 }]);
    assert.deepEqual(sanitize("nope", all), []);
  });
  it("build text lists item codes and the total", () => {
    const coded = item("c", "cpu", { name: "AMD Ryzen 7 9800X3D", price: 619.99, itemCode: "CPAMD00298" });
    const text = buildText([{ id: "c", qty: 1 }], map(coded));
    assert.match(text, /CPU: AMD Ryzen 7 9800X3D \| Item code: CPAMD00298 \| \$619\.99/);
    assert.match(text, /Total: \$619\.99/);
  });
  it("order codes are only the item codes, comma separated, in finish-screen order", () => {
    const cpu = item("c", "cpu", { name: "AMD Ryzen 7 9800X3D", itemCode: "CPAMD00298" });
    const board = item("m", "motherboard", { name: "MSI board", itemCode: "MBSMSI00337" });
    const fan = item("f", "fans", { name: "Fan 3 pack", itemCode: "MELEX00130" });
    const gpu = item("g", "gpu", { name: "No code card", itemCode: null });
    const m = map(cpu, board, fan, gpu);
    const lines: Line[] = [{ id: "f", qty: 3 }, { id: "g", qty: 1 }, { id: "m", qty: 1 }, { id: "c", qty: 1 }];
    assert.equal(orderCodesText(lines, m), "CPAMD00298, MBSMSI00337, MELEX00130, MELEX00130, MELEX00130");
    assert.equal(orderCodesText([{ id: "g", qty: 1 }], m), "");
    assert.equal(orderCodesText([], m), "");
  });
});

describe("parsers agree with the site's data", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL("../data/" + f + ".json", import.meta.url), "utf8")) as Array<Record<string, unknown>>;
  const parts = read("parts");
  it("CPU sockets in names match the parts list socket field", () => {
    for (const p of parts.filter((p) => p.cat === "cpu" || p.cat === "motherboard")) {
      const fromName = socketFromText(String(p.name));
      if (fromName && p.socket) {
        if (String(p.name).includes("LGA6096 SP5")) continue; // a server board that names two sockets' worth of text
        assert.equal(fromName.toUpperCase(), String(p.socket).toUpperCase(), String(p.name));
      }
    }
  });
  it("every memory product has its type in the name", () => {
    for (const m of read("memory")) assert.ok(ddrFromText(String(m.name)), String(m.name));
  });
  it("motherboard memory type in names matches the parts list field", () => {
    let compared = 0;
    for (const p of parts.filter((p) => p.cat === "motherboard" && p.ram)) {
      const fromName = ddrFromText(String(p.name), true);
      if (!fromName) continue;
      compared += 1;
      assert.equal(fromName, p.ram, String(p.name));
    }
    assert.ok(compared > 50);
  });
  it("board sizes in names match the parts list field when both exist", () => {
    let compared = 0;
    for (const p of parts.filter((p) => p.cat === "motherboard" && p.form)) {
      const fromName = boardFormFromText(String(p.name));
      if (!fromName || !["atx", "matx", "itx", "eatx"].includes(String(p.form))) continue;
      compared += 1;
      assert.equal(fromName, p.form, String(p.name));
    }
    assert.ok(compared > 100);
  });
});
