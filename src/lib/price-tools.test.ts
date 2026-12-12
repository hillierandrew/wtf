import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanPoints, lowHigh, priceDirection, qtyOf, sortStores, stockLine } from "./price-tools.ts";

test("direction compares with the previous distinct price", () => {
  assert.deepEqual(priceDirection([["2026-12-01", 100], ["2026-12-11", 120]]), { dir: "up", prev: 100, diff: 20 });
  assert.equal(priceDirection([["2026-12-01", 100], ["2026-12-11", 89.99]]).dir, "down");
  assert.equal(priceDirection([["2026-12-11", 50]]).dir, "flat");
});

test("cleanPoints keeps the latest price per date and drops repeats", () => {
  assert.deepEqual(cleanPoints([["2026-12-02", 10], ["2026-12-01", 10], ["2026-12-02", 12], ["2026-12-03", 12], ["2026-12-04", 9]]), [["2026-12-01", 10], ["2026-12-02", 12], ["2026-12-04", 9]]);
  assert.deepEqual(lowHigh([["a", 3], ["b", 1], ["c", 2]]), { low: 1, high: 3 });
});

test("Ontario stock summary and order", () => {
  const rows = [{ store: "Ottawa", qty: "0" }, { store: "Markham", qty: "10+" }, { store: "Barrie", qty: "2" }];
  assert.equal(qtyOf("10+"), 10);
  assert.deepEqual(sortStores(rows).map((r) => r.store), ["Markham", "Barrie", "Ottawa"]);
  assert.equal(stockLine(rows), "In stock at 2 Ontario stores");
  assert.equal(stockLine(rows, "Ottawa"), "Sold out at Ottawa · in stock at 2 Ontario stores");
  assert.equal(stockLine(rows, "Barrie"), "In stock at Barrie (2) · 1 other Ontario store");
  assert.equal(stockLine([{ store: "Ottawa", qty: "0" }]), "Out of stock across Ontario");
});
