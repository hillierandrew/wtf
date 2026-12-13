import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { QUIET_ZONE, qrDrawing, qrMatrix, qrPayload } from "./qr.ts";

const CODES = ["CPAMD00298", "MBSMSI00337", "MELEX00130", "GPNVD00812", "PSCOR00045", "CSNZX00077", "SSWDG00231", "FNARC00019", "CLDEE00066", "MELEX00131", "KBLOG00002", "MSLOG00003", "MNASU00054", "MNASU00055"];
const list = (n: number) => CODES.slice(0, n).join(", ");

// BCH(15,5) format information, as in ISO/IEC 18004: 5 data bits (EC level + mask) -> 15 bits xor 0x5412.
function formatBits(data: number): number {
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  return ((data << 10) | rem) ^ 0x5412;
}

describe("qrPayload", () => {
  it("is item codes separated by a comma and a space, nothing else", () => {
    assert.equal(qrPayload("A1,B2,C3"), "A1, B2, C3");
    assert.equal(qrPayload("A1, B2, C3"), "A1, B2, C3");
    assert.equal(qrPayload(" A1 ,\nB2 , C3, "), "A1, B2, C3");
    assert.equal(qrPayload("A1,,B2,"), "A1, B2");
    assert.equal(qrPayload(""), "");
    assert.equal(qrPayload(list(3)), "CPAMD00298, MBSMSI00337, MELEX00130");
  });
  it("has no trailing comma, newline or doubled space", () => {
    const out = qrPayload(list(8));
    assert.ok(!/,$/.test(out) && !/\n/.test(out) && !/ {2}/.test(out) && !/,[^ ]/.test(out));
  });
});

describe("qrMatrix", () => {
  for (const n of [1, 3, 8, 12, 14]) {
    it(`is a valid QR symbol for ${n} item code(s)`, () => {
      const m = qrMatrix(list(n));
      assert.equal(m.size, 17 + 4 * m.version);
      // three finder patterns: 7x7 dark ring, light ring, 3x3 dark core
      for (const [r0, c0] of [[0, 0], [0, m.size - 7], [m.size - 7, 0]]) {
        for (let r = 0; r < 7; r++) {
          for (let c = 0; c < 7; c++) {
            const edge = r === 0 || r === 6 || c === 0 || c === 6;
            const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
            assert.equal(m.dark(r0 + r, c0 + c), edge || core, `finder at ${r0},${c0} cell ${r},${c}`);
          }
        }
      }
      // timing patterns alternate between the finders
      for (let i = 8; i < m.size - 8; i++) {
        assert.equal(m.dark(6, i), i % 2 === 0);
        assert.equal(m.dark(i, 6), i % 2 === 0);
      }
      // the always-dark module
      assert.equal(m.dark(m.size - 8, 8), true);
      // both copies of the format information are the same valid BCH word with error level M (00)
      // copy 1 wraps the top-left finder, copy 2 is split between the top-right and bottom-left finders (ISO/IEC 18004 7.9)
      const at1: Array<[number, number]> = [];
      for (let i = 0; i < 15; i++) at1.push(i < 6 ? [i, 8] : i === 6 ? [7, 8] : i === 7 ? [8, 8] : i === 8 ? [8, 7] : [8, 14 - i]);
      const at2: Array<[number, number]> = [];
      for (let i = 0; i < 15; i++) at2.push(i < 8 ? [8, m.size - 1 - i] : [m.size - 15 + i, 8]);
      const word = (cells: Array<[number, number]>) => cells.reduce((acc, [r, c], i) => acc | ((m.dark(r, c) ? 1 : 0) << i), 0);
      const a = word(at1);
      const b = word(at2);
      assert.equal(a, b);
      const mask = [0, 1, 2, 3, 4, 5, 6, 7].find((k) => formatBits((0 << 3) | k) === a);
      assert.notEqual(mask, undefined, "format info is a valid BCH(15,5) word for level M");
    });
  }
  it("grows with the list but stays a small version for a full build", () => {
    assert.ok(qrMatrix(list(1)).version <= 2);
    assert.ok(qrMatrix(list(3)).version <= 3);
    assert.ok(qrMatrix(list(8)).version <= 6);
    assert.ok(qrMatrix(list(14)).version <= 9);
  });
});

describe("qrDrawing", () => {
  it("returns null for an empty list", () => {
    assert.equal(qrDrawing(""), null);
    assert.equal(qrDrawing(" , ,"), null);
  });
  for (const n of [1, 3, 8, 14]) {
    it(`draws ${n} item code(s) as one path with a 4-module quiet zone and whole pixels per module`, () => {
      const d = qrDrawing(list(n), 280);
      assert.ok(d);
      assert.equal(d.payload, list(n));
      assert.equal(d.cells, d.modules + QUIET_ZONE * 2);
      assert.equal(d.px % d.cells, 0, "integer pixels per module");
      assert.ok(d.px <= 280 && d.px / d.cells >= 2);
      // every rectangle in the path stays inside the symbol, never in the quiet zone
      const nums = [...d.path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
      assert.ok(nums.length > 0);
      for (const [x, y, w] of nums) {
        assert.ok(x >= QUIET_ZONE && y >= QUIET_ZONE && y < QUIET_ZONE + d.modules && x + w <= QUIET_ZONE + d.modules);
      }
      // the path paints exactly the dark modules of the matrix
      const m = qrMatrix(d.payload);
      const painted = new Set<string>();
      for (const [x, y, w] of nums) for (let i = 0; i < w; i++) painted.add(`${y - QUIET_ZONE},${x - QUIET_ZONE + i}`);
      let dark = 0;
      for (let r = 0; r < m.size; r++) for (let c = 0; c < m.size; c++) if (m.dark(r, c)) { dark++; assert.ok(painted.has(`${r},${c}`)); }
      assert.equal(painted.size, dark);
    });
  }
});
