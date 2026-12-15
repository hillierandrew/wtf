import { useMemo, useState } from "react";
import raw from "@/data/laptops.json";
import simRaw from "@/data/sim.json";
import { PARTS, explainLaptop, explainPart, laptopBits, machineScore, money } from "@/lib/catalog";
import { RankBadge } from "@/components/rank";
import { AddButton, AddPack, RuleLine } from "@/components/bag";
import { CodeLabel, useShowCodes } from "@/components/item-code";
import { CopyList } from "@/components/copy-list";
import { QrButton } from "@/components/qr-button";
import { bagLineCode, keyBag, lapBag, partBag, simBag, type BagLine } from "@/lib/bag";
import { KEYS } from "@/lib/keyboard";
import { guide, type GuideLine } from "@/lib/five-pick";
import { pickLaptop, type LapAge, type LapCarry, type LapJob, type LapSize, type LapTouch, type LapYears, type ShelfLap } from "@/lib/five-laptop";

const JOBS = [
  { id: "games", label: "Games", line: "Playing is the main thing." },
  { id: "soft", label: "Software", line: "Photos, video, code, or Office." },
  { id: "school", label: "School", line: "Class, notes, and a browser." },
  { id: "work", label: "Work", line: "The desk. Mail, sheets, and calls." },
  { id: "grandma", label: "Grandma", line: "Email, photos, and a video call." },
  { id: "zoom", label: "Zoom", line: "Meetings. Nothing else." },
  { id: "think", label: "A model at home", line: "A small model on the machine." },
] as const;

const GAMES = [
  { id: "valorant", label: "Valorant", line: "A light shooter. A big card is wasted.", group: "Light" },
  { id: "league", label: "League", line: "A light game. A normal machine.", group: "Light" },
  { id: "roblox", label: "Roblox", line: "Not a gaming tower.", group: "Light" },
  { id: "sims", label: "The Sims", line: "A normal computer.", group: "Light" },
  { id: "minecraft", label: "Minecraft", line: "Vanilla. A bigger card does not help.", group: "Light" },
  { id: "fortnite", label: "Fortnite", line: "A mid card. Not the top card.", group: "The usual" },
  { id: "cs2", label: "Counter-Strike", line: "High frames at 1080p.", group: "The usual" },
  { id: "gta", label: "GTA", line: "Open world. A solid card.", group: "The usual" },
  { id: "elden", label: "Elden Ring", line: "A big single-player game.", group: "The usual" },
  { id: "baldur", label: "Baldur's Gate", line: "A story game. Memory matters.", group: "The usual" },
  { id: "shooters", label: "Shooters", line: "They want frames. Spend on the card.", group: "Heavy" },
  { id: "cod", label: "Call of Duty", line: "Heavy. NVIDIA and lots of memory.", group: "Heavy" },
  { id: "cyberpunk", label: "Cyberpunk", line: "1440p. The strongest card that fits.", group: "Heavy" },
  { id: "shaders", label: "Modded Minecraft", line: "Shaders and packs. A real card.", group: "Heavy" },
  { id: "vr", label: "VR", line: "A headset. Needs a strong card.", group: "Heavy" },
  { id: "racing", label: "Racing", line: "A wheel and pedals.", group: "A wheel or a stick" },
  { id: "farming", label: "Farming", line: "A farm stick.", group: "A wheel or a stick" },
  { id: "flight", label: "Flight", line: "A stick and throttle.", group: "A wheel or a stick" },
  { id: "any", label: "Not a specific game", line: "They just want to play.", group: "Not sure" },
] as const;

const SOFT = [
  { id: "office", label: "Office", line: "Word, Excel, and Outlook.", group: "Everyday" },
  { id: "any", label: "Everyday apps", line: "Mail, a browser, and the usual programs.", group: "Everyday" },
  { id: "photo", label: "Photoshop", line: "Photos. Memory, and a real card if it fits.", group: "Pictures and video" },
  { id: "video", label: "Premiere", line: "Video. NVIDIA for the timeline.", group: "Pictures and video" },
  { id: "resolve", label: "DaVinci", line: "Color and video. A strong NVIDIA card.", group: "Pictures and video" },
  { id: "effects", label: "After Effects", line: "Motion. Lots of memory.", group: "Pictures and video" },
  { id: "blender", label: "Blender", line: "3D. The card does the work.", group: "Making things" },
  { id: "cad", label: "AutoCAD", line: "Drawings. A solid NVIDIA card.", group: "Making things" },
  { id: "code", label: "Code", line: "Visual Studio. Memory, not a gaming card.", group: "Making things" },
  { id: "stream", label: "OBS", line: "Streaming. NVIDIA for the encoder.", group: "On air" },
  { id: "music", label: "Music", line: "A quiet laptop. A card does not help.", group: "On air" },
] as const;

const BUDGETS = [700, 1100, 1600, 2500, 4000];
const LAP_BUDGETS = [700, 1000, 1500, 2000, 3000, 4500];

const LAP_JOBS: { id: LapJob; label: string; line: string }[] = [
  { id: "school", label: "High school", line: "Class, notes, and homework." },
  { id: "work", label: "Work", line: "Email, sheets, and calls." },
  { id: "games", label: "Games", line: "Playing is the main thing." },
  { id: "poker", label: "Poker and casino", line: "A browser and a few windows." },
  { id: "edit", label: "3D editing", line: "Blender and big files." },
  { id: "web", label: "Just the internet", line: "Video, mail, and nothing else." },
  { id: "any", label: "Not sure", line: "A normal laptop. We will pick." },
];

const LAP_SIZES: { id: LapSize; label: string; line: string }[] = [
  { id: "small", label: "Small", line: "Fits in a backpack." },
  { id: "normal", label: "Normal", line: "The usual size." },
  { id: "big", label: "Big", line: "A big screen." },
  { id: "any", label: "Not sure", line: "We will pick a normal one." },
];

const LAP_CARRY: { id: LapCarry; label: string; line: string }[] = [
  { id: "bag", label: "Light", line: "I walk around with it." },
  { id: "desk", label: "It stays put", line: "Weight does not matter." },
  { id: "any", label: "Not sure", line: "Light if we can." },
];

const LAP_AGE: { id: LapAge; label: string; line: string }[] = [
  { id: "new", label: "Brand new", line: "Still in the box." },
  { id: "deal", label: "A deal", line: "Open box or refurbished is fine." },
  { id: "older", label: "Older is ok", line: "Save money." },
  { id: "any", label: "Not sure", line: "Brand new." },
];

const LAP_YEARS: { id: LapYears; label: string; line: string }[] = [
  { id: "3", label: "About 3 years", line: "Then a new one." },
  { id: "4", label: "About 4 years", line: "A normal stretch." },
  { id: "life", label: "As long as it lasts", line: "Buy the memory now." },
  { id: "any", label: "Not sure", line: "We will plan on 4 years." },
];

const LAP_TOUCH: { id: LapTouch; label: string; line: string }[] = [
  { id: "yes", label: "Yes, touch screen", line: "I want to tap the screen." },
  { id: "no", label: "No touch", line: "Keyboard and trackpad." },
  { id: "any", label: "Not sure", line: "Either is fine." },
];

type Job = (typeof JOBS)[number]["id"];
type Game = (typeof GAMES)[number]["id"];
type Soft = (typeof SOFT)[number]["id"];
type Lap = { id: string; name: string; price: number; brand: string; kind: string; gpu: number; specs: string; open?: boolean; renewed?: boolean; itemCode?: string | null };
const LAPS = raw as Lap[];
type Gear = { id: string; name: string; price: number; brand: string; game: string; slot: string; also?: string[]; open?: boolean };

function resetTo(set: {
  job: (value: Job | null) => void;
  game: (value: Game | null) => void;
  soft: (value: Soft | null) => void;
  budget: (value: number | null) => void;
  desk: (value: boolean | null) => void;
  size: (value: "small" | "med" | "large" | "any" | null) => void;
  touch: (value: "yes" | "no" | "any" | null) => void;
}) {
  set.job(null);
  set.game(null);
  set.soft(null);
  set.budget(null);
  set.desk(null);
  set.size(null);
  set.touch(null);
}

function toBag(line: GuideLine, rule: string): BagLine {
  if (line.kind === "lap") return lapBag(line, rule);
  if (line.kind === "key" || line.kind === "mouse") return keyBag(line, rule);
  if (line.kind === "gear") return simBag(line, rule);
  return partBag(line, rule);
}

function BigChoices<T extends { id: string; label: string; line: string }>({ items, onPick, opt }: { items: readonly T[]; onPick: (id: T["id"]) => void; opt: string }) {
  return (
    <div className="mt-4 grid gap-3">
      {items.map((item) => (
        <button key={item.id} type="button" onClick={() => onPick(item.id)} className={"min-h-24 rounded-3xl px-5 py-4 text-left " + opt}>
          <span className="block text-3xl font-medium leading-tight">{item.label}</span>
          <span className="mt-1 block text-lg text-muted">{item.line}</span>
        </button>
      ))}
    </div>
  );
}

function ChoiceGrid<T extends { id: string; label: string; line: string; group: string }>({ items, onPick, opt }: { items: readonly T[]; onPick: (id: T["id"]) => void; opt: string }) {
  const groups: string[] = [];
  for (const item of items) if (!groups.includes(item.group)) groups.push(item.group);
  return (
    <div className="mt-4 space-y-5">
      {groups.map((group) => (
        <section key={group}>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{group}</h2>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {items.filter((item) => item.group === group).map((item) => (
              <button key={item.id} type="button" onClick={() => onPick(item.id)} className={"min-h-24 rounded-3xl px-5 py-4 text-left " + opt}>
                <span className="block text-2xl font-medium leading-tight">{item.label}</span>
                <span className="mt-1 block text-base text-muted">{item.line}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function Five({ onClose }: { onClose: () => void }) {
  const big = useShowCodes();
  const OPT = big ? "border-4 border-[#14532d] bg-elevated shadow-[0_5px_0_#0a2a1b] active:translate-y-[3px] active:shadow-[0_2px_0_#0a2a1b]" : "border border-line bg-elevated";
  const [box, setBox] = useState<"lap" | "pc" | null>(null);
  const [lapJob, setLapJob] = useState<LapJob | null>(null);
  const [lapSize, setLapSize] = useState<LapSize | null>(null);
  const [lapCarry, setLapCarry] = useState<LapCarry | null>(null);
  const [lapAge, setLapAge] = useState<LapAge | null>(null);
  const [lapYears, setLapYears] = useState<LapYears | null>(null);
  const [lapTouch, setLapTouch] = useState<LapTouch | null>(null);
  const [lapBudget, setLapBudget] = useState<number | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [soft, setSoft] = useState<Soft | null>(null);
  const [budget, setBudget] = useState<number | null>(null);
  const [desk, setDesk] = useState<boolean | null>(null);
  const [size, setSize] = useState<"small" | "med" | "large" | "any" | null>(null);
  const [touch, setTouch] = useState<"yes" | "no" | "any" | null>(null);
  const askGame = job === "games" && !game;
  const askSoft = job === "soft" && !soft;
  const askBudget = Boolean(job) && !askGame && !askSoft && budget == null;
  const askSize = Boolean(job) && !askGame && !askSoft && budget != null && size == null;
  const askTouch = size != null && touch == null;
  const askDesk = touch != null && desk == null;
  const done = job && budget != null && desk != null && size != null && touch != null && (job !== "games" || game) && (job !== "soft" || soft);
  const deskFlow = !big || box === "pc";

  const result = useMemo(() => {
    if (!done || !job || budget == null || desk == null || !size || !touch) return null;
    const picked = guide(job, job === "games" ? game : null, budget, desk, {
      towers: PARTS.filter((part) => part.cat === "prebuilt"),
      laptops: LAPS,
      monitors: PARTS.filter((part) => part.cat === "monitor"),
      keys: KEYS,
      gear: simRaw as Gear[],
    }, job === "soft" ? soft : null, { size, touch });
    const main = picked.lines.find((line) => line.kind === "pc" || line.kind === "lap");
    const lap = main?.kind === "lap" ? LAPS.find((item) => item.id === main.id) : undefined;
    const score = main?.kind === "pc" ? machineScore(main.name) : lap ? Math.round(laptopBits(lap).score) : 0;
    const part = main?.kind === "pc" ? PARTS.find((item) => item.id === main.id || item.name === main.name) : undefined;
    const scoreLines = part ? explainPart(part) : lap ? explainLaptop(lap) : [`Score ${score}.`];
    const rule = `${picked.why} Budget ${money(budget)}. Score ${score || "n/a"}.`;
    return { ...picked, score, scoreLines, bags: picked.lines.map((line) => toBag(line, rule)) };
  }, [done, job, game, soft, budget, desk, size, touch]);

  const lapReady = Boolean(big && box === "lap" && lapJob && lapSize && lapCarry && lapAge && lapYears && lapTouch && lapBudget != null);
  const laptop = useMemo(() => {
    if (!lapReady || !lapJob || !lapSize || !lapCarry || !lapAge || !lapYears || !lapTouch || lapBudget == null) return null;
    return pickLaptop({ job: lapJob, size: lapSize, carry: lapCarry, age: lapAge, years: lapYears, touch: lapTouch, budget: lapBudget }, LAPS as ShelfLap[]);
  }, [lapReady, lapJob, lapSize, lapCarry, lapAge, lapYears, lapTouch, lapBudget]);

  function lapBack() {
    if (lapBudget != null) setLapBudget(null);
    else if (lapTouch) setLapTouch(null);
    else if (lapYears) setLapYears(null);
    else if (lapAge) setLapAge(null);
    else if (lapCarry) setLapCarry(null);
    else if (lapSize) setLapSize(null);
    else if (lapJob) setLapJob(null);
    else setBox(null);
  }

  function lapStartOver() {
    setBox(null);
    setLapJob(null);
    setLapSize(null);
    setLapCarry(null);
    setLapAge(null);
    setLapYears(null);
    setLapTouch(null);
    setLapBudget(null);
  }

  const lapBagLine = laptop ? lapBag(laptop.item, `${laptop.why} ${laptop.upgrade.say}`) : null;
  const lapCode = lapBagLine ? bagLineCode(lapBagLine) : null;
  const codeList = lapCode ? [lapCode] : result ? result.bags.flatMap((line) => { const code = bagLineCode(line); return code ? [code] : []; }) : [];
  const codes = codeList.join(", ");
  const lapTitle = !lapJob ? "What is the laptop for?" : !lapSize ? "How big?" : !lapCarry ? "How heavy?" : !lapAge ? "New, or a deal?" : !lapYears ? "How long will you keep it?" : !lapTouch ? "Touch screen?" : lapBudget == null ? "How much money?" : "This is the laptop.";
  const step = big && !box ? "Laptop or a desktop?" : big && box === "lap" ? lapTitle : !job ? "What do you want to do?" : askGame ? "Which games?" : askSoft ? "Which software?" : askBudget ? "What can they spend?" : askSize ? "What size screen?" : askTouch ? "Touch screen?" : askDesk ? "The whole desk?" : result?.over ? "Nothing in that budget." : "This is the one.";

  return (
    <div className={"bg-bg px-4 py-4 pb-28 text-fg " + (big ? "flex flex-1 flex-col" : "min-h-full overflow-y-auto")}>
      {big ? null : (
      <button type="button" onClick={onClose} className="text-base text-muted">
        Close
      </button>
      )}
      {job && !big ? (
        <button type="button" onClick={() => resetTo({ job: setJob, game: setGame, soft: setSoft, budget: setBudget, desk: setDesk, size: setSize, touch: setTouch })} className="ml-4 text-base text-muted">
          Start over
        </button>
      ) : null}
      <h1 className="font-display mt-3 text-4xl font-medium leading-none">{step}</h1>
      <p className="mt-2 text-base text-muted">{big && box === "lap" ? "One question. Big buttons. Not sure is always ok." : "Big buttons. One tap each."}</p>
      {big && !box ? (
        <div className="mt-4 grid gap-3">
          <button type="button" onClick={() => setBox("lap")} className={"min-h-28 rounded-3xl px-5 py-4 text-left " + OPT} data-testid="five-laptop">
            <span className="block text-4xl font-medium">Laptop</span>
            <span className="mt-1 block text-lg text-muted">Easy questions. We pick one.</span>
          </button>
          <button type="button" onClick={() => setBox("pc")} className={"min-h-28 rounded-3xl px-5 py-4 text-left " + OPT} data-testid="five-desktop">
            <span className="block text-4xl font-medium">Desktop</span>
            <span className="mt-1 block text-lg text-muted">A tower that stays on the desk.</span>
          </button>
        </div>
      ) : null}
      {big && box === "lap" && !lapJob ? <BigChoices items={LAP_JOBS} onPick={setLapJob} opt={OPT} /> : null}
      {big && box === "lap" && lapJob && !lapSize ? <BigChoices items={LAP_SIZES} onPick={setLapSize} opt={OPT} /> : null}
      {big && box === "lap" && lapSize && !lapCarry ? <BigChoices items={LAP_CARRY} onPick={setLapCarry} opt={OPT} /> : null}
      {big && box === "lap" && lapCarry && !lapAge ? <BigChoices items={LAP_AGE} onPick={setLapAge} opt={OPT} /> : null}
      {big && box === "lap" && lapAge && !lapYears ? <BigChoices items={LAP_YEARS} onPick={setLapYears} opt={OPT} /> : null}
      {big && box === "lap" && lapYears && !lapTouch ? <BigChoices items={LAP_TOUCH} onPick={setLapTouch} opt={OPT} /> : null}
      {big && box === "lap" && lapTouch && lapBudget == null ? (
        <div className="mt-4 grid gap-3">
          {LAP_BUDGETS.map((amount) => (
            <button key={amount} type="button" onClick={() => setLapBudget(amount)} className={"min-h-20 rounded-3xl px-5 text-left text-3xl font-medium " + OPT}>
              {money(amount)}
            </button>
          ))}
          <button type="button" onClick={() => setLapBudget(1500)} className={"min-h-20 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">Not sure</span>
            <span className="mt-1 block text-base text-muted">We will use {money(1500)}.</span>
          </button>
        </div>
      ) : null}
      {laptop ? (
        <div className="mt-4 rounded-3xl border-4 border-[#14532d] bg-elevated p-4" data-testid="five-laptop-result">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">The one laptop</p>
          <p className="mt-2 text-2xl font-medium leading-snug">{laptop.item.name}</p>
          <p className="mt-3 text-4xl font-semibold">{money(laptop.item.price)}</p>
          <p className="mt-3 text-lg leading-snug">{laptop.why}</p>
          <p className="mt-2 text-lg">{laptop.size}</p>
          <p className="mt-1 text-lg">{laptop.weight}</p>
          <p className="mt-2 text-lg">{laptop.years}</p>
          {laptop.loosened ? <p className="mt-3 rounded-2xl bg-[#3b2110] px-4 py-3 text-base text-[#fdba74]">{laptop.loosened}</p> : null}
          {laptop.over ? <p className="mt-3 rounded-2xl bg-[#3b1214] px-4 py-3 text-base text-[#fdba74]">{laptop.over}</p> : null}
          <div className="mt-4 rounded-2xl bg-bg px-4 py-3">
            <p className="text-lg font-medium">What you can change later</p>
            <p className="mt-1 text-base text-muted">{laptop.upgrade.say}</p>
            <p className="mt-2 text-base">Memory: {laptop.upgrade.memory === "yes" ? "Yes" : laptop.upgrade.memory === "maybe" ? "Usually no" : "No"}</p>
            <p className="text-base">Drive: {laptop.upgrade.drive === "yes" ? "Yes" : "No"}</p>
            <p className="text-base">Screen and battery: No</p>
          </div>
          {lapCode ? <CodeLabel code={lapCode} className="mt-3 block w-max rounded-lg bg-[#dc2626] px-2 py-0.5 font-mono text-sm font-bold text-white" /> : null}
          <button type="button" onClick={lapStartOver} className={"mt-4 min-h-16 w-full rounded-3xl px-5 text-left text-2xl font-medium " + OPT}>
            Start over
          </button>
        </div>
      ) : null}
      {deskFlow && !job ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {JOBS.map((item) => (
            <button key={item.id} type="button" onClick={() => setJob(item.id)} className={"min-h-24 rounded-3xl px-5 py-4 text-left " + OPT}>
              <span className="block text-3xl font-medium">{item.label}</span>
              <span className="mt-1 block text-base text-muted">{item.line}</span>
            </button>
          ))}
        </div>
      ) : null}
      {deskFlow && askGame ? <ChoiceGrid items={GAMES} onPick={setGame} opt={OPT} /> : null}
      {deskFlow && askSoft ? <ChoiceGrid items={SOFT} onPick={setSoft} opt={OPT} /> : null}
      {deskFlow && askBudget ? (
        <div className="mt-4 grid gap-3">
          {BUDGETS.map((amount) => (
            <button key={amount} type="button" onClick={() => setBudget(amount)} className={"min-h-20 rounded-3xl px-5 text-left text-3xl font-medium " + OPT}>
              {money(amount)}
            </button>
          ))}
        </div>
      ) : null}
      {deskFlow && askSize ? (
        <div className="mt-4 grid gap-3">
          <button type="button" onClick={() => setSize("small")} className={"min-h-20 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">Small (13-14")</span>
            <span className="mt-1 block text-base text-muted">Portable. Easy to carry.</span>
          </button>
          <button type="button" onClick={() => setSize("med")} className={"min-h-20 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">Medium (15-16")</span>
            <span className="mt-1 block text-base text-muted">The sweet spot for most people.</span>
          </button>
          <button type="button" onClick={() => setSize("large")} className={"min-h-20 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">Large (17"+)</span>
            <span className="mt-1 block text-base text-muted">Big screen. More desk space.</span>
          </button>
          <button type="button" onClick={() => setSize("any")} className={"min-h-20 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">Any size</span>
            <span className="mt-1 block text-base text-muted">Doesn't matter.</span>
          </button>
        </div>
      ) : null}
      {deskFlow && askTouch ? (
        <div className="mt-4 grid gap-3">
          <button type="button" onClick={() => setTouch("yes")} className={"min-h-20 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">Yes, touch screen</span>
            <span className="mt-1 block text-base text-muted">Nice for drawing or tapping.</span>
          </button>
          <button type="button" onClick={() => setTouch("no")} className={"min-h-20 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">No touch</span>
            <span className="mt-1 block text-base text-muted">Keyboard and trackpad only.</span>
          </button>
          <button type="button" onClick={() => setTouch("any")} className={"min-h-20 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">Don't care</span>
            <span className="mt-1 block text-base text-muted">Either is fine.</span>
          </button>
        </div>
      ) : null}
      {deskFlow && askDesk ? (
        <div className="mt-4 grid gap-3">
          <button type="button" onClick={() => setDesk(false)} className={"min-h-24 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">Just the computer</span>
            <span className="mt-1 block text-base text-muted">Nothing else on the list.</span>
          </button>
          <button type="button" onClick={() => setDesk(true)} className={"min-h-24 rounded-3xl px-5 text-left " + OPT}>
            <span className="block text-3xl font-medium">The whole desk</span>
            <span className="mt-1 block text-base text-muted">Computer, screen, keyboard, and mouse.</span>
          </button>
        </div>
      ) : null}
      {deskFlow && done && result ? (
        <div className="mt-4 rounded-3xl border border-line bg-elevated p-4">
          <p className="text-2xl font-medium leading-snug">{result.why}</p>
          {result.over ? <p className="mt-3 rounded-2xl bg-[#3b1214] px-4 py-3 text-base text-[#fdba74]">{result.over}</p> : null}
          <p className="mt-3 text-3xl font-semibold">{money(result.lines.reduce((sum, line) => sum + line.price, 0))}</p>
          <ol className="mt-3 space-y-2 text-base">
            {result.lines.map((line, index) => (
              <li key={`${line.kind}-${line.id}`}>
                {index + 1}. {line.name} · {money(line.price)}
                <CodeLabel code={result.bags[index] ? bagLineCode(result.bags[index]) : null} className="mt-1 block w-max rounded-lg bg-[#dc2626] px-2 py-0.5 font-mono text-sm font-bold text-white" />
              </li>
            ))}
          </ol>
          <RuleLine how="Five-minute guide" who={JOBS.find((item) => item.id === job)?.label ?? ""} budget={money(budget!)} score={result.score ? String(result.score) : "n/a"} />
          {result.score ? <RankBadge score={result.score} lines={result.scoreLines} /> : null}
          {big ? null : result.bags.length === 1 && result.bags[0] ? <AddButton line={result.bags[0]} /> : <AddPack lines={result.bags} />}
        </div>
      ) : null}
      {big ? (
        <div
          className="sticky bottom-0 z-10 -mx-4 -mb-28 mt-auto space-y-2 border-t-4 border-[#ef4444] bg-[#0f3d2a] px-3 pb-[max(0.75rem,var(--sa-b))] pt-3"
          data-testid="five-dock"
        >
          {codeList.length ? (
            <div className="grid grid-cols-2 gap-2">
              <QrButton text={codes} showCodes label="📱 Show QR Code" className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#dc2626] px-3 text-lg font-extrabold text-white shadow-[0_4px_0_rgba(0,0,0,0.35)]" />
              <CopyList names={[]} codes={codeList} label="📋 Copy Item Codes" className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#dc2626] px-3 text-lg font-extrabold text-white shadow-[0_4px_0_rgba(0,0,0,0.35)]" />
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { if (box === "lap") lapBack(); else if (box === "pc") { resetTo({ job: setJob, game: setGame, soft: setSoft, budget: setBudget, desk: setDesk, size: setSize, touch: setTouch }); setBox(null); } else onClose(); }} className="flex min-h-[56px] items-center justify-center rounded-2xl border-2 border-[#22c55e] bg-[#15803d] px-3 text-lg font-extrabold text-white shadow-[0_4px_0_rgba(0,0,0,0.35)]" data-testid="five-back">
              {box === "pc" && job ? "↺ Start over" : "← Back"}
            </button>
            <button type="button" onClick={onClose} className="flex min-h-[56px] items-center justify-center rounded-2xl border-2 border-[#22c55e] bg-[#15803d] px-3 text-lg font-extrabold text-white shadow-[0_4px_0_rgba(0,0,0,0.35)]" data-testid="five-close">
              ✕ Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
