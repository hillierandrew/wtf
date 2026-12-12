import { QrButton } from "@/components/qr-button";
import { OntarioStock, PriceInfo } from "@/components/price-info";
import { useMemo, useState } from "react";
import { CodeLabel } from "@/components/item-code";
import { Badge, chips, priceLabel, STATUS_LABEL } from "@/components/pc-bits";
import { orderCodesText, checkBuild, coveredBy, money, shortName, SLOT_BY_ID, SLOTS, summaryHeadline, totals, type Line, type SlotId } from "@/lib/pc-build";
import { BUDGETS, nextStep, PLAY_GAMES, POWER_WORDS, progress, rankName, recommend, STEP_WORDS, STEPS, type AiBuild, type Pick } from "@/lib/pc-easy";
import { AI_BUILDS, SHELF, SHELF_BY_ID, type ShelfItem } from "@/lib/pc-parts";

type Setter = (next: Line[]) => void;
type Tools = { copy: (text: string, done: string) => void; share: () => void };

const BIG = "min-h-14 w-full rounded-2xl px-5 text-lg font-semibold";
const PRIMARY = BIG + " bg-accent text-accent-fg";
const SECOND = BIG + " border-2 border-line bg-elevated";

const PICK_STYLE: Record<Pick["label"], { icon: string; tone: string }> = {
  "Best match": { icon: "⭐", tone: "border-accent ring-2 ring-accent/40" },
  "Cheapest that fits": { icon: "💰", tone: "border-line" },
  "Most power": { icon: "⚡", tone: "border-line" },
  "Most space": { icon: "📦", tone: "border-line" },
};

function confirmReplace(lines: Line[]): boolean {
  return !lines.length || window.confirm("Replace the parts you already picked with this build?");
}

function Progress({ lines, current, onJump }: { lines: Line[]; current: SlotId | "done" | null; onJump: (slot: SlotId) => void }) {
  const p = progress(lines, SHELF_BY_ID);
  const covered = coveredBy(lines, SHELF_BY_ID);
  return (
    <div className="rounded-2xl border border-line bg-elevated p-3" data-testid="progress">
      <div className="flex items-center justify-between gap-3">
        <p className="text-lg font-semibold" data-testid="progress-text">
          {p.done} of {p.total} parts picked
        </p>
        <p className="text-sm text-muted">{money(totals(lines, SHELF_BY_ID).total)}</p>
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-subtle">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: (p.done / p.total) * 100 + "%" }} />
      </div>
      <ol className="mt-3 flex gap-1 overflow-x-auto pb-1">
        {STEPS.map((slot, i) => {
          const done = lines.some((l) => SHELF_BY_ID.get(l.id)?.slot === slot) || covered.has(slot);
          const here = current === slot;
          return (
            <li key={slot} className="shrink-0">
              <button
                type="button"
                onClick={() => onJump(slot)}
                aria-current={here ? "step" : undefined}
                className={"h-10 rounded-full border px-3 text-sm " + (here ? "border-accent bg-accent font-semibold text-accent-fg" : done ? "border-ok/50 bg-ok/10" : "border-line")}
              >
                {done ? "✓ " : i + 1 + ". "}
                {STEP_WORDS[slot].title.replace(/ \(.*\)/, "")}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function PartRow({ item, qty }: { item: ShelfItem; qty: number }) {
  return (
    <li className="py-2" data-id={item.id} data-qty={qty} data-price={item.missingPrice ? "" : String(item.price)}>
      <div className="flex justify-between gap-3">
        <span className="text-xs text-muted">
          {SLOT_BY_ID.get(item.slot)?.label}
          {qty > 1 ? " × " + qty : ""}
        </span>
        <span className="shrink-0 tabular-nums">{item.missingPrice ? "No price" : money((Math.round(item.price * 100) * qty) / 100)}</span>
      </div>
      <p className="leading-snug">{item.name}</p>
      <CodeLabel code={item.itemCode} className="block text-sm text-muted" />
    </li>
  );
}

export function EasyFlow({ lines, setLines, tools, onAi, onAdvanced }: { lines: Line[]; setLines: Setter; tools: Tools; onAi: () => void; onAdvanced: () => void }) {
  const [view, setView] = useState<SlotId | "start" | "done">(() => (lines.length ? nextStep(lines, SHELF_BY_ID) ?? "done" : "start"));
  const [showAll, setShowAll] = useState(false);
  const [limit, setLimit] = useState(20);
  const step = view !== "start" && view !== "done" ? view : null;
  const rec = useMemo(() => (step ? recommend(step, lines, SHELF, SHELF_BY_ID) : null), [step, lines]);
  const covered = coveredBy(lines, SHELF_BY_ID);
  const p = progress(lines, SHELF_BY_ID);

  function go(next: SlotId | "start" | "done") {
    setView(next);
    setShowAll(false);
    setLimit(20);
    if (typeof window !== "undefined") document.querySelector("[data-testid=easy-top]")?.scrollIntoView({ block: "start" });
  }
  function pick(item: ShelfItem) {
    const base = SLOT_BY_ID.get(item.slot)?.multi ? lines.filter((l) => SHELF_BY_ID.get(l.id)?.slot !== item.slot) : lines;
    const next = [...base.filter((l) => SHELF_BY_ID.get(l.id)?.slot !== item.slot), { id: item.id, qty: 1 }];
    setLines(next);
    go(nextStep(next, SHELF_BY_ID) ?? "done");
  }

  if (view === "start") {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6" data-testid="easy-start">
        <span data-testid="easy-top" />
        <h2 className="font-display text-4xl font-medium leading-tight">Let's build a computer!</h2>
        <p className="text-lg text-muted">Two easy ways. You can't pick parts that don't fit: they're hidden for you.</p>
        <button type="button" onClick={() => go(nextStep(lines, SHELF_BY_ID) ?? "done")} className={PRIMARY + " min-h-20 text-xl"} data-testid="start-steps">
          🧩 {p.done ? "Keep going (" + p.done + " of " + p.total + " picked)" : "Build it step by step"}
        </button>
        <button type="button" onClick={onAi} className={SECOND + " min-h-20 text-xl"} data-testid="start-ai">
          ⭐ Pick a ready-made AI build ({AI_BUILDS.length})
        </button>
        <button type="button" onClick={onAdvanced} className="w-full text-center text-sm text-muted underline">
          I know what I'm doing: open the advanced builder
        </button>
      </div>
    );
  }

  if (view === "done") {
    const t = totals(lines, SHELF_BY_ID);
    const checks = checkBuild(lines, SHELF_BY_ID);
    const head = summaryHeadline(checks);
    const missing = nextStep(lines, SHELF_BY_ID);
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6" data-testid="easy-done">
        <span data-testid="easy-top" />
        <Progress lines={lines} current="done" onJump={go} />
        {missing ? (
          <div className="rounded-2xl border-2 border-[#f8d000] bg-[#f8d000]/15 p-4">
            <p className="text-lg font-semibold">Almost! You still need a {STEP_WORDS[missing].title.toLowerCase()}.</p>
            <button type="button" onClick={() => go(missing)} className={PRIMARY + " mt-3"}>
              Pick it now
            </button>
          </div>
        ) : (
          <h2 className="font-display text-4xl font-medium leading-tight">🎉 Your computer is ready!</h2>
        )}
        <div className="rounded-3xl border border-line bg-elevated p-4">
          <p className="text-sm text-muted">Total</p>
          <p className="text-5xl font-semibold tabular-nums" data-testid="done-total" data-cents={t.cents}>
            {money(t.total)}
          </p>
          <p className="text-xs text-muted">Shelf prices added up. Taxes and shipping not included.{t.fromPrices ? " Includes a starting (from) price." : ""}</p>
          <ul className="mt-3 divide-y divide-line text-sm" data-testid="done-lines">
            {SLOTS.flatMap((slot) =>
              lines
                .filter((l) => SHELF_BY_ID.get(l.id)?.slot === slot.id)
                .map((l) => <PartRow key={l.id} item={SHELF_BY_ID.get(l.id)!} qty={l.qty} />),
            )}
          </ul>
          <p className="mt-3 text-sm" data-testid="done-headline">
            <Badge status={head.status}>{head.status === "ok" || head.status === "unknown" ? "No conflicts found" : STATUS_LABEL[head.status]}</Badge> <span className="ml-1">{head.text}</span>
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {checks.map((c) => (
              <li key={c.key}>
                <Badge status={c.status} /> <span className="ml-1">{c.title}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-base">To order, copy this list and give it to the store. The item codes tell them exactly which parts you mean.</p>
        <button type="button" onClick={() => tools.copy(orderCodesText(lines, SHELF_BY_ID), "Order list copied")} className={PRIMARY} data-testid="copy-order">
          📋 Copy my order list
        </button>
        <QrButton text={orderCodesText(lines, SHELF_BY_ID)} className="min-h-12 w-full rounded-2xl border-2 border-line bg-elevated text-base font-semibold" />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={tools.share} className={SECOND}>
            Share
          </button>
          <button type="button" onClick={() => go(STEPS[0])} className={SECOND}>
            Change a part
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Start over with an empty computer?")) {
                setLines([]);
                go("start");
              }
            }}
            className={SECOND}
          >
            Start over
          </button>
          <button type="button" onClick={onAdvanced} className={SECOND}>
            Advanced
          </button>
        </div>
      </div>
    );
  }

  const slot = view;
  const words = STEP_WORDS[slot];
  const index = STEPS.indexOf(slot);
  const current = lines.map((l) => SHELF_BY_ID.get(l.id)).find((i) => i?.slot === slot);
  const by = covered.get(slot);
  const fits = (rec?.fits ?? []) as ShelfItem[];
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6" data-testid="easy-step" data-step={slot}>
      <span data-testid="easy-top" />
      <Progress lines={lines} current={slot} onJump={go} />
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">
          Step {index + 1} of {STEPS.length}
        </p>
        <h2 className="font-display text-4xl font-medium leading-tight" data-testid="step-title">
          {words.title}
        </h2>
        <p className="mt-1 text-lg text-muted">{words.say}</p>
      </div>

      {by && !current ? (
        <div className="rounded-2xl border-2 border-ok/50 bg-ok/10 p-4">
          <p className="text-lg font-semibold">✓ Already covered!</p>
          <p className="text-base">{by.coolerIncluded && slot === "cooler" ? "Your processor's name says it comes with a cooler." : shortName(by) + " already includes this."} Nothing to pick here.</p>
          <button type="button" onClick={() => go(nextStep(lines, SHELF_BY_ID) ?? "done")} className={PRIMARY + " mt-3"}>
            Next step
          </button>
        </div>
      ) : null}

      {current ? (
        <div className="rounded-2xl border-2 border-ok/50 bg-ok/10 p-4" data-testid="step-current">
          <p className="text-sm text-muted">You picked</p>
          <p className="text-lg font-semibold leading-snug">{current.name}</p>
          <CodeLabel code={current.itemCode} className="block text-sm text-muted" />
          <button type="button" onClick={() => go(nextStep(lines, SHELF_BY_ID) ?? "done")} className={PRIMARY + " mt-3"}>
            Keep it, next step
          </button>
          <p className="mt-2 text-sm text-muted">Or pick a different one below.</p>
        </div>
      ) : null}

      {rec && rec.picks.length ? (
        <div className="space-y-3" data-testid="recs">
          <h3 className="text-xl font-semibold">{current ? "Other good choices" : "Our picks for you"}</h3>
          {rec.picks.map((pick) => {
            const item = pick.item as ShelfItem;
            const style = PICK_STYLE[pick.label];
            return (
              <article key={item.id} className={"rounded-3xl border-2 bg-elevated p-4 " + style.tone} data-testid="rec" data-label={pick.label} data-item={item.id}>
                <p className="text-base font-semibold">
                  {style.icon} {pick.label}
                  {pick.label === "Best match" ? <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-accent-fg">Recommended</span> : null}
                </p>
                <p className="mt-1 text-lg font-medium leading-snug">{item.name}</p>
                <CodeLabel code={item.itemCode} className="mt-1 block text-sm text-muted" />
                <p className="mt-2 text-sm">{pick.why}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {chips(item).map((c) => (
                    <span key={c} className="rounded-full bg-subtle px-2 py-0.5 text-xs">
                      {c}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-2xl font-semibold tabular-nums"><PriceInfo ccId={item.ccId} name={item.name} price={item.price}>{priceLabel(item)}</PriceInfo> <OntarioStock ccId={item.ccId} name={item.name} price={item.price} className="font-normal" /></span>
                  <button type="button" onClick={() => pick_(item)} className="min-h-12 rounded-2xl bg-accent px-6 text-lg font-semibold text-accent-fg" data-testid="rec-pick" disabled={current?.id === item.id}>
                    {current?.id === item.id ? "Picked ✓" : "Pick this"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : !by ? (
        <p className="rounded-2xl border border-line bg-elevated p-4 text-base">Nothing on the shelf fits what you picked for this step. Go back and change an earlier part.</p>
      ) : null}

      {rec && fits.length > rec.picks.length ? (
        <div>
          <button type="button" onClick={() => setShowAll((v) => !v)} className={SECOND} data-testid="show-all">
            {showAll ? "Hide the full list" : "See all " + fits.length + " that fit"}
          </button>
          {showAll ? (
            <ul className="mt-3 space-y-2" data-testid="all-fits">
              {fits.slice(0, limit).map((item) => (
                <li key={item.id} className="flex items-center gap-3 rounded-2xl border border-line bg-elevated p-3">
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug">{item.name}</p>
                    <CodeLabel code={item.itemCode} className="block text-xs text-muted" />
                    <p className="text-sm font-semibold tabular-nums"><PriceInfo ccId={item.ccId} name={item.name} price={item.price}>{priceLabel(item)}</PriceInfo></p>
                  </div>
                  <button type="button" onClick={() => pick_(item)} className="min-h-11 shrink-0 rounded-xl border-2 border-accent px-4 font-semibold">
                    Pick
                  </button>
                </li>
              ))}
              {limit < fits.length ? (
                <li>
                  <button type="button" onClick={() => setLimit((v) => v + 20)} className={SECOND}>
                    Show more ({fits.length - limit} left)
                  </button>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      ) : null}
      {rec && rec.hidden ? <p className="text-sm text-muted" data-testid="hidden-note">{rec.hidden} don't fit what you already picked, so they're hidden. Open box and combo listings are only in the advanced builder.</p> : null}

      <div className="grid grid-cols-2 gap-2 pt-2">
        <button type="button" onClick={() => go(index > 0 ? STEPS[index - 1] : "start")} className={SECOND}>
          ← Back
        </button>
        <button type="button" onClick={() => go(index < STEPS.length - 1 ? STEPS[index + 1] : "done")} className={SECOND}>
          Skip →
        </button>
      </div>
    </div>
  );

  function pick_(item: ShelfItem) {
    pick(item);
  }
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
