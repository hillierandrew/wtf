import stamp from "@/data/last-updated.json";
import { formLabel, lowerLabel, money, SLOT_BY_ID, type Status } from "@/lib/pc-build";
import type { ShelfItem } from "@/lib/pc-parts";

// Small pieces shared by the store 2222 builder screens.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Shelf list date, from the catalog stamp. "2026-12-11" becomes "Dec 11, 2026". */
export const LIST_DATE = (() => {
  const [y, m, d] = stamp.lastUpdated.split("-");
  return `${MONTHS[Number(m) - 1] ?? m} ${Number(d)}, ${y}`;
})();

export const STATUS_LABEL: Record<Status, string> = { conflict: "Conflict", check: "Double-check", ok: "Matches", unknown: "Not checked" };
export const STATUS_TONE: Record<Status, string> = {
  conflict: "border-danger/50 bg-danger/10 text-danger",
  check: "border-[#ef4444] bg-[#dc2626]/20 text-fg",
  ok: "border-ok/50 bg-ok/10 text-ok",
  unknown: "border-line bg-subtle text-muted",
};

export function priceLabel(item: ShelfItem) {
  if (item.missingPrice) return "No price";
  return (item.fromPrice ? "From " : "") + money(item.price);
}

export function chips(item: ShelfItem): string[] {
  const out: string[] = [];
  const src = (s: "name" | "parts list") => (s === "name" ? "" : " (parts list)");
  if (item.socket) out.push("Socket " + item.socket.value + src(item.socket.source));
  if (item.ram) out.push(item.ram.value + src(item.ram.source));
  if (item.boardForm) out.push(formLabel(item.boardForm.value) + src(item.boardForm.source));
  if (item.sodimm) out.push("Laptop memory (SODIMM)");
  if (item.slot === "case" && item.caseForms.length) out.push("Name lists " + item.caseForms.map(formLabel).join(", "));
  if (item.coolerSockets.length) out.push("Name lists " + item.coolerSockets.join(", "));
  if (item.slot === "psu" && item.watts) out.push(item.watts + "W");
  if (item.slot === "storage" && item.gb) out.push(item.gb >= 1000 ? item.gb / 1000 + " TB" : item.gb + " GB");
  if (item.slot === "memory" && item.gb) out.push(item.gb + " GB");
  if (item.slot === "gpu" && item.vram) out.push(item.vram + " GB");
  if (item.slot === "monitor" && item.res) out.push(item.res);
  if (item.slot === "monitor" && item.hz) out.push(item.hz + " Hz");
  if (item.includes.length) out.push("Includes " + item.includes.map((s) => lowerLabel(SLOT_BY_ID.get(s)?.label ?? s)).join(", "));
  if (item.coolerIncluded) out.push("Name says it comes with a cooler");
  if (item.open) out.push("Open box");
  return out;
}

export function Badge({ status, children }: { status: Status; children?: React.ReactNode }) {
  return <span className={"inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium " + STATUS_TONE[status]}>{children ?? STATUS_LABEL[status]}</span>;
}

