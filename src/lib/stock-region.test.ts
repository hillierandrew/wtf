import assert from "node:assert/strict";
import test from "node:test";
import { HOME_STORE, STORES_905, parseScope, scopeRows, stockRank, summarize } from "./stock-region.ts";

const rows = [
  { store: "Ottawa", qty: "9" },
  { store: "Brampton", qty: "2" },
  { store: "Mississauga", qty: "3" },
  { store: "Markham", qty: "5" },
  { store: "Barrie", qty: "0" },
];

test("905 list starts with Mississauga and only uses real branch names", () => {
  assert.equal(STORES_905[0], HOME_STORE);
  assert.ok(!STORES_905.some((s) => /canada|ican|armoury/i.test(s)));
  assert.ok(!(STORES_905 as readonly string[]).includes("Ottawa"));
});

test("scope defaults to 905", () => {
  assert.equal(parseScope(null), "905");
  assert.equal(parseScope("junk"), "905");
  assert.equal(parseScope("all"), "all");
});

test("Mississauga always sorts first; 905 hides far stores", () => {
  assert.deepEqual(scopeRows(rows, "905").map((r) => r.store), ["Mississauga", "Markham", "Brampton"]);
  assert.deepEqual(scopeRows(rows, "all").map((r) => r.store), ["Mississauga", "Ottawa", "Markham", "Brampton", "Barrie"]);
});

test("lines", () => {
  assert.equal(summarize(rows, "905").line, "In stock at Mississauga (3) · 2 other 905 stores too");
  assert.equal(summarize(rows, "all").line, "In stock at Mississauga (3) · 3 other stores too");
  const notHome = rows.map((r) => (r.store === HOME_STORE ? { ...r, qty: "0" } : r));
  assert.equal(summarize(notHome, "905").line, "Not at Mississauga · 2 other 905 stores have it");
  const farOnly = [{ store: "Mississauga", qty: "0" }, { store: "Ottawa", qty: "1" }];
  assert.equal(summarize(farOnly, "905").line, "Not at Mississauga · none in 905");
  assert.equal(summarize(farOnly, "all").line, "Not at Mississauga · 1 other store has it");
  assert.equal(summarize([{ store: "Mississauga", qty: "0" }], "all").line, "Sold out at every store");
  assert.equal(summarize(null, "905").line, "Stock not checked yet");
});

test("rank: home stock > other store > none > unchecked", () => {
  assert.equal(stockRank(rows, "905"), 3);
  assert.equal(stockRank([{ store: "Brampton", qty: "1" }], "905"), 2);
  assert.equal(stockRank([{ store: "Ottawa", qty: "1" }], "905"), 1);
  assert.equal(stockRank(null, "905"), 0);
});
