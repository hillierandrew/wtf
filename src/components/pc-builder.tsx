import { useEffect, useMemo, useRef, useState } from "react";
import { OntarioStock, PriceInfo, StockScopeSwitch } from "@/components/price-info";
import { CodeLabel, useShowCodes } from "@/components/item-code";
import { Prices } from "@/components/prices";
import { copyToClipboard } from "@/lib/codes";
import { QrButton } from "@/components/qr-button";
import {
  addPart,
  buildText,
  orderCodesText,
  candidateStatus,
  checkBuild,
  coveredBy,
  decodeBuild,
  encodeBuild,
  formLabel,
  lowerLabel,
  missingSlots,
  money,
  removePart,
  sanitize,
  setQty,
  shortName,
  SLOT_BY_ID,
  SLOTS,
  summaryHeadline,
  buildFacts,
  swapPart,
  totals,
  MAX_QTY,
  type Check,
  type Line,
  type SlotDef,
  type SlotId,
} from "@/lib/pc-build";
import { SHELF, SHELF_BY_ID, type ShelfItem } from "@/lib/pc-parts";
import { Badge, chips, LIST_DATE, priceLabel, STATUS_LABEL } from "@/components/pc-bits";
import { AiBuilds, EasyFlow } from "@/components/pc-easy-ui";
import { Five } from "@/components/five";
import { measureFor, PartLook } from "@/components/part-look";
import { nextStep, recommend, STEPS, type Pick } from "@/lib/pc-easy";

const SAVE_KEY = "drew-2222-build-v1";
const PAGE = 40;

const GROUPS: { id: SlotDef["group"]; title: string; blurb: string }[] = [
  { id: "core", title: "Core parts", blurb: "What a desktop needs. Pick one of each, or more memory and storage." },
  { id: "extra", title: "Inside the case", blurb: "Fans, cooling parts, cables, case add-ons and expansion cards." },
  { id: "desk", title: "Desk setup", blurb: "Monitors, mounts, keyboards, mice and the rest of the desk." },
  { id: "prebuilt", title: "Or start from a prebuilt", blurb: "A finished desktop from the shelf instead of separate parts." },
];

const SLOT_ITEMS = new Map<SlotId, ShelfItem[]>();
for (const item of SHELF) {
  const list = SLOT_ITEMS.get(item.slot) ?? [];
  list.push(item);
  SLOT_ITEMS.set(item.slot, list);
}
const NO_ITEMS: ShelfItem[] = [];
const LIVE_SLOTS = SLOTS.filter((slot) => (SLOT_ITEMS.get(slot.id)?.length ?? 0) > 0);

type Facet = { key: string; label: string; value: (item: ShelfItem) => string | null };

function facetsFor(slot: SlotId): Facet[] {
  const kind: Facet = { key: "kind", label: "Kind", value: (i) => i.kind || null };
  switch (slot) {
    case "cpu":
      return [
        { key: "socket", label: "Socket", value: (i) => i.socket?.value ?? (i.includes.length ? null : "Not in data") },
        { key: "type", label: "Type", value: (i) => (i.includes.length ? "Combo bundle" : "CPU only") },
      ];
    case "motherboard":
      return [
        { key: "socket", label: "Socket", value: (i) => i.socket?.value ?? "Not in data" },
        { key: "ram", label: "Memory", value: (i) => i.ram?.value ?? "Not in data" },
        { key: "form", label: "Size", value: (i) => (i.boardForm ? formLabel(i.boardForm.value) : "Not in data") },
      ];
    case "memory":
      return [
        { key: "ram", label: "Type", value: (i) => i.ram?.value ?? "Not in data" },
        { key: "fit", label: "For", value: (i) => (i.sodimm ? "Laptop (SODIMM)" : "Desktop") },
        { key: "gb", label: "Capacity", value: (i) => (i.gb ? i.gb + " GB" : null) },
      ];
    case "gpu":
      return [kind, { key: "vram", label: "Memory", value: (i) => (i.vram ? i.vram + " GB" : null) }];
    case "storage":
      return [
        { key: "type", label: "Type", value: (i) => (i.cat === "hdd" ? "Hard drive" : "SSD") },
        kind,
        { key: "gen", label: "Interface", value: (i) => i.gen },
      ];
    case "psu":
      return [{ key: "watts", label: "Wattage", value: (i) => (i.watts ? i.watts + "W" : "Not in data") }];
    case "case":
      return [kind, { key: "forms", label: "Name lists", value: (i) => (i.caseForms.length ? i.caseForms.map(formLabel).join(", ") : "No size in name") }];
    case "monitor":
      return [kind, { key: "res", label: "Resolution", value: (i) => i.res }, { key: "hz", label: "Refresh", value: (i) => (i.hz ? i.hz + " Hz" : null) }];
    default:
      return [kind];
  }
}

type SortId = "price-asc" | "price-desc" | "name" | "size-desc";
function sortsFor(slot: SlotId): { id: SortId; label: string }[] {
  const base: { id: SortId; label: string }[] = [
    { id: "price-asc", label: "Lowest price" },
    { id: "price-desc", label: "Highest price" },
    { id: "name", label: "Name A to Z" },
  ];
  if (slot === "memory" || slot === "storage") base.push({ id: "size-desc", label: "Most capacity" });
  if (slot === "psu") base.push({ id: "size-desc", label: "Most watts" });
  if (slot === "gpu") base.push({ id: "size-desc", label: "Most video memory" });
  if (slot === "monitor") base.push({ id: "size-desc", label: "Highest refresh" });
  return base;
}
function sizeOf(item: ShelfItem): number | null {
  if (item.slot === "psu") return item.watts;
  if (item.slot === "gpu") return item.vram;
  if (item.slot === "monitor") return item.hz;
  return item.gb;
}
function compare(a: ShelfItem, b: ShelfItem, sort: SortId): number {
  const pa = a.missingPrice ? Infinity : a.price;
  const pb = b.missingPrice ? Infinity : b.price;
  if (sort === "price-desc") return (b.missingPrice ? -1 : b.price) - (a.missingPrice ? -1 : a.price) || a.name.localeCompare(b.name);
  if (sort === "name") return a.name.localeCompare(b.name);
  if (sort === "size-desc") {
    const sa = sizeOf(a);
    const sb = sizeOf(b);
    if (sa == null && sb == null) return pa - pb;
    if (sa == null) return 1;
    if (sb == null) return -1;
    return sb - sa || pa - pb;
  }
  return pa - pb || a.name.localeCompare(b.name);
}

function loadSaved(): Line[] {
  try {
    return sanitize(JSON.parse(localStorage.getItem(SAVE_KEY) || "[]"), SHELF_BY_ID);
  } catch {
    return [];
  }
}

type Picker = { slot: SlotId; replace: string | null };

export function PcBuilder({ onLock }: { onLock: () => void }) {
  const showCodes = useShowCodes();
  const [tab, setTab] = useState<"easy" | "ai" | "build" | "look" | "products">("easy");
  const [five, setFive] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [note, setNote] = useState("");
  const [manual, setManual] = useState<string | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [loadText, setLoadText] = useState("");
  const [loadError, setLoadError] = useState("");
  const summaryRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setLines(loadSaved());
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(lines));
    } catch {
      /* the build still works for this visit */
    }
  }, [lines, loaded]);
  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(""), 2400);
    return () => window.clearTimeout(timer);
  }, [note]);

  const checks = useMemo(() => checkBuild(lines, SHELF_BY_ID), [lines]);
  const total = useMemo(() => totals(lines, SHELF_BY_ID), [lines]);
  const missing = useMemo(() => missingSlots(lines, SHELF_BY_ID), [lines]);
  const covered = useMemo(() => coveredBy(lines, SHELF_BY_ID), [lines]);
  const head = summaryHeadline(checks);
  const next = useMemo(() => nextStep(lines, SHELF_BY_ID), [lines]);

  function pick(item: ShelfItem) {
    setLines((current) => (picker?.replace ? swapPart(current, picker.replace, item, SHELF_BY_ID) : addPart(current, item, SHELF_BY_ID)));
    setNote((picker?.replace ? "Swapped in " : "Added ") + shortName(item));
    setPicker((current) => (current ? { slot: item.slot, replace: null } : null));
  }

  async function copy(text: string, done: string) {
    // drew.wtf shows the site inside a cross-origin frame, where the clipboard API is blocked by permissions policy.
    // copyToClipboard falls back to a hidden textarea + execCommand("copy"), which still works there.
    if (await copyToClipboard(text)) setNote(done);
    else setManual(text);
  }

  async function share() {
    const text = buildText(lines, SHELF_BY_ID);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "PC build", text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copy(text, "Build copied");
  }

  function loadCode() {
    const decoded = decodeBuild(loadText);
    if (!decoded) {
      setLoadError("That isn't a build code. It starts with PC2222-.");
      return;
    }
    const clean = sanitize(decoded, SHELF_BY_ID);
    if (!clean.length && decoded.length) {
      setLoadError("None of the parts in that code are on the shelf now.");
      return;
    }
    setLines(clean);
    setLoadOpen(false);
    setLoadText("");
    setLoadError("");
    setNote(clean.length < decoded.length ? "Loaded. " + (decoded.length - clean.length) + " part(s) are no longer on the shelf." : "Build loaded");
  }

  const checksFor = (id: string) => checks.filter((c) => c.ids.includes(id) && c.status !== "ok");

  return (
    <div className="store-2222 edge-in fixed inset-0 z-30 flex min-h-0 flex-col overflow-hidden bg-bg text-fg">
      {five ? (
        <div className="fixed inset-0 z-40 overflow-y-auto overflow-x-hidden bg-bg pl-[var(--sa-l)] pr-[var(--sa-r)] pt-[var(--sa-t)]" data-testid="five-overlay" role="dialog" aria-modal="true" aria-label="Five minutes">
          <div className="mx-auto flex min-h-full max-w-2xl flex-col">
            <Five onClose={() => setFive(false)} />
          </div>
        </div>
      ) : null}
      <header className="s2222-head shrink-0 ml-[calc(var(--in-l)*-1)] mr-[calc(var(--in-r)*-1)] border-b border-line pl-[calc(var(--in-l)+1rem)] pr-[calc(var(--in-r)+1rem)] pt-[max(0.75rem,var(--in-t))]">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onLock} className="text-base text-muted" data-testid="lock">
            Lock
          </button>
          <StockScopeSwitch className="ml-auto" />
          <p className="text-sm text-muted" data-testid="header-total">
            {total.count} {total.count === 1 ? "part" : "parts"} · {money(total.total)}
          </p>
        </div>
        <h1 className={"font-display font-medium leading-none " + (tab === "easy" ? "mt-1 text-3xl" : "mt-2 text-4xl")}>PC builder</h1>
        {tab === "easy" ? null : (
          <p className="mt-2 text-sm text-muted">
            {tab === "look"
              ? "Look up one kind of part. Specs are on the card. The price math, when this shelf has one, sits under the price."
              : "2222. Build a PC from the parts on this site, with shelf prices and item codes. Easy walks you through it, AI builds are ready to go, Advanced shows every part."}
          </p>
        )}
        <div className="mt-3 flex gap-1 overflow-x-auto" role="tablist">
          <button type="button" onClick={() => setFive(true)} data-testid="five-tab" className="h-11 shrink-0 rounded-t-2xl border border-b-0 border-[#ef4444] bg-[#3b1214] px-4 text-sm font-bold text-[#fecaca]">
            ⏱️ Five minutes
          </button>
          {(["easy", "ai", "build", "look", "products"] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              data-tab={id}
              className={"h-11 shrink-0 rounded-t-2xl px-4 text-sm " + (tab === id ? "border border-b-0 border-line bg-elevated font-medium" : "text-muted")}
            >
              {TAB_LABEL[id]}
            </button>
          ))}
        </div>
      </header>

      {tab === "easy" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <EasyFlow lines={lines} setLines={setLines} tools={{ copy, share }} onAi={() => setTab("ai")} onAdvanced={() => setTab("build")} onFive={() => setFive(true)} />
        </div>
      ) : tab === "ai" ? (
        <div className="min-h-0 flex-1 overflow-y-auto" data-testid="ai-scroll">
          <AiBuilds lines={lines} setLines={setLines} onUse={() => setTab("easy")} onCustomize={() => setTab("build")} />
        </div>
      ) : tab === "look" ? (
        <div className="min-h-0 flex-1">
          <PartLook
            onAdd={(item) => {
              setLines((current) => addPart(current, item, SHELF_BY_ID));
              setNote("Added " + shortName(item));
            }}
          />
        </div>
      ) : tab === "products" ? (
        <div className="min-h-0 flex-1">
          <Prices
            onClose={() => setTab("build")}
            title="Item codes"
            blurb="Every product with its item code. Search by name, item code (part of one works) or product ID."
            placeholder="Item code like RTARU00314, a product ID, or a name"
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto" data-testid="build-scroll">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-4 pb-28 lg:grid-cols-[minmax(0,1fr)_380px] lg:pb-8">
            <div className="min-w-0 space-y-6">
              {next ? (
                <div className="rounded-2xl border-2 border-accent bg-elevated p-3" data-testid="next-banner">
                  <p className="text-sm text-muted">{8 - missing.filter((m) => STEPS.includes(m.slot)).length} of 8 main parts picked</p>
                  <button type="button" onClick={() => setPicker({ slot: next, replace: null })} className="mt-2 min-h-12 w-full rounded-xl bg-accent px-4 text-base font-semibold text-accent-fg">
                    Next: add {lowerLabel(SLOT_BY_ID.get(next)?.label ?? next)} →
                  </button>
                </div>
              ) : null}
              {GROUPS.map((group) => {
                const slots = LIVE_SLOTS.filter((slot) => slot.group === group.id);
                if (!slots.length) return null;
                return (
                  <section key={group.id}>
                    <h2 className="text-xl font-semibold">{group.title}</h2>
                    <p className="text-sm text-muted">{group.blurb}</p>
                    <ul className="mt-3 space-y-2">
                      {slots.map((slot) => {
                        const picked = lines.filter((line) => SHELF_BY_ID.get(line.id)?.slot === slot.id);
                        const by = covered.get(slot.id);
                        const count = SLOT_ITEMS.get(slot.id)?.length ?? 0;
                        return (
                          <li key={slot.id} data-slot={slot.id} data-next={slot.id === next ? "true" : undefined} className={"rounded-2xl border bg-elevated p-3 " + (slot.id === next ? "border-accent ring-2 ring-accent/40" : "border-line")}>
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="text-base font-semibold">
                                  {slot.label}
                                  {slot.id === next ? <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-accent-fg">Add this next</span> : null}
                                </h3>
                                <p className="text-xs text-muted">
                                  {count} on the shelf. {slot.hint}
                                </p>
                              </div>
                              {total.bySlot[slot.id] ? <span className="shrink-0 text-sm font-semibold tabular-nums">{money(total.bySlot[slot.id] ?? 0)}</span> : null}
                            </div>
                            {by && !picked.some((line) => line.id === by.id) ? (
                              <p className="mt-2 rounded-xl bg-subtle px-3 py-2 text-sm">
                                {by.coolerIncluded && slot.id === "cooler" ? "The CPU's name says it comes with a cooler: " : "Included with "}
                                <span className="font-medium">{shortName(by)}</span>
                              </p>
                            ) : null}
                            {picked.map((line) => {
                              const item = SHELF_BY_ID.get(line.id);
                              if (!item) return null;
                              const own = checksFor(item.id);
                              return (
                                <div key={line.id} data-picked={item.id} className="mt-3 rounded-xl border border-line bg-bg p-3">
                                  <p className="text-base font-medium leading-snug">{item.name}</p>
                                  <CodeLabel code={item.itemCode} className="mt-1 block text-sm text-muted" />
                                  {showCodes && !item.itemCode ? <span className="mt-1 block text-xs text-muted">No item code in the data</span> : null}
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {chips(item).map((chip) => (
                                      <span key={chip} className="rounded-full bg-subtle px-2 py-0.5 text-xs">
                                        {chip}
                                      </span>
                                    ))}
                                  </div>
                                  {own.length ? (
                                    <ul className="mt-2 space-y-1">
                                      {own.map((c) => (
                                        <li key={c.key} className="text-xs">
                                          <Badge status={c.status} /> <span className="ml-1">{c.title}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  ) : null}
                                  <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <span className="mr-auto text-lg font-semibold tabular-nums" data-price={item.missingPrice ? "" : String(item.price)} data-qty={line.qty}>
                                      <PriceInfo ccId={item.ccId} name={item.name} price={item.price}>{priceLabel(item)}</PriceInfo>{" "}
                                      <OntarioStock ccId={item.ccId} name={item.name} price={item.price} className="font-normal" />
                                      {line.qty > 1 && !item.missingPrice ? <span className="ml-1 text-sm font-normal text-muted">× {line.qty} = {money((Math.round(item.price * 100) * line.qty) / 100)}</span> : null}
                                    </span>
                                    {slot.multi ? (
                                      <span className="flex items-center overflow-hidden rounded-full border border-line">
                                        <button type="button" aria-label="One less" disabled={line.qty <= 1} onClick={() => setLines((c) => setQty(c, item.id, line.qty - 1, SHELF_BY_ID))} className="h-10 w-10 text-lg disabled:opacity-30">
                                          −
                                        </button>
                                        <span className="w-6 text-center text-sm tabular-nums" data-testid="qty">{line.qty}</span>
                                        <button type="button" aria-label="One more" disabled={line.qty >= MAX_QTY} onClick={() => setLines((c) => setQty(c, item.id, line.qty + 1, SHELF_BY_ID))} className="h-10 w-10 text-lg disabled:opacity-30">
                                          +
                                        </button>
                                      </span>
                                    ) : null}
                                    <button type="button" onClick={() => setPicker({ slot: slot.id, replace: item.id })} className="h-10 rounded-full border border-line px-4 text-sm">
                                      Swap
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setLines((c) => removePart(c, item.id));
                                        setNote("Removed " + shortName(item));
                                      }}
                                      className="h-10 rounded-full border border-line px-4 text-sm"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                            {!picked.length || slot.multi ? (
                              <button type="button" onClick={() => setPicker({ slot: slot.id, replace: null })} className={"mt-3 h-11 w-full rounded-xl text-sm font-medium " + (picked.length ? "border border-line" : "bg-accent text-accent-fg")}>
                                {picked.length ? "Add another" : "Choose " + lowerLabel(slot.label)}
                              </button>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>

            <aside ref={summaryRef} className="min-w-0 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-15rem)] lg:self-start lg:overflow-y-auto lg:rounded-3xl" data-testid="summary">
              <div className="rounded-3xl border border-line bg-elevated p-4">
                <h2 className="text-xl font-semibold">Build summary</h2>
                <p className="mt-1 text-4xl font-semibold tabular-nums" data-testid="total" data-cents={total.cents}>
                  {money(total.total)}
                </p>
                <p className="text-xs text-muted">
                  Sum of shelf prices from {LIST_DATE} × quantity. Taxes and shipping not included.
                  {total.unpriced ? " " + total.unpriced + " part(s) have no price and aren't counted." : ""}
                  {total.fromPrices ? " " + total.fromPrices + " part(s) use a starting (from) price, not a single shelf price." : ""}
                </p>
                {lines.length ? <p className="mt-2 text-sm font-medium leading-snug" data-testid="build-facts">{buildFacts(lines, SHELF_BY_ID)}</p> : null}
                {lines.length ? (
                  <ul className="mt-3 divide-y divide-line text-sm" data-testid="summary-lines">
                    {SLOTS.flatMap((slot) =>
                      lines
                        .filter((line) => SHELF_BY_ID.get(line.id)?.slot === slot.id)
                        .map((line) => {
                          const item = SHELF_BY_ID.get(line.id)!;
                          return (
                            <li key={line.id} className="py-2">
                              <div className="flex justify-between gap-3">
                                <span className="text-xs text-muted">{slot.label}{line.qty > 1 ? " × " + line.qty : ""}</span>
                                <span className="shrink-0 tabular-nums">{item.missingPrice ? "No price" : money((Math.round(item.price * 100) * line.qty) / 100)}</span>
                              </div>
                              <p className="leading-snug">{item.name}</p>
                              <CodeLabel code={item.itemCode} className="block text-xs text-muted" />
                            </li>
                          );
                        }),
                    )}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-muted">Nothing picked yet. Choose a part in any slot to start.</p>
                )}

                <div className="mt-4">
                  <h3 className="text-sm font-semibold">Compatibility</h3>
                  <p className="mt-1 text-sm" data-testid="headline">
                    <Badge status={head.status}>{head.status === "ok" || head.status === "unknown" ? (checks.length ? "No conflicts found" : "Nothing yet") : STATUS_LABEL[head.status]}</Badge> <span className="ml-1">{head.text}</span>
                  </p>
                  {checks.length ? (
                    <ul className="mt-2 space-y-2" data-testid="checks">
                      {checks
                        .slice()
                        .sort((a, b) => order(b) - order(a))
                        .map((c) => (
                          <CheckRow key={c.key} check={c} />
                        ))}
                    </ul>
                  ) : null}
                  {missing.length && lines.length ? (
                    <div className="mt-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Not picked yet</h4>
                      <ul className="mt-1 space-y-1 text-sm" data-testid="missing">
                        {missing.map((m) => (
                          <li key={m.slot}>
                            <button type="button" onClick={() => setPicker({ slot: m.slot, replace: null })} className="text-left underline decoration-line underline-offset-2">
                              {SLOT_BY_ID.get(m.slot)?.label}
                            </button>
                            {m.note ? <span className="text-xs text-muted"> · {m.note}</span> : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  <p className="mt-3 text-xs text-muted">
                    Checks use only what this site's data says: sockets, memory type and board size from product names and the site's parts list, and sockets or board sizes a cooler or case name lists. Power supply size uses the site's own power table for the graphics card (minimum and comfortable watts); a card not in that table isn't checked. The data has no part dimensions, clearances, slot counts or BIOS details, so those are never checked. "Matches" covers that one fact, not the whole part.
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button type="button" disabled={!lines.length} onClick={() => copy(orderCodesText(lines, SHELF_BY_ID), "Item codes copied")} className="h-11 rounded-xl bg-accent text-sm font-medium text-accent-fg disabled:opacity-40">
                    Copy list
                  </button>
                  <QrButton text={orderCodesText(lines, SHELF_BY_ID)} showCodes className="h-11 rounded-xl border border-line bg-elevated text-sm font-medium" />
                  <button type="button" disabled={!lines.length} onClick={share} className="h-11 rounded-xl border border-line text-sm disabled:opacity-40">
                    Share
                  </button>
                  <button type="button" disabled={!lines.length} onClick={() => copy(encodeBuild(lines), "Build code copied")} className="h-11 rounded-xl border border-line text-sm disabled:opacity-40">
                    Copy build code
                  </button>
                  <button type="button" onClick={() => setLoadOpen((v) => !v)} className="h-11 rounded-xl border border-line text-sm">
                    Load a code
                  </button>
                  <button
                    type="button"
                    disabled={!lines.length}
                    onClick={() => {
                      if (window.confirm("Clear every part from this build?")) {
                        setLines([]);
                        setNote("Build cleared");
                      }
                    }}
                    className="col-span-2 h-11 rounded-xl border border-line text-sm disabled:opacity-40"
                  >
                    Clear build
                  </button>
                </div>
                {loadOpen ? (
                  <div className="mt-3 space-y-2">
                    <textarea value={loadText} onChange={(e) => setLoadText(e.target.value)} placeholder="Paste a code that starts with PC2222-" rows={3} className="w-full rounded-xl border border-line bg-bg p-2 text-sm outline-none" />
                    {loadError ? <p className="text-sm text-danger">{loadError}</p> : null}
                    <button type="button" onClick={loadCode} className="h-11 w-full rounded-xl bg-accent text-sm font-medium text-accent-fg">
                      Load build
                    </button>
                  </div>
                ) : null}
                <p className="mt-3 text-xs text-muted">Your build saves on this device and comes back when you return to 2222.</p>
              </div>
            </aside>
          </div>
        </div>
      )}

      {tab === "build" ? (
        <div className="shrink-0 border-t border-line bg-elevated px-4 py-2 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-lg font-semibold tabular-nums" data-testid="bar-total">{money(total.total)}</p>
              <p className="truncate text-xs text-muted">{head.text}</p>
            </div>
            <button type="button" onClick={() => summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="h-10 shrink-0 rounded-full bg-accent px-4 text-sm text-accent-fg">
              Summary
            </button>
          </div>
        </div>
      ) : null}

      {picker ? <PickerPanel picker={picker} lines={lines} onPick={pick} onClose={() => setPicker(null)} onSlot={(slot) => setPicker({ slot, replace: null })} /> : null}

      {manual != null ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 edge-dialog sm:items-center" role="dialog" aria-label="Copy">
          <div className="w-full max-w-lg rounded-3xl border border-line bg-elevated p-4">
            <p className="text-base font-semibold">Copy this</p>
            <p className="text-sm text-muted">This browser didn't allow automatic copying. Select the text and copy it.</p>
            <textarea readOnly value={manual} rows={8} onFocus={(e) => e.currentTarget.select()} autoFocus className="mt-2 w-full rounded-xl border border-line bg-bg p-2 text-sm" />
            <button type="button" onClick={() => setManual(null)} className="mt-2 h-11 w-full rounded-xl border border-line text-sm">
              Done
            </button>
          </div>
        </div>
      ) : null}

      {note ? (
        <div className={"pointer-events-none fixed inset-x-0 " + (tab === "easy" ? "bottom-[calc(10.5rem+var(--sa-b))]" : "bottom-[calc(5rem+var(--sa-b))] lg:bottom-6") + " z-50 flex justify-center pl-[max(1rem,var(--sa-l))] pr-[max(1rem,var(--sa-r))]"} role="status">
          <span className="rounded-full bg-fg px-4 py-2 text-sm text-bg shadow">{note}</span>
        </div>
      ) : null}
    </div>
  );
}

const TAB_LABEL = { easy: "Easy", ai: "AI builds", build: "Advanced", look: "Look up", products: "All products" } as const;

function order(c: Check) {
  return c.status === "conflict" ? 3 : c.status === "check" ? 2 : c.status === "ok" ? 1 : 0;
}

function CheckRow({ check }: { check: Check }) {
  return (
    <li className="rounded-xl border border-line bg-bg p-2 text-sm" data-status={check.status}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge status={check.status} />
        <span className="font-medium">{check.title}</span>
      </div>
      <p className="mt-1 text-xs text-muted">{check.detail}</p>
    </li>
  );
}

function PickerPanel({ picker, lines, onPick, onClose, onSlot }: { picker: Picker; lines: Line[]; onPick: (item: ShelfItem) => void; onClose: () => void; onSlot: (slot: SlotId) => void }) {
  const slot = SLOT_BY_ID.get(picker.slot)!;
  const items = SLOT_ITEMS.get(picker.slot) ?? NO_ITEMS;
  const facets = useMemo(() => facetsFor(picker.slot), [picker.slot]);
  const sorts = sortsFor(picker.slot);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortId>("price-asc");
  const [max, setMax] = useState("");
  const [brand, setBrand] = useState("all");
  const [hideOpen, setHideOpen] = useState(false);
  const [hideConflicts, setHideConflicts] = useState(false);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [limit, setLimit] = useState(PAGE);
  const replacing = picker.replace ? SHELF_BY_ID.get(picker.replace) : null;
  const base = useMemo(() => (picker.replace ? lines.filter((line) => line.id !== picker.replace) : lines), [lines, picker.replace]);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery("");
    setSort("price-asc");
    setMax("");
    setBrand("all");
    setHideOpen(false);
    setHideConflicts(false);
    setChosen({});
    setLimit(PAGE);
    listRef.current?.scrollTo({ top: 0 });
  }, [picker.slot]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) {
        if (e.key === "Escape") onClose();
        return;
      }
      if (e.key === "Escape") onClose();
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const i = LIVE_SLOTS.findIndex((s) => s.id === picker.slot);
      const next = LIVE_SLOTS[i + (e.key === "ArrowRight" ? 1 : -1)];
      if (!next) return;
      e.preventDefault();
      onSlot(next.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onSlot, picker.slot]);

  const statusById = useMemo(() => {
    const out = new Map<string, Check | null>();
    for (const item of items) out.set(item.id, candidateStatus(base, item, SHELF_BY_ID));
    return out;
  }, [items, base]);

  const brands = useMemo(() => [...new Set(items.map((i) => i.brand))].sort((a, b) => a.localeCompare(b)), [items]);
  const options = useMemo(
    () =>
      facets.map((facet) => {
        const counts = new Map<string, number>();
        for (const item of items) {
          const v = facet.value(item);
          if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        const values = [...counts.entries()].sort((a, b) => {
          const na = parseFloat(a[0]);
          const nb = parseFloat(b[0]);
          if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
          return a[0].localeCompare(b[0]);
        });
        return { facet, values };
      }).filter((o) => o.values.length > 1),
    [facets, items],
  );

  const matches = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const cap = Number(max);
    return items
      .filter((item) => {
        if (words.length && !words.every((w) => item.blob.includes(w))) return false;
        if (brand !== "all" && item.brand !== brand) return false;
        if (hideOpen && item.open) return false;
        if (Number.isFinite(cap) && cap > 0 && (item.missingPrice || item.price > cap)) return false;
        for (const facet of facets) {
          const want = chosen[facet.key];
          if (want && facet.value(item) !== want) return false;
        }
        if (hideConflicts && statusById.get(item.id)?.status === "conflict") return false;
        return true;
      })
      .sort((a, b) => compare(a, b, sort));
  }, [items, query, brand, hideOpen, max, facets, chosen, hideConflicts, statusById, sort]);

  const rec = useMemo(() => (STEPS.includes(picker.slot) ? recommend(picker.slot, base, SHELF, SHELF_BY_ID) : null), [picker.slot, base]);
  const recLabel = useMemo(() => new Map<string, Pick["label"]>((rec?.picks ?? []).map((p) => [p.item.id, p.label])), [rec]);
  const shown = matches.slice(0, limit);
  const pickedIds = new Set(lines.map((line) => line.id));
  const pickedHere = lines.flatMap((line) => {
    const item = SHELF_BY_ID.get(line.id);
    return item && item.slot === picker.slot ? [{ line, item }] : [];
  });

  return (
    <div className="edge-box fixed inset-0 z-40 flex justify-center bg-black/60 lg:items-center lg:p-6" role="dialog" aria-modal="true" aria-label={"Choose " + slot.label} data-testid="picker">
      <div className="flex h-full w-full max-w-3xl flex-col overflow-hidden bg-bg lg:h-[90dvh] lg:rounded-3xl lg:border lg:border-line">
        <div className="shrink-0 border-b border-line px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold">{replacing ? "Swap " + lowerLabel(slot.label) : "Choose " + lowerLabel(slot.label)}</h2>
            <button type="button" onClick={onClose} className="h-10 rounded-full border border-line px-4 text-sm" data-testid="picker-close">
              Close
            </button>
          </div>
          {replacing ? <p className="mt-1 text-sm text-muted">Replacing {replacing.name}</p> : <p className="mt-1 text-sm text-muted">{slot.hint} Left and right change the category. Your pick stays at the top.</p>}
          <div className="shelf-rail mt-2 flex gap-1 overflow-x-auto pb-1" data-testid="picker-cats" aria-label="Categories">
            {LIVE_SLOTS.map((s) => {
              const on = s.id === picker.slot;
              const has = lines.some((line) => SHELF_BY_ID.get(line.id)?.slot === s.id);
              return (
                <button key={s.id} type="button" data-slot={s.id} aria-current={on ? "true" : undefined} onClick={() => onSlot(s.id)} className={"h-10 shrink-0 rounded-full border px-3 text-xs font-semibold " + (on ? "border-accent bg-accent text-accent-fg" : has ? "border-ok text-ok" : "border-line")}>
                  {s.label}{has ? " ✓" : ""}
                </button>
              );
            })}
          </div>
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search name, item code or product ID"
            className="mt-3 h-12 w-full rounded-2xl border border-line bg-elevated px-3 text-base outline-none"
            data-testid="picker-search"
            aria-label="Search"
          />
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <label className="flex h-11 items-center gap-2 rounded-2xl border border-line bg-elevated px-3">
              <span className="shrink-0 text-xs text-muted">Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as SortId)} className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none">
                {sorts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex h-11 items-center gap-2 rounded-2xl border border-line bg-elevated px-3">
              <span className="shrink-0 text-xs text-muted">Max $</span>
              <input value={max} onChange={(e) => { setMax(e.target.value.replace(/[^0-9.]/g, "")); setLimit(PAGE); }} inputMode="decimal" placeholder="Any" className="h-full w-full min-w-0 bg-transparent text-sm outline-none" />
            </label>
            <label className="col-span-2 flex h-11 items-center gap-2 rounded-2xl border border-line bg-elevated px-3 sm:col-span-1">
              <span className="shrink-0 text-xs text-muted">Brand</span>
              <select value={brand} onChange={(e) => { setBrand(e.target.value); setLimit(PAGE); }} className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none">
                <option value="all">All</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => setHideOpen((v) => !v)} className={"h-9 rounded-full border px-3 text-xs " + (hideOpen ? "border-accent bg-subtle" : "border-line")}>
              {hideOpen ? "Open box hidden" : "Hide open box"}
            </button>
            <button type="button" onClick={() => setHideConflicts((v) => !v)} className={"h-9 rounded-full border px-3 text-xs " + (hideConflicts ? "border-accent bg-subtle" : "border-line")} data-testid="hide-conflicts">
              {hideConflicts ? "Conflicts hidden" : "Hide conflicts with my build"}
            </button>
          </div>
        </div>
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {pickedHere.length ? (
            <div className="sticky top-0 z-10 mb-3 space-y-2 bg-bg/95 pb-1 backdrop-blur" data-testid="pinned-pick">
              {pickedHere.map(({ line, item: picked }) => (
                <div key={picked.id} className="pick-lock" data-item={picked.id}>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#86efac]">Selected · stays at the top{line.qty > 1 ? " × " + line.qty : ""}</p>
                  <p className="mt-0.5 text-base font-extrabold leading-snug text-white">{picked.name}</p>
                  <CodeLabel code={picked.itemCode} className="mt-1 block text-xs text-[#bbf7d0]" />
                  <p className="text-sm font-semibold tabular-nums text-white">{priceLabel(picked)}{line.qty > 1 && !picked.missingPrice ? " × " + line.qty + " = " + money((Math.round(picked.price * 100) * line.qty) / 100) : ""}</p>
                  {measureFor(picked) ? <p className="text-xs font-semibold text-[#86efac]">{measureFor(picked)?.headline}</p> : null}
                </div>
              ))}
            </div>
          ) : null}
          {options.map(({ facet, values }) => (
            <div key={facet.key} className="mb-2">
              <p className="text-xs text-muted">{facet.label}</p>
              <div className="mt-1 flex gap-1 overflow-x-auto pb-1">
                <button type="button" onClick={() => { setChosen((c) => ({ ...c, [facet.key]: "" })); setLimit(PAGE); }} className={"h-8 shrink-0 rounded-full border px-3 text-xs " + (!chosen[facet.key] ? "border-accent bg-accent text-accent-fg" : "border-line")}>
                  All
                </button>
                {values.map(([v, n]) => (
                  <button key={v} type="button" onClick={() => { setChosen((c) => ({ ...c, [facet.key]: c[facet.key] === v ? "" : v })); setLimit(PAGE); }} className={"h-8 shrink-0 rounded-full border px-3 text-xs " + (chosen[facet.key] === v ? "border-accent bg-accent text-accent-fg" : "border-line")}>
                    {v} <span className="opacity-70">{n}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          {rec && rec.picks.length && !query ? (
            <div className="mb-3 rounded-2xl border-2 border-accent bg-elevated p-3" data-testid="picker-recs">
              <p className="text-sm font-semibold">⭐ Recommended for your build</p>
              <ul className="mt-2 space-y-2">
                {rec.picks.map((p) => (
                  <li key={p.item.id} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-accent">{p.label}</p>
                      <p className="text-sm leading-snug">{p.item.name}</p>
                      <CodeLabel code={p.item.itemCode} className="block text-xs text-muted" />
                    </div>
                    <span className="flex shrink-0 flex-col items-end gap-1 text-sm font-semibold tabular-nums"><PriceInfo ccId={p.item.ccId} name={p.item.name} price={p.item.price}>{money(p.item.price)}</PriceInfo><OntarioStock ccId={p.item.ccId} name={p.item.name} price={p.item.price} className="font-normal" /></span>
                    <button type="button" onClick={() => onPick(SHELF_BY_ID.get(p.item.id)!)} className="h-10 shrink-0 rounded-full bg-accent px-4 text-sm font-medium text-accent-fg" data-testid="rec-add">
                      {picker.replace ? "Swap in" : "Add"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="mt-1 text-sm text-muted" data-testid="picker-count">
            {matches.length} of {items.length}
          </p>
          <ul className="mt-2 space-y-2">
            {shown.map((item) => {
              const st = statusById.get(item.id) ?? null;
              const isPicked = pickedIds.has(item.id) && item.id !== picker.replace;
              const isCurrent = item.id === picker.replace;
              return (
                <li key={item.id} data-item={item.id} className="rounded-2xl border border-line bg-elevated p-3">
                  {recLabel.get(item.id) ? (
                    <div className="mb-1 text-xs font-semibold" data-testid="rec-badge">
                      <span className="rounded-full bg-accent px-2 py-0.5 text-accent-fg">{recLabel.get(item.id) === "Best match" ? "⭐ Best match" : "Recommended: " + recLabel.get(item.id)}</span>
                    </div>
                  ) : null}
                  <p className="text-base font-medium leading-snug">{item.name}</p>
                  <CodeLabel code={item.itemCode} className="mt-1 block text-sm text-muted" />
                  <div className="mt-2 flex flex-wrap gap-1">
                    {chips(item).map((chip) => (
                      <span key={chip} className="rounded-full bg-subtle px-2 py-0.5 text-xs">
                        {chip}
                      </span>
                    ))}
                  </div>
                  {st ? (
                    <p className="mt-2 text-xs">
                      <Badge status={st.status} /> <span className="ml-1">{st.title}.</span> <span className="text-muted">{st.detail}</span>
                    </p>
                  ) : null}
                  <div className="mt-2 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-lg font-semibold tabular-nums"><PriceInfo ccId={item.ccId} name={item.name} price={item.price}>{priceLabel(item)}</PriceInfo> <OntarioStock ccId={item.ccId} name={item.name} price={item.price} className="font-normal" /></span>
                      {measureFor(item) ? <p className="text-xs font-semibold text-ok" data-testid="unit-price">{measureFor(item)?.headline}</p> : null}
                    </div>
                    <button type="button" onClick={() => onPick(item)} disabled={isCurrent} className={"h-10 shrink-0 rounded-full px-4 text-sm font-medium disabled:opacity-40 " + (isPicked ? "border border-line" : "bg-accent text-accent-fg")} data-testid="pick">
                      {isCurrent ? "Current" : picker.replace ? "Swap in" : isPicked ? (slot.multi ? "Add one more" : "Picked") : "Add"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {!matches.length ? <p className="mt-6 text-base text-muted">Nothing matches. Clear the search or a filter.</p> : null}
          {limit < matches.length ? (
            <button type="button" onClick={() => setLimit((v) => v + PAGE)} className="mt-3 h-12 w-full rounded-2xl border border-line text-base">
              Show more ({matches.length - limit} left)
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
