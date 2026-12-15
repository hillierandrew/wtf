import { useMemo, useState } from "react";
import { CodeLabel } from "@/components/item-code";
import { OntarioStock, PriceInfo } from "@/components/price-info";
import { addPart, candidateStatus, money, shortName, type Line, type SlotId } from "@/lib/pc-build";
import { STEP_KID } from "@/lib/pc-easy";
import { SHELF, SHELF_BY_ID, type ShelfItem } from "@/lib/pc-parts";

const ORDER: SlotId[] = ["gpu", "cpu", "memory", "storage", "cooler", "psu", "case", "motherboard"];
const GOALS = [
  { id: "faster", title: "More speed", say: "A higher Power score than what you have." },
  { id: "room", title: "More space", say: "More gigabytes than the part you have." },
  { id: "less", title: "Spend less", say: "A lower shelf price that still fits." },
  { id: "fits", title: "Just one that fits", say: "Anything that works with the parts you keep." },
] as const;
const BUDGETS: { id: number | null; label: string }[] = [
  { id: null, label: "Any price" },
  { id: 150, label: "Under $150" },
  { id: 300, label: "Under $300" },
  { id: 500, label: "Under $500" },
  { id: 800, label: "Under $800" },
];

type GoalId = (typeof GOALS)[number]["id"];
type Named = ShelfItem | "skip";
type Step = "what" | "have" | "want" | "done";

const ASK: Record<SlotId, { have: string; stay: string; noun: string }> = {
  gpu: { have: "What graphics card do you have?", stay: "Which graphics card is staying?", noun: "graphics card" },
  cpu: { have: "What processor do you have?", stay: "Which processor is staying?", noun: "processor" },
  memory: { have: "What memory do you have?", stay: "Which memory is staying?", noun: "memory" },
  storage: { have: "What storage do you have?", stay: "Which storage is staying?", noun: "storage" },
  cooler: { have: "What cooler do you have?", stay: "Which cooler is staying?", noun: "cooler" },
  psu: { have: "What power supply do you have?", stay: "Which power supply is staying?", noun: "power supply" },
  case: { have: "What case do you have?", stay: "Which case is staying?", noun: "case" },
  motherboard: { have: "What motherboard do you have?", stay: "Which motherboard is staying?", noun: "motherboard" },
  fans: { have: "", stay: "", noun: "" },
  "cooling-parts": { have: "", stay: "", noun: "" },
  "power-cables": { have: "", stay: "", noun: "" },
  "case-parts": { have: "", stay: "", noun: "" },
  expansion: { have: "", stay: "", noun: "" },
  monitor: { have: "", stay: "", noun: "" },
  mount: { have: "", stay: "", noun: "" },
  keyboard: { have: "", stay: "", noun: "" },
  mouse: { have: "", stay: "", noun: "" },
  headset: { have: "", stay: "", noun: "" },
  speaker: { have: "", stay: "", noun: "" },
  pad: { have: "", stay: "", noun: "" },
  "keyboard-parts": { have: "", stay: "", noun: "" },
  desktop: { have: "", stay: "", noun: "" },
};

function kid(slot: SlotId) {
  return STEP_KID[slot] ?? { emoji: "•", title: slot, say: "" };
}

export function UpgradeFlow({ onClose, onUse }: { onClose: () => void; onUse?: (lines: Line[]) => void }) {
  const [step, setStep] = useState<Step>("what");
  const [replacing, setReplacing] = useState<SlotId[]>([]);
  const [named, setNamed] = useState<Partial<Record<SlotId, Named>>>({});
  const [queue, setQueue] = useState<SlotId[]>([]);
  const [at, setAt] = useState(0);
  const [query, setQuery] = useState("");
  const [goal, setGoal] = useState<GoalId>("fits");
  const [budget, setBudget] = useState<number | null>(null);
  const [picked, setPicked] = useState<Partial<Record<SlotId, string>>>({});

  const current = queue[at];
  const staying = current ? !replacing.includes(current) : false;

  const suggestions = useMemo(() => {
    if (!current) return [];
    const q = query.trim().toLowerCase();
    const pool = SHELF.filter((item) => item.slot === current && !item.missingPrice && !item.open);
    const matched = q ? pool.filter((item) => item.blob.includes(q) || (item.itemCode ?? "").toLowerCase().includes(q)) : pool;
    return matched.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name)).slice(0, q ? 8 : 6);
  }, [current, query]);

  function toggle(slot: SlotId) {
    setReplacing((list) => (list.includes(slot) ? list.filter((item) => item !== slot) : [...list, slot]));
  }

  function startHave() {
    const stay = ORDER.filter((slot) => !replacing.includes(slot));
    const next = [...stay, ...replacing];
    setQueue(next);
    setAt(0);
    setQuery("");
    setNamed({});
    setStep("have");
  }

  function chooseHave(item: Named) {
    if (!current) return;
    const nextNamed = { ...named, [current]: item };
    setNamed(nextNamed);
    setQuery("");
    if (at + 1 < queue.length) setAt(at + 1);
    else setStep("want");
  }

  const keptLines = useMemo(() => {
    let lines: Line[] = [];
    for (const slot of ORDER) {
      if (replacing.includes(slot)) continue;
      const item = named[slot];
      if (item && item !== "skip") lines = addPart(lines, item, SHELF_BY_ID);
    }
    return lines;
  }, [named, replacing]);

  const plans = useMemo(() => {
    return replacing.map((slot) => {
      const have = named[slot];
      const old = have && have !== "skip" ? have : null;
      let hidden = 0;
      const cards: ShelfItem[] = [];
      const pool = SHELF.filter((item) => item.slot === slot && !item.missingPrice && !item.open && !item.fromPrice);
      for (const item of pool) {
        if (budget != null && item.price > budget) {
          hidden += 1;
          continue;
        }
        const status = candidateStatus(keptLines, item, SHELF_BY_ID);
        if (status && (status.status === "conflict" || status.status === "check")) {
          hidden += 1;
          continue;
        }
        if (goal === "faster" && old?.power && item.power && item.power <= old.power) continue;
        if (goal === "room" && old?.gb && item.gb && item.gb <= old.gb) continue;
        if (goal === "less" && old && item.price >= old.price) continue;
        cards.push(item);
      }
      cards.sort((a, b) => {
        if (goal === "faster") return (b.power ?? 0) - (a.power ?? 0) || a.price - b.price;
        if (goal === "room") return (b.gb ?? 0) - (a.gb ?? 0) || a.price - b.price;
        return a.price - b.price || a.name.localeCompare(b.name);
      });
      return { slot, have: old, cards: cards.slice(0, 4), hidden };
    });
  }, [replacing, named, keptLines, goal, budget]);

  function useIt() {
    let lines = keptLines;
    for (const plan of plans) {
      const id = picked[plan.slot] ?? plan.cards[0]?.id;
      const item = id ? SHELF_BY_ID.get(id) : undefined;
      if (item) lines = addPart(lines, item, SHELF_BY_ID);
    }
    onUse?.(lines);
    if (!onUse) onClose();
  }

  const goalMeta = GOALS.find((item) => item.id === goal) ?? GOALS[3];

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-bg text-fg" data-testid="upgrade" role="dialog" aria-modal="true" aria-label="Upgrade a PC">
      <header className="shrink-0 border-b border-line px-4 pt-[max(0.75rem,var(--sa-t))] pb-3">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Upgrade</p>
          <button type="button" onClick={onClose} className="h-10 rounded-full border border-line px-4 text-sm">
            Close
          </button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-2xl px-4 py-4">
          {step === "what" ? (
            <section>
              <h1 className="font-display text-4xl font-medium leading-none">What are you upgrading?</h1>
              <p className="mt-2 text-base leading-snug text-muted">Tap every part you want to replace. Then name what you already have, so the new one has to fit the rest.</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {ORDER.map((slot) => {
                  const on = replacing.includes(slot);
                  return (
                    <button key={slot} type="button" aria-pressed={on} onClick={() => toggle(slot)} data-testid="upgrade-part" className={"min-h-16 rounded-2xl border px-3 py-3 text-left " + (on ? "border-accent bg-accent text-accent-fg" : "border-line bg-elevated")}>
                      <span className="block text-sm font-semibold">{kid(slot).emoji} {kid(slot).title}</span>
                      <span className="mt-1 block text-xs">{on ? "Replacing" : "Stays"}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {step === "have" && current ? (
            <section>
              <p className="text-sm text-muted">{at + 1} of {queue.length}{staying ? " · this one stays" : ""}</p>
              <h1 className="font-display mt-1 text-3xl font-medium leading-none">{staying ? ASK[current].stay : ASK[current].have}</h1>
              <p className="mt-2 text-base leading-snug text-muted">{staying ? "The new part has to fit this. Skip it if you don't know the exact model." : "Used only to compare speed, size, or price. Skip it if you don't know the exact model."}</p>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={"Search " + ASK[current].noun} aria-label={"Search " + ASK[current].noun} data-testid="upgrade-search" className="mt-4 h-12 w-full rounded-2xl border border-line bg-elevated px-3 text-base outline-none" />
              <p className="mt-3 text-sm text-muted">{query ? "Matches" : "A few from the shelf"}</p>
              <ul className="mt-2 space-y-2">
                {suggestions.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => chooseHave(item)} className="w-full rounded-2xl border border-line bg-elevated px-3 py-3 text-left">
                      <span className="block text-sm font-medium leading-snug">{item.name}</span>
                      <CodeLabel code={item.itemCode} className="mt-1 block text-xs text-muted" />
                      <span className="mt-1 block text-sm font-semibold tabular-nums">{money(item.price)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {!suggestions.length ? <p className="mt-3 text-sm text-muted">Nothing on the shelf matches that.</p> : null}
            </section>
          ) : null}

          {step === "want" ? (
            <section>
              <h1 className="font-display text-4xl font-medium leading-none">What do you want instead?</h1>
              <p className="mt-2 text-base leading-snug text-muted">Replacing {replacing.map((slot) => ASK[slot].noun).join(", ")}. Speed and size only count when both listings actually have that number.</p>
              <div className="mt-4 space-y-2">
                {GOALS.map((item) => (
                  <button key={item.id} type="button" onClick={() => setGoal(item.id)} data-testid="upgrade-want" className={"w-full rounded-2xl border px-4 py-3 text-left " + (goal === item.id ? "border-accent bg-accent text-accent-fg" : "border-line bg-elevated")}>
                    <span className="block text-base font-semibold">{item.title}</span>
                    <span className="mt-0.5 block text-sm">{item.say}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                {BUDGETS.map((item) => (
                  <button key={item.label} type="button" onClick={() => setBudget(item.id)} className={"h-11 shrink-0 rounded-full border px-4 text-sm " + (budget === item.id ? "border-accent bg-accent text-accent-fg" : "border-line")}>
                    {item.label}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {step === "done" ? (
            <section>
              <h1 className="font-display text-4xl font-medium leading-none">{goalMeta.title}</h1>
              <p className="mt-2 text-base text-muted">{goalMeta.say}{budget == null ? "" : " Each new part is " + BUDGETS.find((item) => item.id === budget)?.label.toLowerCase() + "."}</p>
              <ul className="mt-4 space-y-4">
                {plans.map((plan) => (
                  <li key={plan.slot} className="rounded-2xl border border-line bg-elevated p-3" data-testid="upgrade-slot">
                    <p className="text-base font-semibold">{kid(plan.slot).emoji} {kid(plan.slot).title}</p>
                    <p className="mt-1 text-sm text-muted">{plan.have ? "You have " + shortName(plan.have) + "." : "You didn't name what you have now, so this is not compared as faster or bigger."}</p>
                    {plan.cards.length ? (
                      <ul className="mt-2 space-y-2">
                        {plan.cards.map((item) => {
                          const on = (picked[plan.slot] ?? plan.cards[0].id) === item.id;
                          return (
                            <li key={item.id}>
                              <button type="button" onClick={() => setPicked((current) => ({ ...current, [plan.slot]: item.id }))} data-testid="upgrade-card" className={"w-full rounded-2xl border px-3 py-3 text-left " + (on ? "border-accent bg-subtle" : "border-line")}>
                                <span className="block text-sm font-medium leading-snug">{on ? "Selected. " : ""}{item.name}</span>
                                <CodeLabel code={item.itemCode} className="mt-1 block text-xs text-muted" />
                                <span className="mt-1 flex items-center gap-2 text-sm font-semibold tabular-nums">
                                  <PriceInfo ccId={item.ccId} name={item.name} price={item.price}>{money(item.price)}</PriceInfo>
                                  <OntarioStock ccId={item.ccId} name={item.name} price={item.price} className="font-normal" />
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-muted" data-testid="upgrade-empty">
                        Nothing {budget == null ? "" : "inside that budget "}fits.{plan.hidden ? " " + plan.hidden + " were set aside." : ""} Try "Just one that fits", or skip a part you weren't sure about.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
      <footer className="shrink-0 border-t border-line px-4 py-3 pb-[max(0.75rem,var(--sa-b))]">
        <div className="mx-auto flex w-full max-w-2xl gap-2">
          {step === "what" ? (
            <button type="button" disabled={!replacing.length} onClick={startHave} data-testid="upgrade-next" className="h-12 flex-1 rounded-full bg-accent text-base font-medium text-accent-fg disabled:opacity-40">
              {replacing.length ? "Name what you have" : "Pick at least one part"}
            </button>
          ) : null}
          {step === "have" ? (
            <>
              <button type="button" onClick={() => { if (at === 0) setStep("what"); else { setAt(at - 1); setQuery(""); } }} className="h-12 rounded-full border border-line px-4 text-base">
                Back
              </button>
              <button type="button" onClick={() => chooseHave("skip")} data-testid="upgrade-skip" className="h-12 flex-1 rounded-full bg-accent text-base font-medium text-accent-fg">
                {staying ? "Skip, I don't know" : "Skip this one"}
              </button>
            </>
          ) : null}
          {step === "want" ? (
            <>
              <button type="button" onClick={() => { setStep("have"); setAt(Math.max(0, queue.length - 1)); }} className="h-12 rounded-full border border-line px-4 text-base">
                Back
              </button>
              <button type="button" onClick={() => setStep("done")} data-testid="upgrade-show" className="h-12 flex-1 rounded-full bg-accent text-base font-medium text-accent-fg">
                Show parts
              </button>
            </>
          ) : null}
          {step === "done" ? (
            <>
              <button type="button" onClick={() => setStep("want")} className="h-12 rounded-full border border-line px-4 text-base">
                Back
              </button>
              <button type="button" onClick={useIt} data-testid="upgrade-use" className="h-12 flex-1 rounded-full bg-accent text-base font-medium text-accent-fg">
                {onUse ? "Use these parts" : "Done"}
              </button>
            </>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
