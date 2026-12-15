import { QrButton } from "@/components/qr-button";
import { UpgradeFlow } from "@/components/upgrade";
import { OntarioStock, PriceInfo } from "@/components/price-info";
import { FlickPicker } from "@/components/flick-picker";
import { useEffect, useMemo, useRef, useState } from "react";
import { CodeLabel } from "@/components/item-code";
import { Badge, LIST_DATE, priceLabel, STATUS_LABEL } from "@/components/pc-bits";
import { measureFor } from "@/components/part-look";
import { orderCodesText, buildFacts, checkBuild, coveredBy, money, shortName, SLOT_BY_ID, SLOTS, summaryHeadline, totals, type Line, type SlotId } from "@/lib/pc-build";
import { BUDGETS, easyOk, GOALS, isAirtight, nextStep, pickAndFix, PLAY_GAMES, POWER_WORDS, progress, rankName, recommendStep, repairBuild, STEP_KID, starterFor, STEPS, type AiBuild, type Fix, type Goal, type Pick, type Rec } from "@/lib/pc-easy";
import { AI_BUILDS, SHELF, SHELF_BY_ID, type ShelfItem } from "@/lib/pc-parts";

type Setter = (next: Line[]) => void;
type Tools = { copy: (text: string, done: string) => void; share: () => void };

const BIG = "min-h-14 w-full rounded-2xl px-5 text-lg font-semibold";
const SECOND = BIG + " border-2 border-line bg-elevated";

const SHORT: Record<string, string> = {
  cpu: "Brain",
  motherboard: "Board",
  cooler: "Cool",
  memory: "RAM",
  gpu: "Graphics",
  storage: "Drive",
  psu: "Power",
  case: "Case",
};

type DeckCard = { item: ShelfItem; badge: Pick["label"] | null };

function deckFor(rec: Rec, currentId: string | null): DeckCard[] {
  const badged = new Set(rec.picks.map((pk) => pk.item.id));
  return [
    ...rec.picks.filter((pk) => pk.item.id !== currentId).map((pk) => ({ item: pk.item as ShelfItem, badge: pk.label })),
    ...(rec.fits as ShelfItem[])
      .filter((item) => !badged.has(item.id) && item.id !== currentId)
      .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name))
      .slice(0, 40)
      .map((item) => ({ item, badge: null as DeckCard["badge"] })),
  ];
}

function PinnedPick({ item, live }: { item: ShelfItem; live: boolean }) {
  return (
    <div className="pin-pick pick-lock shrink-0" data-testid={live ? "step-current" : "pinned-pick"} data-item={item.id}>
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#15803d] text-lg font-extrabold text-white" aria-hidden="true">✓</span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#86efac]">Your pick · stays up top</p>
          <p className="line-clamp-2 text-sm font-extrabold leading-tight text-white">{item.name}</p>
          <CodeLabel code={item.itemCode} className="mt-1 inline-block rounded-md bg-[#dc2626] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white" />
        </div>
        <span className="shrink-0 text-right text-base font-extrabold tabular-nums leading-none text-white">
          <PriceInfo ccId={item.ccId} name={item.name} price={item.price}>{priceLabel(item)}</PriceInfo>
          {measureFor(item) ? <span className="mt-1 block text-[11px] font-semibold leading-tight text-[#86efac]">{measureFor(item)?.headline}</span> : null}
        </span>
      </div>
    </div>
  );
}

function StepShelf({ slot, lines, recs, fixed, flash, onJump, onPick }: { slot: SlotId; lines: Line[]; recs: Partial<Record<SlotId, Rec>>; fixed: Fix[] | null; flash: number; onJump: (next: SlotId) => void; onPick: (item: ShelfItem) => void }) {
  const pagesRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const fromScroll = useRef(false);
  const ready = useRef(false);
  const lock = useRef<number | null>(null);
  const slotRef = useRef(slot);
  slotRef.current = slot;
  const covered = coveredBy(lines, SHELF_BY_ID);
  const index = STEPS.indexOf(slot);
  const words = kid(slot);

  useEffect(() => {
    const rail = railRef.current;
    const btn = rail?.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
    if (rail && btn) {
      const left = btn.offsetLeft - (rail.clientWidth - btn.offsetWidth) / 2;
      rail.scrollTo({ left: Math.max(0, left), behavior: ready.current ? "smooth" : "auto" });
    }
    const el = pagesRef.current;
    if (!el) return;
    if (fromScroll.current) {
      fromScroll.current = false;
      ready.current = true;
      return;
    }
    const i = Math.max(0, STEPS.indexOf(slot));
    const align = () => {
      const width = el.clientWidth;
      if (!width) return false;
      lock.current = i;
      el.scrollTo({ left: i * width, behavior: "auto" });
      lock.current = null;
      return true;
    };
    if (!align()) requestAnimationFrame(() => align());
    ready.current = true;
  }, [slot]);

  useEffect(() => {
    const el = pagesRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 6) return;
      el.scrollLeft += e.deltaX;
      e.preventDefault();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  function onPagesScroll() {
    const el = pagesRef.current;
    if (!el || el.clientWidth < 8) return;
    const i = Math.max(0, Math.min(STEPS.length - 1, Math.round(el.scrollLeft / el.clientWidth)));
    if (lock.current != null) {
      if (i === lock.current) lock.current = null;
      return;
    }
    const next = STEPS[i];
    if (next && next !== slotRef.current) {
      fromScroll.current = true;
      slotRef.current = next;
      onJump(next);
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (document.querySelector("[role=dialog]")) return;
      const i = STEPS.indexOf(slotRef.current);
      if (e.key === "ArrowRight" && i < STEPS.length - 1) {
        e.preventDefault();
        onJump(STEPS[i + 1]);
      } else if (e.key === "ArrowLeft" && i > 0) {
        e.preventDefault();
        onJump(STEPS[i - 1]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onJump]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 pt-1" data-testid="easy-step" data-step={slot}>
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" aria-label="Previous category" disabled={index <= 0} onClick={() => index > 0 && onJump(STEPS[index - 1])} className="flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#22c55e] bg-[#14301f] text-2xl font-bold text-[#bbf7d0] disabled:opacity-30" data-testid="cat-prev">‹</button>
        <div ref={railRef} className="shelf-rail flex min-w-0 flex-1 gap-1 overflow-x-auto py-0.5" data-testid="category-rail" aria-label="Part categories">
          {STEPS.map((s) => {
            const picked = lines.some((l) => SHELF_BY_ID.get(l.id)?.slot === s);
            const here = s === slot;
            return (
              <button
                key={s}
                type="button"
                data-slot={s}
                aria-current={here ? "true" : undefined}
                onClick={() => onJump(s)}
                className={"flex h-12 shrink-0 items-center gap-1 rounded-2xl border-2 px-2.5 text-sm font-extrabold " + (here ? "border-[#22c55e] bg-[#15803d] text-white" : picked ? "border-[#14532d] bg-[#14301f] text-[#bbf7d0]" : "border-line bg-elevated text-muted")}
              >
                <span aria-hidden="true">{kid(s).emoji}</span>
                <span>{SHORT[s] ?? s}</span>
                {picked ? <span aria-hidden="true">✓</span> : null}
              </button>
            );
          })}
        </div>
        <button type="button" aria-label="Next category" disabled={index >= STEPS.length - 1} onClick={() => index < STEPS.length - 1 && onJump(STEPS[index + 1])} className="flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#22c55e] bg-[#14301f] text-2xl font-bold text-[#bbf7d0] disabled:opacity-30" data-testid="cat-next">›</button>
      </div>
      <div className="shrink-0">
        <h2 className="font-display text-2xl font-bold leading-none" data-testid="step-title">{words.title}</h2>
        <p className="mt-0.5 text-sm leading-snug" data-testid="step-say">{words.say}</p>
        <p className="text-xs font-bold text-muted" data-testid="flick-hint">Left and right change the part. Up and down change the item. Your pick stays at the top.</p>
      </div>
      {fixed?.length ? (
        <div className="max-h-28 shrink-0 overflow-y-auto">
          <FixNote fixed={fixed} />
        </div>
      ) : null}
      <div ref={pagesRef} onScroll={onPagesScroll} className="shelf-x min-h-0 flex-1" data-testid="shelf" data-axis="both" aria-label="Categories, swipe sideways">
        {STEPS.map((s) => {
          const current = lines.map((l) => SHELF_BY_ID.get(l.id)).find((item) => item?.slot === s);
          const here = s === slot;
          const by = covered.get(s);
          const pageRec = recs[s] ?? null;
          const deck = pageRec ? deckFor(pageRec, current?.id ?? null) : [];
          return (
            <div key={s} className="shelf-page px-0.5" data-shelf={s}>
              <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
                {current ? <PinnedPick key={here ? current.id + ":" + flash : current.id} item={current} live={here} /> : null}
                {by && !current ? (
                  <div className="shrink-0 rounded-2xl border-4 border-[#22c55e] bg-[#14301f] p-3 text-[#bbf7d0]" data-testid={here ? "step-covered" : undefined}>
                    <p className="text-lg font-extrabold">✓ Already covered</p>
                    <p className="text-sm">{by.coolerIncluded && s === "cooler" ? "Your Brain comes with its own cooler." : shortName(by) + " already includes this."}</p>
                  </div>
                ) : null}
                {pageRec && deck.length ? (
                  <div data-testid={here ? "recs" : undefined} className="flex min-h-0 flex-1 flex-col">
                    <FlickPicker
                      key={s + ":" + (current?.id ?? "")}
                      cards={deck.map((d) => ({ key: d.item.id, item: d }))}
                      label={kid(s).title + " choices"}
                      hotkeys={here}
                      onPick={(d) => onPick(d.item)}
                      pickLabel={(d) => "Pick this " + (d.badge ? BADGE[d.badge].icon : "👍")}
                      render={(d, _i, active) => {
                        const item = d.item;
                        const top = d.badge === "Best match";
                        return (
                          <article className={"min-h-[9rem] [@media(max-height:520px)]:min-h-0 rounded-3xl border-4 bg-elevated p-4 [@media(max-height:520px)]:p-2 " + (top ? "border-[#ef4444] shadow-[0_5px_0_#7f1d1d]" : active ? "border-[#22c55e]" : "border-line")} data-testid="rec" data-label={d.badge ?? "fits"} data-item={item.id}>
                            {d.badge ? (
                              <span className={"inline-block rounded-full px-3 py-1 text-sm font-extrabold " + (top ? "bg-[#dc2626] text-white" : "bg-[#0f3d2a] text-white")} data-testid="rec-badge">
                                {BADGE[d.badge].icon} {BADGE[d.badge].text}
                              </span>
                            ) : (
                              <span className="inline-block rounded-full bg-subtle px-3 py-1 text-sm font-bold text-muted">✓ Fits your PC</span>
                            )}
                            <p className="mt-2 line-clamp-3 text-lg font-bold leading-snug [@media(max-height:520px)]:mt-1 [@media(max-height:520px)]:line-clamp-2 [@media(max-height:520px)]:text-base">{item.name}</p>
                            <CodeLabel code={item.itemCode} className={CODE_CHIP} />
                            <div className="mt-2 [@media(max-height:520px)]:mt-0">
                              <Price item={item} />
                            </div>
                          </article>
                        );
                      }}
                    />
                  </div>
                ) : pageRec && current ? (
                  <p className="m-auto px-4 text-center text-sm font-bold text-muted">This is the one that fits. Swipe sideways for the next part.</p>
                ) : here && !by ? (
                  <div className="rounded-3xl border-4 border-[#ef4444] bg-[#3b1214] p-4 text-[#fecaca]" data-testid="step-empty">
                    <p className="text-lg font-bold">Nothing on the shelf fits your earlier parts for this step.</p>
                    <p>Swipe back and pick a different part.</p>
                  </div>
                ) : (
                  <p className="m-auto px-6 text-center text-sm font-bold text-muted">{current ? "This pick stays at the top. Swipe back to change it." : "Swipe onto this part, then flick up and down."}</p>
                )}
                {here && pageRec?.hidden ? <p className="shrink-0 text-xs text-muted" data-testid="hidden-note">🙈 {pageRec.hidden} parts that wouldn't fit are hidden for you.</p> : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function confirmReplace(lines: Line[]): boolean {
  return !lines.length || window.confirm("Replace the parts you already picked with this build?");
}

const BADGE: Record<Pick["label"], { icon: string; text: string }> = {
  "Best match": { icon: "⭐", text: "Best Pick" },
  "Cheapest that fits": { icon: "💰", text: "Budget" },
  "Most power": { icon: "🚀", text: "Most Power" },
  "Most space": { icon: "📦", text: "Most Space" },
};

/** Chunky thumb buttons for the one-handed dock. */
const THUMB = "flex min-h-[56px] items-center justify-center gap-2 rounded-2xl px-3 text-lg font-extrabold leading-tight shadow-[0_4px_0_rgba(0,0,0,0.35)] active:translate-y-[2px] active:shadow-[0_2px_0_rgba(0,0,0,0.35)] disabled:opacity-40 transition-transform";
const THUMB_YELLOW = THUMB + " bg-[#dc2626] text-white";
const THUMB_BLUE = THUMB + " bg-[#15803d] text-white border-2 border-[#22c55e]";
const CODE_CHIP = "mt-1 inline-block rounded-lg bg-[#dc2626] px-2 py-0.5 font-mono text-sm font-bold text-white";

type View = SlotId | "start" | "done";
const kid = (slot: SlotId) => STEP_KID[slot] ?? { emoji: "🔧", title: SLOT_BY_ID.get(slot)?.label ?? slot, say: "" };

function Dock({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="shrink-0 ml-[calc(var(--in-l)*-1)] mr-[calc(var(--in-r)*-1)] mb-[calc(var(--in-b)*-1)] border-t-4 border-[#ef4444] bg-[#0f3d2a] pl-[calc(var(--in-l)+0.75rem)] pr-[calc(var(--in-r)+0.75rem)] pt-3 pb-[max(0.75rem,var(--in-b))]"
      data-testid="thumb-dock"
    >
      <div className="mx-auto max-w-2xl space-y-2">{children}</div>
    </div>
  );
}

function Status({ lines, current, onJump, onFix }: { lines: Line[]; current: View; onJump: (slot: SlotId) => void; onFix: () => void }) {
  const p = progress(lines, SHELF_BY_ID);
  const covered = coveredBy(lines, SHELF_BY_ID);
  const ok = isAirtight(lines, SHELF_BY_ID);
  return (
    <div className="sticky top-0 z-10 shrink-0 -mx-4 border-b-2 border-line bg-bg/95 px-4 pb-2 pt-2 backdrop-blur" data-testid="progress">
      <div className="flex items-center justify-between gap-2">
        <p className="text-base font-extrabold" data-testid="progress-text">
          {p.done} of {p.total} parts
        </p>
        {!lines.length ? null : ok ? (
          <span className="rounded-full bg-[#15803d] px-3 py-1 text-xs font-bold text-white" data-testid="fit-badge">
            ✓ All parts fit together
          </span>
        ) : (
          <button type="button" onClick={onFix} className="min-h-9 rounded-full bg-[#c2410c] px-3 text-xs font-bold text-white" data-testid="fit-fix">
            ⚠ Tap to fix it for me
          </button>
        )}
        <p className="text-lg font-extrabold tabular-nums" data-testid="running-total">
          {money(totals(lines, SHELF_BY_ID).total)}
        </p>
      </div>
      <ol className="mt-1 grid grid-cols-8 gap-1">
        {STEPS.map((slot) => {
          const done = lines.some((l) => SHELF_BY_ID.get(l.id)?.slot === slot) || covered.has(slot) || p.done === p.total;
          const here = current === slot;
          return (
            <li key={slot}>
              <button
                type="button"
                onClick={() => onJump(slot)}
                aria-label={kid(slot).title + (done ? ", picked" : "")}
                aria-current={here ? "step" : undefined}
                data-done={done ? "true" : undefined}
                className="flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-xl"
              >
                <span className={"text-lg leading-none " + (done || here ? "" : "opacity-50 grayscale")}>{kid(slot).emoji}</span>
                <span className={"h-2 w-full rounded-full " + (here ? "bg-[#16a34a]" : done ? "bg-[#dc2626]" : "bg-subtle")} />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function FixNote({ fixed }: { fixed: Fix[] }) {
  return (
    <div className="rounded-3xl border-4 border-[#ef4444] bg-[#3b1214] p-4 text-[#fecaca]" data-testid="fix-note">
      <p className="text-lg font-extrabold">🔧 We fixed it so everything still fits!</p>
      <ul className="mt-1 space-y-1 text-base">
        {fixed.map((f, i) => (
          <li key={i}>
            <span className="font-bold">{kid(f.slot).emoji} {kid(f.slot).title.replace(/ \(.*\)/, "")}:</span>{" "}
            {f.to ? <>swapped to {shortName(f.to)}</> : <>taken out, pick a new one</>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Price({ item }: { item: ShelfItem }) {
  return (
    <span className="text-2xl font-extrabold tabular-nums">
      <PriceInfo ccId={item.ccId} name={item.name} price={item.price}>{priceLabel(item)}</PriceInfo>{" "}
      <OntarioStock ccId={item.ccId} name={item.name} price={item.price} className="text-sm font-normal" />
    </span>
  );
}

export function EasyFlow({ lines, setLines, tools, onAi, onAdvanced, onFive }: { lines: Line[]; setLines: Setter; tools: Tools; onAi: () => void; onAdvanced: () => void; onFive: () => void }) {
  const [view, setView] = useState<View>(() => (lines.length ? nextStep(lines, SHELF_BY_ID) ?? "done" : "start"));
  const [sheet, setSheet] = useState<null | "find" | "tweak">(null);
  const [fixed, setFixed] = useState<Fix[] | null>(null);
  const [hello, setHello] = useState("");
  const [armed, setArmed] = useState<string | null>(null);
  const [flash, setFlash] = useState(0);
  const [upgrade, setUpgrade] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const kept = useRef<{ lines: Line[]; map: Partial<Record<SlotId, Rec>> }>({ lines, map: {} });
  const step = view !== "start" && view !== "done" ? view : null;
  const recs = useMemo(() => {
    if (!step) return kept.current.lines === lines ? kept.current.map : {};
    if (kept.current.lines !== lines) kept.current = { lines, map: {} };
    const i = STEPS.indexOf(step);
    const map = { ...kept.current.map };
    for (const n of [i - 1, i, i + 1]) {
      const id = STEPS[n];
      if (id && !map[id]) map[id] = recommendStep(id, lines, SHELF, SHELF_BY_ID);
    }
    kept.current = { lines, map };
    return map;
  }, [step, lines]);
  const rec = step ? recs[step] ?? null : null;
  const covered = coveredBy(lines, SHELF_BY_ID);
  const shelfMode = step != null;
  const p = progress(lines, SHELF_BY_ID);
  const starters = useMemo(() => GOALS.map((g) => ({ goal: g, build: starterFor(g.id, AI_BUILDS) })).filter((s) => s.build), []);

  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(null), 3500);
    return () => window.clearTimeout(t);
  }, [armed]);

  function go(next: View) {
    setView(next);
    setSheet(null);
    setArmed(null);
    setFixed(null);
    setHello("");
    scrollRef.current?.scrollTo({ top: 0 });
  }
  function jump(next: SlotId) {
    setView(next);
    setSheet(null);
    setArmed(null);
  }
  function pick(item: ShelfItem) {
    const out = pickAndFix(lines, item, SHELF, SHELF_BY_ID);
    setLines(out.lines);
    setFixed(out.fixed.length ? out.fixed : null);
    setFlash((n) => n + 1);
    setHello("");
    setSheet(null);
    setArmed(null);
    setView(item.slot);
  }
  function fixAll() {
    const out = repairBuild(lines, SHELF, SHELF_BY_ID);
    setLines(out.lines);
    go(nextStep(out.lines, SHELF_BY_ID) ?? "done");
    setFixed(out.fixed);
  }
  function startGoal(goal: Goal) {
    const s = starters.find((x) => x.goal.id === goal);
    if (!s?.build) return;
    if (lines.length && armed !== "goal-" + goal) {
      setArmed("goal-" + goal);
      return;
    }
    setLines(s.build.lines.map((l) => ({ ...l })));
    go("done");
    setHello(s.goal.emoji + " Here's your " + s.goal.title + " PC! Every part already fits together.");
  }

  const status = <Status lines={lines} current={view} onJump={go} onFix={fixAll} />;
  const codes = orderCodesText(lines, SHELF_BY_ID);
  let body: React.ReactNode;
  let dock: React.ReactNode;

  if (view === "start") {
    body = (
      <div className="space-y-4 pt-2" data-testid="easy-start">
        <div className="rounded-3xl bg-[#0f3d2a] p-5 text-white">
          <p className="text-5xl [@media(max-height:520px)]:hidden">🖥️</p>
          <h2 className="font-display mt-2 text-4xl font-bold leading-tight text-[#fca5a5] [@media(max-height:520px)]:mt-0 [@media(max-height:520px)]:text-3xl">Let's build a computer!</h2>
          <p className="mt-2 text-lg [@media(max-height:520px)]:hidden">Tap one. Everything we show you fits together, so you can't get it wrong.</p>
        </div>
        <button
          type="button"
          onClick={onFive}
          data-testid="five-start"
          className="flex min-h-[112px] w-full items-center gap-4 rounded-3xl border-4 border-[#ef4444] bg-[#3b1214] p-4 text-left shadow-[0_5px_0_#7f1d1d] active:translate-y-[3px] active:shadow-[0_2px_0_#7f1d1d]"
        >
          <span className="text-5xl leading-none" aria-hidden="true">⏱️</span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-3xl font-bold leading-tight text-[#fecaca]">Five minutes</span>
            <span className="mt-1 block text-base leading-snug text-[#fecaca]">Answer a few easy questions. We pick the whole PC for you.</span>
          </span>
          <span className="text-3xl font-bold text-[#fecaca]" aria-hidden="true">›</span>
        </button>
        <button
          type="button"
          onClick={() => setUpgrade(true)}
          data-testid="upgrade-start"
          className="flex min-h-[112px] w-full items-center gap-4 rounded-3xl border-4 border-[#22c55e] bg-[#14301f] p-4 text-left shadow-[0_5px_0_#052e16] active:translate-y-[3px] active:shadow-[0_2px_0_#052e16]"
        >
          <span className="text-5xl leading-none" aria-hidden="true">🔼</span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-3xl font-bold leading-tight text-[#bbf7d0]">Upgrade a PC</span>
            <span className="mt-1 block text-base leading-snug text-[#bbf7d0]">You already have parts. Tell us what stays, and what you want next.</span>
          </span>
          <span className="text-3xl font-bold text-[#bbf7d0]" aria-hidden="true">›</span>
        </button>
        <h3 className="text-xl font-extrabold">Or tap what it's for. One tap and it's done:</h3>
        <div className="grid grid-cols-2 gap-3" data-testid="goals">
          {starters.map(({ goal, build }) => (
            <button
              key={goal.id}
              type="button"
              onClick={() => startGoal(goal.id)}
              data-testid="goal"
              data-goal={goal.id}
              className={"flex min-h-[132px] flex-col items-start justify-between rounded-3xl border-4 p-3 text-left shadow-[0_5px_0_#0a2a1b] active:translate-y-[3px] active:shadow-[0_2px_0_#0a2a1b] " + (armed === "goal-" + goal.id ? "border-[#ff7a45] bg-[#3b1214]" : "border-[#14532d] bg-elevated")}
            >
              <span className="text-4xl leading-none">{goal.emoji}</span>
              <span className="text-lg font-extrabold leading-tight">{goal.title}</span>
              <span className="text-xs leading-snug text-muted">{armed === "goal-" + goal.id ? "Tap again to replace your parts" : goal.say}</span>
              <span className="rounded-full bg-[#dc2626] px-2 py-0.5 text-sm font-extrabold tabular-nums text-white">{money(build!.total)}</span>
            </button>
          ))}
        </div>
        <p className="text-center text-base font-bold text-muted">or pick each part yourself with the big yellow button below 👇</p>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-2 text-sm">
          <button type="button" onClick={onAi} className="min-h-11 underline" data-testid="start-ai">
            See all {AI_BUILDS.length} ready-made builds
          </button>
          <button type="button" onClick={onAdvanced} className="min-h-11 text-muted underline">
            Advanced builder
          </button>
        </div>
      </div>
    );
    dock = (
      <>
        <button type="button" onClick={() => go(nextStep(lines, SHELF_BY_ID) ?? "done")} className={THUMB_YELLOW + " w-full min-h-[60px] text-xl"} data-testid="start-steps">
          🧩 {p.done ? "Keep going (" + p.done + " of " + p.total + ")" : "Build it step by step"} →
        </button>
        <div className={"grid gap-2 " + (lines.length ? "grid-cols-2" : "grid-cols-1")}>
          <button type="button" onClick={onFive} className={THUMB_BLUE + " w-full"} data-testid="dock-five">
            ⏱️ Five minutes
          </button>
          {lines.length ? (
            <button type="button" onClick={() => go("done")} className={THUMB_BLUE + " w-full"} data-testid="dock-review">
              🏁 See my PC
            </button>
          ) : null}
        </div>
      </>
    );
  } else if (view === "done") {
    const t = totals(lines, SHELF_BY_ID);
    const missing = nextStep(lines, SHELF_BY_ID);
    const ok = isAirtight(lines, SHELF_BY_ID);
    const checks = checkBuild(lines, SHELF_BY_ID);
    body = (
      <div className="space-y-4 pt-3" data-testid="easy-done">
        {hello ? <p className="rounded-3xl border-4 border-[#22c55e] bg-[#14301f] p-4 text-lg font-bold text-[#bbf7d0]" data-testid="starter-note">{hello}</p> : null}
        {fixed?.length ? <FixNote fixed={fixed} /> : null}
        {missing ? (
          <div className="rounded-3xl border-4 border-[#ef4444] bg-[#3b1214] p-4 text-[#fecaca]" data-testid="done-missing">
            <p className="text-2xl font-extrabold">Almost there!</p>
            <p className="text-lg">You still need {kid(missing).emoji} {kid(missing).title}. Tap the yellow button below.</p>
          </div>
        ) : (
          <div className="rounded-3xl bg-[#0f3d2a] p-5 text-center text-white">
            <p className="text-5xl">🎉</p>
            <h2 className="font-display mt-1 text-4xl font-bold leading-tight text-[#fca5a5]" data-testid="done-title">Your PC is Ready!</h2>
            {ok ? <p className="mt-2 inline-block rounded-full bg-[#15803d] px-4 py-1 text-base font-bold" data-testid="done-fit">✓ All parts fit together</p> : null}
          </div>
        )}
        <div className="rounded-3xl border-2 border-line bg-elevated p-4">
          <p className="text-sm font-bold text-muted">Total</p>
          <p className="text-5xl font-extrabold tabular-nums" data-testid="done-total" data-cents={t.cents}>
            {money(t.total)}
          </p>
          <p className="text-xs text-muted">Shelf prices from {LIST_DATE}, added up. Taxes and shipping are not in this total.{t.unpriced ? " " + t.unpriced + " part(s) have no price and are not counted." : ""}{t.fromPrices ? " " + t.fromPrices + " part(s) use a starting (from) price, not a single shelf price." : ""}</p>
          {buildFacts(lines, SHELF_BY_ID) ? <p className="mt-2 text-base font-semibold leading-snug" data-testid="build-facts">{buildFacts(lines, SHELF_BY_ID)}</p> : null}
          <ul className="mt-3 divide-y-2 divide-line" data-testid="done-lines">
            {SLOTS.flatMap((slot) =>
              lines
                .filter((l) => SHELF_BY_ID.get(l.id)?.slot === slot.id)
                .map((l) => {
                  const item = SHELF_BY_ID.get(l.id)!;
                  const inSteps = STEPS.includes(item.slot);
                  return (
                    <li key={l.id} className="py-3" data-id={item.id} data-qty={l.qty} data-price={item.missingPrice ? "" : String(item.price)}>
                      <p className="text-sm font-extrabold text-[#86efac]">
                        {kid(item.slot).emoji} {kid(item.slot).title}
                        {l.qty > 1 ? " × " + l.qty : ""}
                      </p>
                      <p className="text-base font-semibold leading-snug">{item.name}</p>
                      <CodeLabel code={item.itemCode} className={CODE_CHIP} />
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span>
                          <Price item={item} />
                          {l.qty > 1 && !item.missingPrice ? <span className="ml-1 text-sm text-muted">× {l.qty} = {money((Math.round(item.price * 100) * l.qty) / 100)}</span> : null}
                        </span>
                        {inSteps ? (
                          <button type="button" onClick={() => go(item.slot)} className="min-h-11 shrink-0 rounded-xl border-2 border-[#22c55e] px-4 text-base font-bold" data-testid="done-change" data-slot={item.slot}>
                            Change
                          </button>
                        ) : null}
                      </div>
                    </li>
                  );
                }),
            )}
          </ul>
          {lines.every((l) => SHELF_BY_ID.get(l.id)?.slot !== "cooler") && covered.has("cooler") ? <p className="text-sm text-muted">❄️ Cooling: {covered.get("cooler")?.coolerIncluded ? "comes with the Brain" : "covered by the parts above"}</p> : null}
          <details className="mt-3 text-sm">
            <summary className="min-h-11 cursor-pointer py-2 font-bold" data-testid="done-headline">
              <Badge status={summaryHeadline(checks).status}>{summaryHeadline(checks).status === "ok" ? "No conflicts found" : STATUS_LABEL[summaryHeadline(checks).status]}</Badge> {summaryHeadline(checks).text}
            </summary>
            <ul className="space-y-2">
              {checks.map((c) => (
                <li key={c.key}>
                  <Badge status={c.status} /> <span className="ml-1 font-medium">{c.title}</span>
                  <p className="mt-0.5 text-xs text-muted">{c.detail}</p>
                </li>
              ))}
            </ul>
          </details>
        </div>
        <p className="text-base">To order, show the store the QR code or paste the item codes. They tell the store exactly which parts you mean.</p>
        <div className="flex flex-wrap justify-center gap-x-4 text-sm">
          <button type="button" onClick={tools.share} className="min-h-11 underline">Share the full list</button>
          <button type="button" onClick={onAdvanced} className="min-h-11 text-muted underline">Advanced builder</button>
        </div>
      </div>
    );
    dock = (
      <>
        {missing ? (
          <button type="button" onClick={() => go(missing)} className={THUMB_YELLOW + " w-full min-h-[60px] text-xl"} data-testid="dock-next">
            {kid(missing).emoji} Pick {kid(missing).title.replace(/ \(.*\)/, "").toLowerCase()} →
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <QrButton text={codes} showCodes label="📱 Show QR Code" className={THUMB_YELLOW + " w-full"} />
            <button type="button" onClick={() => tools.copy(codes, "Item codes copied")} className={THUMB_YELLOW + " w-full"} data-testid="copy-order">
              📋 Copy Item Codes
            </button>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setSheet("tweak")} className={THUMB_BLUE} data-testid="dock-tweak">
            🔧 Tweak a Part
          </button>
          <button
            type="button"
            onClick={() => {
              if (armed !== "reset") return setArmed("reset");
              setLines([]);
              go("start");
            }}
            className={THUMB_BLUE + (armed === "reset" ? " !bg-[#c2410c] !border-[#ff7a45]" : "")}
            data-testid="dock-reset"
          >
            {armed === "reset" ? "Tap again to clear" : "↺ Start Over"}
          </button>
        </div>
      </>
    );
  } else {
    const slot = view;
    const index = STEPS.indexOf(slot);
    const current = lines.map((l) => SHELF_BY_ID.get(l.id) as ShelfItem | undefined).find((i) => i?.slot === slot);
    const by = covered.get(slot);
    const best = rec?.picks[0]?.item as ShelfItem | undefined;
    const fits = (rec?.fits ?? []) as ShelfItem[];
    const nxt = index < STEPS.length - 1 ? STEPS[index + 1] : null;
    body = <StepShelf slot={slot} lines={lines} recs={recs} fixed={fixed} flash={flash} onJump={jump} onPick={pick} />;
    const primary = current || by ? (
      <button type="button" onClick={() => (nxt ? jump(nxt) : go("done"))} className={THUMB_YELLOW + " flex-1 min-h-[60px] text-xl"} data-testid="dock-primary" data-action={current ? "keep" : "next"}>
        {nxt ? kid(nxt).emoji + " " + (SHORT[nxt] ?? "Next") + " →" : "See my PC →"}
      </button>
    ) : best ? (
      <button type="button" onClick={() => pick(best)} className={THUMB_YELLOW + " flex-1 min-h-[60px] text-xl"} data-testid="dock-primary" data-action="best" data-item={best.id}>
        ⭐ Pick the Best one →
      </button>
    ) : (
      <button type="button" onClick={() => (index > 0 ? jump(STEPS[index - 1]) : go("start"))} className={THUMB_YELLOW + " flex-1 min-h-[60px] text-xl"} data-testid="dock-primary" data-action="back">
        ← Change an earlier part
      </button>
    );
    dock = (
      <>
        <div className="flex gap-2">
          <button type="button" onClick={() => (index > 0 ? jump(STEPS[index - 1]) : go("start"))} className={THUMB_BLUE + " w-[72px] shrink-0 min-h-[60px] text-2xl"} aria-label="Back" data-testid="dock-back">
            ←
          </button>
          {primary}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setSheet("find")} className={THUMB_BLUE} data-testid="dock-find" disabled={!fits.length && !by}>
            🔍 Search · {fits.length} fit
          </button>
          <button type="button" onClick={() => go(lines.length ? "done" : "start")} className={THUMB_BLUE} data-testid="dock-review">
            🏁 My PC
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="easy-flow" data-view={view}>
      {upgrade ? (
        <UpgradeFlow
          onClose={() => setUpgrade(false)}
          onUse={(next) => {
            setLines(next);
            setFixed(null);
            setHello("Upgrade added. The parts you kept stayed, and the new ones replaced what you were upgrading.");
            setView("done");
            setUpgrade(false);
          }}
        />
      ) : null}
      <div ref={scrollRef} className={"min-h-0 flex-1 overflow-x-hidden" + (shelfMode ? " flex flex-col overflow-hidden" : " overflow-y-auto")} data-testid="easy-scroll">
        <div className={"mx-auto w-full max-w-2xl px-4 pb-3" + (shelfMode ? " flex min-h-0 flex-1 flex-col" : " pb-6")}>
          <span data-testid="easy-top" />
          {status}
          {body}
        </div>
      </div>
      <Dock>{dock}</Dock>
      {sheet === "find" && step && rec ? <FindSheet slot={step} rec={rec} currentId={lines.find((l) => SHELF_BY_ID.get(l.id)?.slot === step)?.id ?? null} onPick={pick} onJump={go} onClose={() => setSheet(null)} /> : null}
      {sheet === "tweak" ? (
        <BottomSheet title="🔧 Which part do you want to change?" onClose={() => setSheet(null)} testid="tweak-sheet">
          <ul className="space-y-2">
            {STEPS.map((slot) => {
              const cur = lines.map((l) => SHELF_BY_ID.get(l.id)).find((i) => i?.slot === slot);
              return (
                <li key={slot}>
                  <button type="button" onClick={() => go(slot)} className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl border-2 border-line bg-elevated px-3 text-left" data-testid="tweak-slot" data-slot={slot}>
                    <span className="text-3xl">{kid(slot).emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-extrabold">{kid(slot).title}</span>
                      <span className="block truncate text-sm text-muted">{cur ? shortName(cur) : covered.has(slot) ? "Covered" : "Not picked yet"}</span>
                    </span>
                    <span className="text-xl">›</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </BottomSheet>
      ) : null}
    </div>
  );
}

function BottomSheet({ title, onClose, children, footer, testid }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; testid: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end bg-black/65 pt-[max(1rem,var(--sa-t))]" role="dialog" aria-modal="true" aria-label={title} data-testid={testid} onClick={onClose}>
      <div className="mx-auto flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border-t-4 border-[#ef4444] bg-bg pl-[var(--sa-l)] pr-[var(--sa-r)]" onClick={(e) => e.stopPropagation()}>
        <div className="flex shrink-0 items-center justify-between gap-2 px-4 pb-2 pt-4">
          <h2 className="text-xl font-extrabold">{title}</h2>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">{children}</div>
        <div className="shrink-0 space-y-2 border-t-2 border-line bg-[#0f3d2a] px-3 pt-3 pb-[max(0.75rem,var(--sa-b))]">
          {footer}
          <button type="button" onClick={onClose} className={THUMB_BLUE + " w-full"} data-testid="sheet-close">
            ✕ Close
          </button>
        </div>
      </div>
    </div>
  );
}

function FindSheet({ slot, rec, currentId, onPick, onJump, onClose }: { slot: SlotId; rec: Rec; currentId: string | null; onPick: (item: ShelfItem) => void; onJump: (slot: SlotId) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(30);
  const fitIds = useMemo(() => new Set(rec.fits.map((i) => i.id)), [rec]);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const all = useMemo(() => SHELF.filter((i) => i.slot === slot), [slot]);
  const results = useMemo(() => {
    if (!words.length) return (rec.fits as ShelfItem[]).slice().sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
    return all.filter((i) => words.every((w) => i.blob.includes(w))).sort((a, b) => Number(fitIds.has(b.id)) - Number(fitIds.has(a.id)) || a.price - b.price);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, rec, all, fitIds]);
  const elsewhere = useMemo(() => {
    if (!words.length || results.length) return null;
    return SHELF.find((i) => i.slot !== slot && words.every((w) => i.blob.includes(w))) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, results.length, slot]);
  const why = (item: ShelfItem) => rec.fit.get(item.id)?.problem?.title ?? (easyOk(item) ? "Doesn't fit your earlier parts" : "Not offered here (open box, combo or missing details)");
  return (
    <BottomSheet
      title={"🔍 Find " + kid(slot).title}
      onClose={onClose}
      testid="find-sheet"
      footer={
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(30);
          }}
          placeholder="Type a name or item code"
          className="h-14 w-full rounded-2xl border-4 border-[#ef4444] bg-[#1f2226] px-4 text-lg text-[#ececec] placeholder:text-[#a7adb4] outline-none"
          data-testid="find-search"
          aria-label="Search by name or item code"
          enterKeyHint="search"
        />
      }
    >
      <p className="text-sm font-bold text-muted" data-testid="find-count">
        {words.length ? results.filter((i) => fitIds.has(i.id)).length + " that fit · " + results.length + " match" : rec.fits.length + " that fit your PC, cheapest first"}
      </p>
      {elsewhere ? (
        <div className="mt-2 rounded-2xl border-2 border-line bg-elevated p-3" data-testid="find-elsewhere">
          <p className="text-base">
            That's {SLOT_BY_ID.get(elsewhere.slot)?.label.toLowerCase().startsWith("a") ? "an" : "a"} <b>{SLOT_BY_ID.get(elsewhere.slot)?.label}</b>: {shortName(elsewhere)}
          </p>
          {STEPS.includes(elsewhere.slot) ? (
            <button type="button" onClick={() => onJump(elsewhere.slot)} className={THUMB_BLUE + " mt-2 w-full"}>
              Go to {kid(elsewhere.slot).emoji} {kid(elsewhere.slot).title}
            </button>
          ) : null}
        </div>
      ) : null}
      {words.length && !results.length && !elsewhere ? <p className="mt-3 text-base">Nothing matches. Try fewer letters.</p> : null}
      <ul className="mt-2 space-y-2" data-testid="find-results">
        {results.slice(0, limit).map((item) => {
          const fits = fitIds.has(item.id);
          const cur = item.id === currentId;
          return (
            <li key={item.id} className={"rounded-2xl border-2 p-3 " + (fits ? "border-line bg-elevated" : "border-dashed border-line bg-subtle opacity-80")} data-testid="find-item" data-item={item.id} data-fits={fits ? "true" : "false"}>
              <p className="text-base font-semibold leading-snug">{item.name}</p>
              <CodeLabel code={item.itemCode} className={CODE_CHIP} />
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="min-w-0 text-xl font-extrabold tabular-nums">
                  <PriceInfo ccId={item.ccId} name={item.name} price={item.price}>{priceLabel(item)}</PriceInfo>
                  <OntarioStock ccId={item.ccId} name={item.name} price={item.price} className="mt-1 text-xs font-normal" />
                </span>
                {fits ? (
                  <button type="button" disabled={cur} onClick={() => onPick(item)} className="min-h-12 shrink-0 rounded-2xl bg-[#dc2626] px-5 text-base font-extrabold text-white disabled:opacity-40" data-testid="find-pick">
                    {cur ? "Picked ✓" : "Pick"}
                  </button>
                ) : (
                  <span className="shrink-0 rounded-xl bg-[#c2410c] px-2 py-1 text-xs font-bold text-white" data-testid="find-nofit">
                    🚫 Won't fit
                  </span>
                )}
              </div>
              {!fits ? <p className="mt-1 text-xs text-muted">{why(item)}</p> : null}
            </li>
          );
        })}
      </ul>
      {limit < results.length ? (
        <button type="button" onClick={() => setLimit((v) => v + 30)} className="mt-3 min-h-12 w-full rounded-2xl border-2 border-line text-base font-bold">
          Show more ({results.length - limit} left)
        </button>
      ) : null}
    </BottomSheet>
  );
}

const SORTS = [
  { id: "price-asc", label: "Lowest price" },
  { id: "price-desc", label: "Highest price" },
  { id: "score-desc", label: "Highest site score" },
] as const;

function Chips<T extends string>({ value, options, onChange, testid }: { value: T; options: readonly { id: T; label: string }[]; onChange: (v: T) => void; testid: string }) {
  return (
    <div className="flex gap-1 overflow-x-auto pb-1" data-testid={testid}>
      {options.map((o) => (
        <button key={o.id} type="button" onClick={() => onChange(o.id)} aria-pressed={value === o.id} className={"min-h-11 shrink-0 rounded-full border-2 px-4 text-sm " + (value === o.id ? "border-accent bg-accent font-semibold text-accent-fg" : "border-line bg-elevated")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const DESKTOPS = SHELF.filter((i) => i.slot === "desktop" && !i.open && !i.missingPrice && i.power != null);

export function AiBuilds({ lines, setLines, onUse, onCustomize }: { lines: Line[]; setLines: Setter; onUse: () => void; onCustomize: () => void }) {
  const [budget, setBudget] = useState("all");
  const [power, setPower] = useState("all");
  const [platform, setPlatform] = useState<"all" | "AMD" | "Intel">("all");
  const [checkedOnly, setCheckedOnly] = useState(false);
  const [variant, setVariant] = useState<"all" | AiBuild["variant"]>("all");
  const [game, setGame] = useState("all");
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>("price-asc");
  const [deskLimit, setDeskLimit] = useState(12);
  const band = BUDGETS.find((b) => b.id === budget)!;
  const ranks = POWER_WORDS.find((w) => w.id === power)!.ranks;
  const okRank = (score: number) => !ranks.length || ranks.includes(rankName(score));
  const shown = AI_BUILDS.filter((b) => band.test(b.total) && okRank(b.score) && (platform === "all" || b.platform === platform) && (!checkedOnly || b.fullyChecked) && (variant === "all" || b.variant === variant) && (game === "all" || b.games.includes(game))).sort((a, b) =>
    sort === "price-desc" ? b.total - a.total : sort === "score-desc" ? b.score - a.score || a.total - b.total : a.total - b.total,
  );
  const desks = DESKTOPS.filter((d) => band.test(d.price) && okRank(d.power ?? 0)).sort((a, b) => (sort === "price-desc" ? b.price - a.price : sort === "score-desc" ? (b.power ?? 0) - (a.power ?? 0) || a.price - b.price : a.price - b.price));

  function load(build: AiBuild, then: () => void) {
    if (!confirmReplace(lines)) return;
    setLines(build.lines.map((l) => ({ ...l })));
    then();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-5" data-testid="ai-page">
      <h2 className="font-display text-4xl font-medium leading-tight">AI builds</h2>
      <p className="mt-1 text-base text-muted">
        {AI_BUILDS.length} complete computers made from the parts on this site. Tap one to use it, or customize it.
      </p>
      <details className="mt-3 rounded-2xl border border-line bg-elevated p-3 text-sm">
        <summary className="cursor-pointer font-semibold">How these are made and checked</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>One build for each graphics card model on the shelf and each processor socket (AM4, AM5, LGA1700, LGA1851). The processor is the one whose site Power score is closest to the card's, and never costs more than the card.</li>
          <li>The rest is the cheapest new part that passes every check: matching socket and memory type, a case whose name lists the board size, and a power supply at the site's comfortable size for that card.</li>
          <li>Every build passes all checks with no conflict and has every core part. "Every check passed" means the cooler fit is confirmed too (the cooler's name lists the socket, or the processor comes with one). Otherwise the cooler fit isn't in the data, and the card says so.</li>
          <li>The score is the site's own desktop score, the same one the shelf's prebuilt desktops get. It's an estimate from the part names, not a lab test or an FPS number.</li>
          <li>Custom loop builds swap the cooler for a water loop from the cooling shelf: a CPU block (one whose name lists the socket when there is one), a pump and reservoir combo, a 360 mm radiator for a strong processor or 240 mm otherwise, single fans of the radiator's size for every fan spot, fittings and tubing of the same size, at least 2 m of tubing by the listing lengths, and coolant. Water block and radiator fit in the case are shown as not checked unless a name confirms them.</li>
          <li>Quiet builds use a case, CPU cooler and power supply whose own names say Silent, Quiet or Low-Noise (the brand name "be quiet!" alone doesn't count). There are no decibel numbers in the data, so this is not a measured noise level.</li>
          <li>Creator builds are strong builds with at least 64 GB of memory and a 2 TB or larger drive.</li>
          <li>Game tags come from the site's own game table: each game has a graphics Power level and memory size it needs, and the build's card and memory are compared with it. "Runs" means it meets both; "Low settings" means it is close. It's the site's 1080p store estimate, not an FPS test.</li>
        </ul>
      </details>
      <div className="mt-4 space-y-2">
        <Chips value={budget} options={BUDGETS} onChange={setBudget} testid="f-budget" />
        <Chips value={power} options={POWER_WORDS} onChange={setPower} testid="f-power" />
        <div className="flex flex-wrap items-center gap-2">
          <Chips value={platform} options={[{ id: "all", label: "AMD or Intel" }, { id: "AMD", label: "AMD" }, { id: "Intel", label: "Intel" }] as const} onChange={setPlatform} testid="f-platform" />
          <button type="button" onClick={() => setCheckedOnly((v) => !v)} aria-pressed={checkedOnly} className={"min-h-11 rounded-full border-2 px-4 text-sm " + (checkedOnly ? "border-ok bg-ok/15 font-semibold" : "border-line bg-elevated")} data-testid="f-checked">
            {checkedOnly ? "✓ Every check passed only" : "Every check passed only"}
          </button>
          <Chips value={variant} options={[{ id: "all", label: "Every style" }, { id: "standard", label: "Standard" }, { id: "loop", label: "Custom loop" }, { id: "quiet", label: "Quiet" }, { id: "creator", label: "Creator" }] as const} onChange={setVariant} testid="f-variant" />
          <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-line bg-elevated px-4 text-sm">
            Runs game
            <select value={game} onChange={(e) => setGame(e.target.value)} className="bg-transparent outline-none" data-testid="f-game">
              <option value="all">Any game</option>
              {PLAY_GAMES.map((g) => (
                <option key={g.tag} value={g.tag}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-line bg-elevated px-4 text-sm">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="bg-transparent outline-none">
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted" data-testid="ai-count">
        Showing {shown.length} of {AI_BUILDS.length} AI builds
      </p>
      {!shown.length ? <p className="mt-3 rounded-2xl border border-line bg-elevated p-4">No AI build matches. Try a different price or power.</p> : null}
      <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((b) => (
          <li key={b.id} className="flex flex-col rounded-3xl border border-line bg-elevated p-4" data-testid="ai-card" data-id={b.id} data-total={Math.round(b.total * 100)}>
            <div className="flex flex-wrap gap-1">
              <span className="rounded-full bg-subtle px-2 py-0.5 text-xs font-semibold">
                {rankName(b.score)} {b.score}
              </span>
              <span className="rounded-full bg-subtle px-2 py-0.5 text-xs">
                {b.platform} {b.socket}
              </span>
              {b.variant !== "standard" ? (
                <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold" data-testid="ai-variant">
                  {b.variant === "loop" ? "💧 Custom loop" : b.variant === "quiet" ? "🤫 Quiet build" : "🎬 Creator"}
                </span>
              ) : null}
              {b.fullyChecked ? <Badge status="ok">✓ Every check passed</Badge> : <Badge status="unknown">{b.checks.find((k) => k.status === "unknown")?.title ?? "Some fit not in data"}</Badge>}
            </div>
            <h3 className="mt-2 text-xl font-semibold leading-snug">{b.title}</h3>
            <p className="text-3xl font-semibold tabular-nums">{money(b.total)}</p>
            {b.note ? <p className="mt-1 text-xs text-muted" data-testid="ai-note">{b.note}</p> : null}
            <div className="mt-2" data-testid="ai-games">
              <p className="text-xs font-semibold">{b.games.length ? "Runs (site 1080p estimate):" : "No game in the site table runs at full settings."}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {b.games.map((g) => (
                  <span key={g} className="rounded-full bg-ok/15 px-2 py-0.5 text-xs" data-testid="ai-game">
                    {g}
                  </span>
                ))}
                {b.gamesLow.map((g) => (
                  <span key={g} className="rounded-full bg-subtle px-2 py-0.5 text-xs text-muted" data-testid="ai-game-low">
                    {g} (low settings)
                  </span>
                ))}
              </div>
            </div>
            <ul className="mt-2 flex-1 space-y-1 text-sm">
              {b.lines.map((l) => {
                const item = SHELF_BY_ID.get(l.id)!;
                return (
                  <li key={l.id}>
                    <span className="text-muted">{SLOT_BY_ID.get(item.slot)?.label}: </span>
                    {l.qty > 1 ? <span className="font-semibold">{l.qty} × </span> : null}
                    {shortName(item)}
                    <CodeLabel code={item.itemCode} className="ml-1 text-xs text-muted" />
                  </li>
                );
              })}
              {b.lines.every((l) => SHELF_BY_ID.get(l.id)?.slot !== "cooler") ? <li className="text-muted">{b.variant === "loop" ? "CPU cooler: the custom loop (see Cooling parts)" : "CPU cooler: comes with the processor"}</li> : null}
            </ul>
            <p className="mt-2 text-xs text-muted">
              {b.okChecks} checks matched{b.unknownChecks ? ", " + b.unknownChecks + " not in the data" : ""}. No conflicts.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => load(b, onUse)} className="min-h-12 rounded-2xl bg-accent font-semibold text-accent-fg" data-testid="ai-use">
                Use this build
              </button>
              <button type="button" onClick={() => load(b, onCustomize)} className="min-h-12 rounded-2xl border-2 border-line font-semibold" data-testid="ai-customize">
                Customize
              </button>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="font-display mt-10 text-3xl font-medium leading-tight">Ready-made desktops from the shelf</h2>
      <p className="mt-1 text-base text-muted">Finished computers the store already sells, with the site's desktop score from their listing. {desks.length} match your filters.</p>
      <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" data-testid="desk-list">
        {desks.slice(0, deskLimit).map((d) => (
          <li key={d.id} className="flex flex-col rounded-3xl border border-line bg-elevated p-4" data-testid="desk-card">
            <span className="self-start rounded-full bg-subtle px-2 py-0.5 text-xs font-semibold">
              {rankName(d.power ?? 0)} {d.power}
            </span>
            <p className="mt-2 flex-1 text-base font-medium leading-snug">{d.name}</p>
            <CodeLabel code={d.itemCode} className="mt-1 block text-sm text-muted" />
            <p className="mt-2 text-2xl font-semibold tabular-nums">{priceLabel(d)}</p>
            <button
              type="button"
              onClick={() => {
                if (!confirmReplace(lines)) return;
                setLines([{ id: d.id, qty: 1 }]);
                onUse();
              }}
              className="mt-3 min-h-12 rounded-2xl bg-accent font-semibold text-accent-fg"
            >
              Use this computer
            </button>
          </li>
        ))}
      </ul>
      {deskLimit < desks.length ? (
        <button type="button" onClick={() => setDeskLimit((v) => v + 12)} className={SECOND + " mt-3"}>
          Show more desktops ({desks.length - deskLimit} left)
        </button>
      ) : null}
    </div>
  );
}
