import { useState } from "react";
import { CATS, type Build, type Part } from "@/lib/catalog";
import type { CodeRef } from "@/lib/codes";
import { copyToClipboard, itemCodesText } from "@/lib/codes";
import { QrButton } from "@/components/qr-button";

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

/** Raw products of a build, in CATS order, for looking up item codes by product id. */
export function buildRefs(build: Build): CodeRef[] {
  const refs: CodeRef[] = [];
  for (const cat of CATS) {
    const part = build[cat];
    if (part) refs.push(part);
  }
  return refs;
}

/** Copies ONLY the item codes of the listed products, separated by commas. names are raw product names;
 *  items, when given, are the products themselves, so each one's own item code is used. */
export function CopyList({ names, codes, items, className, label }: { title?: string; names: string[]; codes?: string[]; items?: CodeRef[]; className?: string; label?: string }) {
  const [done, setDone] = useState(false);
  if (!names.length && !codes?.length) return null;
  const text = codes ? codes.map((c) => c.trim()).filter(Boolean).join(", ") : itemCodesText(items ?? names);
  return (
    <>
    <button
      type="button"
      className={className ?? "mt-3 h-11 w-full rounded-xl border border-line text-sm"}
      onClick={async (event) => {
        event.stopPropagation();
        try {
          const ok = await copyToClipboard(text);
          if (!ok) return;
          setDone(true);
          window.setTimeout(() => setDone(false), 1400);
        } catch {
          setDone(false);
        }
      }}
    >
      {done ? "Copied ✓" : (label ?? "Copy list")}
    </button>
    {label ? null : <QrButton text={text} />}
    </>
  );
}

export function named(parts: Array<Part | undefined>) {
  return parts.filter((part): part is Part => Boolean(part)).map(partLine);
}
