import assert from "node:assert/strict";
import test from "node:test";
import { DOOR_CODES, doorFor } from "./door-codes.ts";

const OLD = ["1234", "6969", "5678", "7777", "6767", "6666", "0000", "2000"];
const KEPT = new Set(["2222", "1111", "2223"]);

test("2222 still opens the PC-building store", () => {
  assert.equal(DOOR_CODES.CODES, "2222");
  assert.equal(doorFor("2222"), "codes");
});

test("2223 opens the 3D PC-building store", () => {
  assert.equal(DOOR_CODES.CODES3D, "2223");
  assert.equal(doorFor("2223"), "codes3d");
});

test("1111 opens the bot log", () => {
  assert.equal(DOOR_CODES.BOTS, "1111");
  assert.equal(doorFor("1111"), "bots");
});

test("new codes open their stores", () => {
  assert.equal(doorFor(DOOR_CODES.SITE), "site");
  assert.equal(doorFor(DOOR_CODES.WEB), "site");
  assert.equal(doorFor(DOOR_CODES.PHONE), "phone");
  assert.equal(doorFor(DOOR_CODES.STORE), "store");
  assert.equal(doorFor(DOOR_CODES.SHOW), "glass");
  assert.equal(doorFor(DOOR_CODES.MIND), "spread");
  assert.equal(doorFor(DOOR_CODES.ZERO), "zero");
  assert.equal(doorFor(DOOR_CODES.FIT), "fit");
});

test("old codes and junk are rejected", () => {
  for (const c of OLD) assert.equal(doorFor(c), null, c);
  for (const c of ["", "123", "toString", "__proto__", "9999"]) assert.equal(doorFor(c), null, c);
});

test("codes are unique 4-digit, not obvious patterns", () => {
  const all = Object.values(DOOR_CODES);
  assert.equal(new Set(all).size, all.length);
  for (const c of all) {
    assert.match(c, /^\d{4}$/);
    if (KEPT.has(c)) continue;
    assert.ok(!OLD.includes(c), c);
    const d = [...c].map(Number);
    const steps = new Set([d[1] - d[0], d[2] - d[1], d[3] - d[2]]);
    assert.ok(!(steps.size === 1 && [0, 1, -1].includes([...steps][0])), c + " is a run or repeat");
    assert.ok(new Set(c).size >= 3, c + " repeats digits");
  }
});
