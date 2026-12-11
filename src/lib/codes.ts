import cases from "@/data/cases.json";
import cpus from "@/data/cpus.json";
import desktops from "@/data/desktops.json";
import drives from "@/data/hard-drives.json";
import gpus from "@/data/gpus.json";
import keys from "@/data/keyboards-mice.json";
import memory from "@/data/memory.json";
import monitors from "@/data/monitors.json";
import mounts from "@/data/mounts.json";
import ssds from "@/data/ssds.json";
import boards from "@/data/motherboards.json";
import cooling from "@/data/cooling.json";
import psus from "@/data/psus.json";
import accessories from "@/data/case-accessories.json";
import controllers from "@/data/controllers.json";
import sound from "@/data/sound.json";

// Store product ids and item codes, looked up by product name. The older parts list has no ccId,
// so shelves built from it find their codes here. Codes come from the price data (itemCode field).
type Row = { name: string; ccId?: string; itemCode?: string };
type Codes = { ccIds: string[]; itemCodes: string[] };

const BY_NAME = new Map<string, Codes>();

function key(name: string): string {
  return name.replace(/\s+/g, " ").trim().toLowerCase();
}

for (const list of [cpus, gpus, memory, ssds, drives, monitors, mounts, cases, desktops, keys, boards, cooling, psus, accessories, controllers, sound] as Row[][]) {
  for (const row of list) {
    if (!row.ccId && !row.itemCode) continue;
    const k = key(row.name);
    const have = BY_NAME.get(k) ?? { ccIds: [], itemCodes: [] };
    if (row.ccId && !have.ccIds.includes(row.ccId)) have.ccIds.push(row.ccId);
    if (row.itemCode && !have.itemCodes.includes(row.itemCode)) have.itemCodes.push(row.itemCode);
    BY_NAME.set(k, have);
  }
}

export function codesFor(name: string): Codes | null {
  return BY_NAME.get(key(name)) ?? BY_NAME.get(key(name.replace(/\(open box\)/i, ""))) ?? null;
}

/** Lowercase text to add to a search string: every ccId and item code for this product name. */
export function codeBlob(name: string): string {
  const found = codesFor(name);
  return found ? [...found.ccIds, ...found.itemCodes].join(" ").toLowerCase() : "";
}

/** The item code to show, or null when none is known (or the name is shared by products with different codes). */
export function itemCodeFor(name: string): string | null {
  const found = codesFor(name);
  return found && found.itemCodes.length === 1 ? found.itemCodes[0] : null;
}

/** Item codes for copying, comma separated, one per entry in the order given (repeat an entry to repeat its code).
 *  Entries with no known item code, or a name shared by products with different codes, are left out.
 *  Never falls back to a name or product id. Copying does not display anything. */
export function itemCodesText(names: Iterable<string>): string {
  const codes: string[] = [];
  for (const name of names) {
    const code = itemCodeFor(name)?.trim();
    if (code) codes.push(code);
  }
  return codes.join(", ");
}

/** Copy text to the clipboard, with a hidden-textarea fallback when the clipboard API is refused. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall through */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
