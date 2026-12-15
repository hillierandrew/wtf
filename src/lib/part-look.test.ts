import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { compareLook, isBracket, lookGap, lookMeasure, lookSorts, lookSpecs, matchesLook, type LookRow } from "./part-look.ts";

function row(extra: Partial<LookRow> & Pick<LookRow, "cat" | "name">): LookRow {
  return {
    kind: extra.kind ?? "",
    price: extra.price ?? 100,
    missingPrice: extra.missingPrice ?? false,
    open: extra.open ?? false,
    gb: extra.gb ?? null,
    mhz: extra.mhz ?? null,
    ddr: extra.ddr ?? null,
    gen: extra.gen ?? null,
    watts: extra.watts ?? null,
    rpm: extra.rpm ?? null,
    cmr: extra.cmr ?? null,
    vram: extra.vram ?? null,
    hz: extra.hz ?? null,
    res: extra.res ?? null,
    power: extra.power ?? null,
    ...extra,
  };
}

describe("part look-up", () => {
  it("prices memory per gigabyte and puts parts with no size last", () => {
    const kit = row({ cat: "memory", name: "Kit (2 x 16GB) DDR5", price: 128, gb: 32, ddr: "DDR5", mhz: 6000 });
    const measure = lookMeasure(kit, null);
    assert.ok(measure);
    assert.equal(measure.amount, 4);
    assert.match(measure.headline, /per GB/);
    assert.match(measure.math, /32 GB/);
    const bare = row({ cat: "memory", name: "Mystery RAM", price: 40 });
    assert.equal(lookMeasure(bare, null), null);
    assert.match(lookGap(bare, null), /per GB/);
    const specs = lookSpecs(kit, { socket: null, ram: null, boardForm: null, caseForms: [], coolerSockets: [], sodimm: false, psuMin: null, psuComfortable: null });
    assert.ok(specs.some((spec) => spec.label === "Capacity" && spec.value === "32 GB"));
    assert.ok(specs.some((spec) => spec.value === "6000 MHz"));
    assert.ok(specs.some((spec) => spec.label === "Sticks" && spec.value === "2"));
    const order = [bare, kit].sort((a, b) => compareLook(a, b, "unit-asc", () => null));
    assert.equal(order[0].name, kit.name);
  });

  it("prices a known card per speed point and refuses a card with no speed", () => {
    const card = row({ cat: "gpu", name: "RX 9070", price: 700, vram: 16, power: 56 });
    const measure = lookMeasure(card, 100);
    assert.ok(measure);
    assert.equal(measure.amount, 7);
    assert.match(measure.headline, /per speed point/);
    assert.match(measure.math, /100 speed points/);
    assert.equal(lookMeasure(card, null), null);
    assert.match(lookGap(card, null), /speed table/);
  });

  it("prices storage per GB, a supply per watt, and a chip per power point", () => {
    const drive = lookMeasure(row({ cat: "ssd", name: "2TB", price: 160, gb: 2000, gen: "Gen4" }), null);
    assert.ok(drive);
    assert.equal(drive.amount, 0.08);
    assert.match(drive.math, /per TB/);
    const psu = lookMeasure(row({ cat: "psu", name: "750W Gold", price: 100, watts: 750 }), null);
    assert.ok(psu);
    assert.equal(Math.round(psu.amount * 1000) / 1000, Math.round((100 / 750) * 1000) / 1000);
    assert.match(psu.math, /not a quality score/);
    const cpu = lookMeasure(row({ cat: "cpu", name: "Ryzen", price: 480, power: 96 }), null);
    assert.equal(cpu?.amount, 5);
    assert.equal(lookMeasure(row({ cat: "motherboard", name: "B650", price: 180 }), null), null);
  });

  it("treats brackets as their own list, with no unit price", () => {
    const bracket = row({ cat: "case-parts", kind: "bracket", name: "Vertical GPU bracket" });
    assert.equal(isBracket(bracket), true);
    assert.equal(matchesLook(bracket, "bracket"), true);
    assert.equal(matchesLook(bracket, "case-parts"), true);
    assert.match(lookGap(bracket, null), /Brackets/);
    assert.equal(lookMeasure(bracket, null), null);
    assert.ok(lookSorts("memory")[0].label.includes("per GB"));
    assert.ok(!lookSorts("bracket").some((sort) => sort.id === "unit-asc"));
  });
});
