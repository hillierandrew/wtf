import { useState } from "react";
import { CATS, type Build, type Part } from "@/lib/catalog";
import { copyToClipboard, itemCodesText } from "@/lib/codes";

export function partLine(part: { brand?: string; name: string }) {
  const name = part.name.replace(/\(open\s?box\)/i, "").trim();
  const brand = part.brand?.trim();
  if (!brand || name.toLowerCase().startsWith(brand.toLowerCase())) return name;
  return `${brand} ${name}`;
}

export function buildNames(build: Build) {
  const names: string[] = [];
  for (const cat of CATS) {
    const part = build[cat];
    if (part) names.push(partLine(part));
  }
  return names;
}

/** Raw product names of a build, in CATS order, for looking up item codes (partLine can drop "(Open Box)"). */
export function buildRawNames(build: Build) {
  const names: string[] = [];
  for (const cat of CATS) {
    const part = build[cat];
    if (part) names.push(part.name);
  }
  return names;
}

export function listText(title: string, names: string[]) {
  return [title, ...names.map((name, index) => `${index + 1}. ${name}`)].join("\n");
}

/** Copies ONLY the item codes of the listed products, separated by commas. names are raw product names. */
export function CopyList({ names, codes, className }: { title?: string; names: string[]; codes?: string[]; className?: string }) {
  const [done, setDone] = useState(false);
  if (!names.length && !codes?.length) return null;
  return (
    <button
      type="button"
      className={className ?? "mt-3 h-11 w-full rounded-xl border border-line text-sm"}
      onClick={async (event) => {
        event.stopPropagation();
        try {
          const ok = await copyToClipboard(codes ? codes.map((c) => c.trim()).filter(Boolean).join(", ") : itemCodesText(names));
          if (!ok) return;
          setDone(true);
          window.setTimeout(() => setDone(false), 1400);
        } catch {
          setDone(false);
        }
      }}
    >
      {done ? "Copied" : "Copy list"}
    </button>
  );
}

export function named(parts: Array<Part | undefined>) {
  return parts.filter((part): part is Part => Boolean(part)).map(partLine);
}
