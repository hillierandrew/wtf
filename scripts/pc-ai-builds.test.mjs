// Real-data check of store 2222's AI builds: loads the site's own modules (with the shelf JSON) through Vite and
// fails on any Conflict, Double-check, missing core part, open box part, combo, duplicate or wrong total.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let server;
let parts;
let easy;
let build;

before(async () => {
  server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, watch: null },
    resolve: { alias: { "@": path.join(root, "src") } },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  parts = await server.ssrLoadModule("/src/lib/pc-parts.ts");
  easy = await server.ssrLoadModule("/src/lib/pc-easy.ts");
  build = await server.ssrLoadModule("/src/lib/pc-build.ts");
});
after(async () => {
  await server?.close();
});

describe("store 2222 AI builds (real shelf data)", () => {
  it("there are plenty of them, with unique ids and unique part lists", () => {
    const { AI_BUILDS } = parts;
    assert.ok(AI_BUILDS.length >= 20, "only " + AI_BUILDS.length + " builds");
    assert.equal(new Set(AI_BUILDS.map((b) => b.id)).size, AI_BUILDS.length);
    const sets = AI_BUILDS.map((b) => b.lines.map((l) => l.id + "x" + l.qty).sort().join(","));
    assert.equal(new Set(sets).size, sets.length, "two builds have the same parts");
    // Standard builds pair each card with one processor; loop, quiet and creator builds are restyled versions of them.
    const pairs = AI_BUILDS.filter((b) => b.variant === "standard").map((b) => b.lines.filter((l) => ["cpu", "gpu"].includes(parts.SHELF_BY_ID.get(l.id).slot)).map((l) => l.id).sort().join(","));
    assert.equal(new Set(pairs).size, pairs.length, "two builds have the same CPU and card");
  });

  it("every build has no conflict, no double-check and every core part", () => {
    for (const b of parts.AI_BUILDS) {
      assert.deepEqual(easy.buildProblems(b.lines, parts.SHELF_BY_ID), [], b.id);
      const checks = build.checkBuild(b.lines, parts.SHELF_BY_ID);
      assert.ok(!checks.some((c) => c.status === "conflict" || c.status === "check"), b.id);
      assert.deepEqual(build.missingSlots(b.lines, parts.SHELF_BY_ID), [], b.id);
      const slots = b.lines.map((l) => parts.SHELF_BY_ID.get(l.id).slot);
      for (const slot of ["cpu", "motherboard", "memory", "gpu", "storage", "psu", "case"]) assert.ok(slots.includes(slot), b.id + " has no " + slot);
      const cpu = parts.SHELF_BY_ID.get(b.lines.find((l) => parts.SHELF_BY_ID.get(l.id).slot === "cpu").id);
      assert.ok(slots.includes("cooler") || cpu.coolerIncluded || b.variant === "loop", b.id + " has no cooler");
      assert.ok(checks.some((c) => c.key.startsWith("socket:") && c.status === "ok"), b.id + " socket match not confirmed");
      assert.ok(checks.some((c) => c.key.startsWith("ram:") && c.status === "ok"), b.id + " memory match not confirmed");
      assert.ok(checks.some((c) => c.key.startsWith("psu:") && c.status === "ok"), b.id + " power supply size not confirmed");
    }
  });

  it("every part is new, priced, not a combo, and the total is the shelf prices added up", () => {
    for (const b of parts.AI_BUILDS) {
      let cents = 0;
      for (const l of b.lines) {
        const item = parts.SHELF_BY_ID.get(l.id);
        assert.ok(item, b.id + " unknown part " + l.id);
        assert.equal(item.open, false, b.id + " open box " + item.name);
        assert.equal(item.missingPrice, false, b.id + " no price " + item.name);
        assert.equal(item.fromPrice, false, b.id + " from-price " + item.name);
        assert.equal(item.includes.length, 0, b.id + " combo " + item.name);
        assert.ok(Number.isInteger(l.qty) && l.qty >= 1, b.id + " qty");
        if (["cpu", "motherboard", "cooler", "memory", "gpu", "storage", "psu", "case"].includes(item.slot)) assert.equal(l.qty, 1, b.id + " core qty");
        cents += Math.round(item.price * 100) * l.qty;
      }
      assert.ok(Math.abs(Math.round(b.total * 100) - cents) <= b.lines.length, b.id + " total");
    }
  });

  it("will perform as the site rates it: PSU at the comfortable size, 16 GB+, SSD, CPU no dearer than the card", () => {
    for (const b of parts.AI_BUILDS) {
      const bySlot = (s) => b.lines.map((l) => parts.SHELF_BY_ID.get(l.id)).find((i) => i.slot === s);
      const gpu = bySlot("gpu");
      const cpu = bySlot("cpu");
      assert.ok(gpu.psuComfortable && bySlot("psu").watts >= gpu.psuComfortable, b.id + " PSU below comfortable");
      assert.ok(bySlot("memory").gb >= 16, b.id + " memory");
      assert.equal(bySlot("storage").cat, "ssd", b.id + " storage");
      assert.ok(bySlot("storage").gb >= 500, b.id + " storage size");
      assert.ok(cpu.price <= gpu.price, b.id + " CPU dearer than card");
      assert.ok(cpu.power != null && gpu.power != null, b.id + " power score");
      assert.ok(b.score >= 0 && b.score <= 100, b.id + " score");
      assert.equal(b.fullyChecked, b.checks.every((c) => c.status === "ok"), b.id + " fullyChecked");
      assert.ok(/^(mid|full)/i.test(bySlot("case").kind), b.id + " case is not a tower");
      const cooler = bySlot("cooler");
      if (cooler) {
        assert.ok(!/Wraith/i.test(cooler.name), b.id + " uses a stock box cooler");
        if (cpu.power >= 60) assert.match(cooler.name, /AIO|Liquid/i, b.id + " strong CPU without a liquid cooler");
      }
    }
  });

  it("has custom loop, quiet and creator builds, each complete and valid", () => {
    const { AI_BUILDS, SHELF_BY_ID } = parts;
    const loops = AI_BUILDS.filter((b) => b.variant === "loop");
    const quiet = AI_BUILDS.filter((b) => b.variant === "quiet");
    const creator = AI_BUILDS.filter((b) => b.variant === "creator");
    assert.ok(loops.length >= 4, "loop builds " + loops.length);
    assert.ok(quiet.length >= 2, "quiet builds " + quiet.length);
    assert.ok(creator.length >= 2, "creator builds " + creator.length);
    for (const b of loops) {
      const items = b.lines.map((l) => SHELF_BY_ID.get(l.id));
      assert.ok(!items.some((i) => i.slot === "cooler"), b.id + " loop with a cooler too");
      const roles = items.map((i) => build.loopRole(i)).filter(Boolean);
      for (const r of ["cpu-block", "pump-res", "radiator", "fitting", "tubing", "coolant"]) assert.ok(roles.includes(r), b.id + " loop has no " + r);
      const checks = build.checkBuild(b.lines, SHELF_BY_ID);
      for (const k of ["loop-tube", "loop-ports", "loop-length"]) assert.ok(checks.some((c) => c.key === k && c.status === "ok"), b.id + " " + k + " not ok");
      assert.ok(checks.some((c) => c.key.startsWith("loop-fans") && c.status === "ok"), b.id + " radiator fans not ok");
      assert.ok(!checks.some((c) => c.key.startsWith("loop") && (c.status === "check" || c.status === "conflict")), b.id + " loop problem");
    }
    for (const b of quiet) {
      for (const slot of ["case", "cooler", "psu"]) {
        const item = b.lines.map((l) => SHELF_BY_ID.get(l.id)).find((i) => i.slot === slot);
        assert.ok(item && easy.quietByName(item.name), b.id + " " + slot + " is not named quiet");
      }
    }
    for (const b of creator) {
      const bySlot = (s) => b.lines.map((l) => SHELF_BY_ID.get(l.id)).find((i) => i.slot === s);
      assert.ok(bySlot("memory").gb >= 64 && bySlot("storage").gb >= 2000, b.id + " creator size");
    }
  });

  it("every build is tagged with the games the site's own table says it runs", () => {
    const tags = new Set(easy.PLAY_GAMES.map((g) => g.tag));
    for (const b of parts.AI_BUILDS) {
      assert.ok(Array.isArray(b.games) && Array.isArray(b.gamesLow), b.id);
      assert.ok(b.games.length + b.gamesLow.length > 0, b.id + " no games");
      for (const g of [...b.games, ...b.gamesLow]) assert.ok(tags.has(g), b.id + " unknown game " + g);
    }
  });

  it("Easy mode recommends only parts that fit at every step of a real build", () => {
    const { SHELF, SHELF_BY_ID } = parts;
    const AI_BUILDS = parts.AI_BUILDS.filter((b) => b.variant === "standard");
    for (const b of [AI_BUILDS[0], AI_BUILDS[Math.floor(AI_BUILDS.length / 2)], AI_BUILDS[AI_BUILDS.length - 1]]) {
      let lines = [];
      for (const slot of easy.STEPS) {
        const rec = easy.recommend(slot, lines, SHELF, SHELF_BY_ID);
        for (const p of rec.picks) {
          assert.ok(!p.item.open, slot + " open box");
          const checks = build.checkBuild(build.addPart(lines, p.item, SHELF_BY_ID), SHELF_BY_ID);
          assert.ok(!checks.some((c) => c.status === "conflict" || c.status === "check"), slot + " recommends a part that doesn't fit: " + p.item.name);
        }
        const mine = b.lines.find((l) => SHELF_BY_ID.get(l.id).slot === slot);
        if (mine) lines = build.addPart(lines, SHELF_BY_ID.get(mine.id), SHELF_BY_ID);
        else if (slot !== "cooler") assert.fail(b.id + " missing " + slot);
      }
      assert.equal(easy.nextStep(lines, SHELF_BY_ID), null);
    }
    // Following "Best match" from an empty build always ends with a complete, conflict-free computer.
    let lines = [];
    for (let i = 0; i < 10; i++) {
      const slot = easy.nextStep(lines, SHELF_BY_ID);
      if (!slot) break;
      const rec = easy.recommend(slot, lines, SHELF, SHELF_BY_ID);
      assert.ok(rec.picks.length, "no pick for " + slot);
      lines = build.addPart(lines, rec.picks[0].item, SHELF_BY_ID);
    }
    assert.equal(easy.nextStep(lines, SHELF_BY_ID), null);
    assert.ok(!build.checkBuild(lines, SHELF_BY_ID).some((c) => c.status === "conflict" || c.status === "check"));
  });
});
