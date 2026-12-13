// QR code helpers. The encoder is the battle-tested "qrcode" package; this file only fixes the payload and draws the
// matrix as ONE crisp SVG path with a full 4-module white quiet zone (the ISO/IEC 18004 minimum), pure black on pure white.
import QRCode from "qrcode";

export const QUIET_ZONE = 4;

/** The exact text a list's QR code carries: item codes separated by a comma and a space, "CODE1, CODE2, CODE3".
 *  Splits on commas, whitespace and newlines, drops empties, no trailing comma, no extra text. */
export function qrPayload(text: string): string {
  return text
    .split(/[\s,;]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

export type QrMatrix = { size: number; version: number; dark: (row: number, col: number) => boolean };

/** Builds the QR matrix. Error correction M (15%): dense enough for 10+ item codes, forgiving enough for any phone. */
export function qrMatrix(text: string): QrMatrix {
  const code = QRCode.create(text, { errorCorrectionLevel: "M" });
  const { size, data } = code.modules;
  return { size, version: code.version, dark: (row, col) => data[row * size + col] === 1 };
}

export type QrDrawing = { payload: string; version: number; modules: number; cells: number; px: number; path: string };

/** Everything needed to draw the code: one SVG path in module units (viewBox 0 0 cells cells, quiet zone included) and the
 *  integer pixel size to show it at (a whole number of pixels per module, at most maxPx wide). */
export function qrDrawing(text: string, maxPx = 280): QrDrawing | null {
  const payload = qrPayload(text);
  if (!payload) return null;
  const matrix = qrMatrix(payload);
  const cells = matrix.size + QUIET_ZONE * 2;
  const perModule = Math.max(2, Math.floor(maxPx / cells));
  let path = "";
  for (let row = 0; row < matrix.size; row++) {
    let col = 0;
    while (col < matrix.size) {
      if (!matrix.dark(row, col)) {
        col++;
        continue;
      }
      let end = col;
      while (end < matrix.size && matrix.dark(row, end)) end++;
      path += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h${end - col}v1h-${end - col}z`;
      col = end;
    }
  }
  return { payload, version: matrix.version, modules: matrix.size, cells, px: cells * perModule, path };
}
