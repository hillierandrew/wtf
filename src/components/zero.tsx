import { DOOR_CODES } from "@/lib/door-codes";
import { Prices } from "@/components/prices";
import { copyToClipboard, itemCodesText } from "@/lib/codes";
import { QrButton } from "@/components/qr-button";
import { useMemo, useState } from "react";
import laptopsRaw from "@/data/laptops.json";
import { PARTS, isJunk, money, type Part } from "@/lib/catalog";

type Job = "web" | "school" | "light" | "big";
type Shape = "lap" | "desk";
type Lap = {
  id: string;
  name: string;
  price: number;
  brand: string;
  kind: string;
  open: boolean;
  gpu: number;
  specs: string;
};

type Pick = {
  id: string;
  name: string;
  price: number;
  shape: Shape;
  aio: boolean;
};

const LAPS = laptopsRaw as Lap[];

const JOBS: { id: Job; title: string; line: string }[] = [
  { id: "web", title: "Videos and email", line: "YouTube, Netflix, mail, and Zoom." },
  { id: "school", title: "School", line: "Homework, Google, and video class." },
  { id: "light", title: "Minecraft and Fortnite", line: "Games with friends. Not the huge new ones." },
  { id: "big", title: "New games", line: "The games that just came out." },
];

function fresh(name: string) {
  return !/open\s?box|barebone|renewed|refurbished/i.test(name);
}

function memoryOf(text: string) {
  const match = text.match(/(\d+)\s?GB/i);
  return match ? Number(match[1]) : 0;
}

function kitty(name: string) {
  return /hello kitty/i.test(name);
}

function plainName(name: string) {
  return name.replace(/\s+/g, " ").trim();
}

function startAt<T extends { name: string }>(list: T[], prefer: (item: T) => boolean) {
  const nice = list.findIndex((item) => prefer(item) && !kitty(item.name));
  if (nice >= 0) return nice;
  const any = list.findIndex(prefer);
  if (any >= 0) return any;
  const plain = list.findIndex((item) => !kitty(item.name));
  return plain >= 0 ? plain : 0;
}

function lapsFor(job: Job): Pick[] {
  const rows = LAPS.filter((item) => {
    if (item.open || item.kind === "tablet" || item.kind === "chrome" || !fresh(item.name)) return false;
    const memory = memoryOf(item.specs);
    if (job === "web") return item.kind !== "game" && memory >= 8 && item.price <= 900;
    if (job === "school") return item.kind !== "game" && memory >= 16 && item.price <= 1200;
    if (job === "light") return item.gpu >= 28 && item.gpu < 60 && memory >= 16;
    return item.gpu >= 60 && memory >= 16;
  }).sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  return rows.map((item) => ({
    id: item.id,
    name: plainName(item.name),
    price: item.price,
    shape: "lap",
    aio: true,
  }));
}

function carded(name: string) {
  return /RTX|GEFORCE|RADEON|RX\s?\d/i.test(name);
}

function desksFor(job: Job): Pick[] {
  const rows = PARTS.filter((part) => {
    if (part.cat !== "prebuilt" || isJunk(part, false) || !fresh(part.name)) return false;
    if (!/\d+\s?GB/i.test(part.name) || !/SSD/i.test(part.name)) return false;
    if (part.form === "mini" || /mini|nuc|tiny|brix/i.test(part.name)) return false;
    const memory = memoryOf(part.name);
    const gpu = carded(part.name);
    if (job === "web") return !gpu && memory >= 8 && part.price <= 1600;
    if (job === "school") return !gpu && memory >= 16 && part.price <= 1800;
    if (job === "light") return /3050|4050|4060|5050|5060/i.test(part.name) && !/5070|5080|5090|5070 Ti/i.test(part.name);
    return /5060\s?Ti|5070|5080|5090|9070/i.test(part.name);
  }).sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  return rows.map((part: Part) => ({
    id: part.id,
    name: plainName(part.name),
    price: part.price,
    shape: "desk",
    aio: /aio|all[- ]in[- ]one|ideacentre/i.test(part.name),
  }));
}

function headline(job: Job, pick: Pick) {
  if (pick.shape === "lap" && job === "web") return "A laptop for the internet";
  if (pick.shape === "lap" && job === "school") return "A laptop for school";
  if (pick.shape === "lap" && job === "light") return "A laptop for Minecraft and Fortnite";
  if (pick.shape === "lap") return "A laptop for new games";
  if (pick.aio && (job === "web" || job === "school")) return "A computer with the screen built in";
  if (job === "light") return "A desk computer for Minecraft and Fortnite";
  if (job === "big") return "A desk computer for new games";
  return "A computer that stays on the desk";
}

function says(job: Job, pick: Pick) {
  const done = "It is already a computer. You do not open it and put parts inside.";
  if (pick.shape === "lap") {
    const use =
      job === "web"
        ? "Open the lid. Watch videos, read email, and join Zoom."
        : job === "school"
          ? "Open the lid. It does homework, Google, and video class."
          : job === "light"
            ? "Open the lid. It plays Minecraft, Roblox, and Fortnite."
            : "Open the lid. It plays the new games.";
    return [use, "The screen, the keyboard, and the charger come with it.", done];
  }
  if (pick.aio) {
    return [
      job === "school" ? "The screen is stuck to the computer. Homework and video class fit." : "The screen is stuck to the computer. Videos, email, and Zoom fit.",
      "You still buy a keyboard and a mouse. They are not in the box.",
      done,
    ];
  }
  const use =
    job === "light"
      ? "This plays Minecraft, Roblox, and Fortnite."
      : job === "big"
        ? "This plays the new games."
        : job === "school"
          ? "This does homework, Google, and video class."
          : "This does videos, email, and Zoom.";
  return [use, "You also buy a screen, a keyboard, and a mouse. They are not in the box.", done];
}

function bring(pick: Pick) {
  if (pick.shape === "lap") return ["The laptop", "The charger in the box"];
  if (pick.aio) return ["The computer, screen attached", "A keyboard", "A mouse"];
  return ["The computer box", "A screen", "A keyboard", "A mouse"];
}

export function Zero({ onLock }: { onLock: () => void }) {
  const [searching, setSearching] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
  const [shape, setShape] = useState<Shape | null>(null);
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const list = useMemo(() => (job && shape ? (shape === "lap" ? lapsFor(job) : desksFor(job)) : []), [job, shape]);
  const safe = list.length ? Math.min(index, list.length - 1) : 0;
  const pick = list[safe];

  function chooseJob(next: Job) {
    setJob(next);
    setShape(null);
    setIndex(0);
    setCopied(false);
  }

  function chooseShape(next: Shape) {
    if (!job) return;
    const rows = next === "lap" ? lapsFor(job) : desksFor(job);
    const start =
      next === "desk" && (job === "web" || job === "school")
        ? startAt(rows, (item) => item.aio)
        : startAt(rows, () => true);
    setShape(next);
    setIndex(start);
    setCopied(false);
  }

  async function copyName() {
    if (!pick || !job) return;
    const text = [headline(job, pick), pick.name, money(pick.price), "Already built. Do not buy parts."].join("\n");
    try {
      if (!(await copyToClipboard(itemCodesText([pick])))) throw new Error("copy failed");
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (searching) {
    return (
      <div className="h-dvh bg-bg text-fg">
        <Prices onClose={() => setSearching(false)} title="Search" blurb="Search any product by name, item code or product ID." placeholder="Name, item code or product ID" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col pl-[max(1rem,var(--in-l))] pr-[max(1rem,var(--in-r))] pb-[max(1.5rem,var(--in-b))] pt-[max(1rem,var(--in-t))]">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium tracking-[0.22em] text-faint">{DOOR_CODES.ZERO}</p>
            <h1 className="font-display text-4xl leading-none">Your first computer</h1>
          </div>
          <span className="flex shrink-0 gap-2">
            <button type="button" onClick={() => setSearching(true)} className="press h-12 rounded-full border border-line bg-elevated px-4 text-base">
              Search
            </button>
            <button type="button" onClick={onLock} className="press h-12 rounded-full border border-line bg-elevated px-4 text-base">
              Lock
            </button>
          </span>
        </header>
        <p className="mt-3 text-lg leading-snug text-muted">You do not build anything. You buy one computer that is already finished.</p>

        {!job ? (
          <div className="mt-6 grid gap-3">
            <p className="text-base text-faint">Step 1 of 2. What will you do with it?</p>
            {JOBS.map((item) => (
              <button key={item.id} type="button" onClick={() => chooseJob(item.id)} className="press min-h-24 rounded-3xl border border-line bg-elevated px-5 py-4 text-left">
                <span className="block font-display text-2xl leading-tight">{item.title}</span>
                <span className="mt-1 block text-base leading-snug text-muted">{item.line}</span>
              </button>
            ))}
          </div>
        ) : null}

        {job && !shape ? (
          <div className="mt-6 grid gap-3">
            <button type="button" onClick={() => setJob(null)} className="press h-12 w-fit rounded-full border border-line bg-elevated px-4 text-base">
              Back
            </button>
            <p className="text-base text-faint">Step 2 of 2. Which one?</p>
            <button type="button" onClick={() => chooseShape("lap")} className="press min-h-28 rounded-3xl border border-line bg-elevated px-5 py-4 text-left">
              <span className="block font-display text-3xl leading-tight">A laptop</span>
              <span className="mt-1 block text-base leading-snug text-muted">You open the lid. The screen is attached. You can carry it.</span>
            </button>
            <button type="button" onClick={() => chooseShape("desk")} className="press min-h-28 rounded-3xl border border-line bg-elevated px-5 py-4 text-left">
              <span className="block font-display text-3xl leading-tight">It stays on a desk</span>
              <span className="mt-1 block text-base leading-snug text-muted">Already built. You plug it in. You do not put parts in it.</span>
            </button>
          </div>
        ) : null}

        {job && shape && pick ? (
          <div className="mt-6 grid gap-3">
            <button
              type="button"
              onClick={() => {
                setShape(null);
                setCopied(false);
              }}
              className="press h-12 w-fit rounded-full border border-line bg-elevated px-4 text-base"
            >
              Back
            </button>
            <section className="rounded-3xl border border-line bg-elevated p-5">
              <p className="text-sm font-medium tracking-[0.16em] text-faint">THIS IS THE ONE</p>
              <h2 className="mt-2 font-display text-4xl leading-none">{headline(job, pick)}</h2>
              <p className="mt-4 font-display text-5xl leading-none">{money(pick.price)}</p>
              <ul className="mt-4 grid gap-2">
                {says(job, pick).map((line) => (
                  <li key={line} className="text-lg leading-snug">
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-base leading-snug text-muted">Ask the store for this exact name.</p>
              <p className="mt-1 text-base leading-snug">{pick.name}</p>
              <button type="button" onClick={() => void copyName()} className="press mt-4 h-14 w-full rounded-2xl bg-accent text-lg font-medium text-accent-fg">
                {copied ? "Copied" : "Copy the name"}
              </button>
              <QrButton text={itemCodesText([pick])} className="press mt-2 h-12 w-full rounded-2xl border border-line bg-elevated text-base font-medium" />
            </section>
            <section className="rounded-3xl border border-line bg-elevated p-5">
              <h3 className="font-display text-2xl">What you buy</h3>
              <ul className="mt-3 grid gap-2">
                {bring(pick).map((line) => (
                  <li key={line} className="text-lg leading-snug">
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-base leading-snug text-muted">Do not buy a processor. Do not buy a graphics card. Those are already inside.</p>
            </section>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={safe === 0}
                onClick={() => {
                  setIndex(safe - 1);
                  setCopied(false);
                }}
                className="press h-14 rounded-2xl border border-line bg-elevated text-base disabled:opacity-40"
              >
                Cheaper
              </button>
              <button
                type="button"
                disabled={safe >= list.length - 1}
                onClick={() => {
                  setIndex(safe + 1);
                  setCopied(false);
                }}
                className="press h-14 rounded-2xl border border-line bg-elevated text-base disabled:opacity-40"
              >
                Stronger
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setJob(null);
                setShape(null);
                setIndex(0);
                setCopied(false);
              }}
              className="press h-12 text-base text-muted"
            >
              Start over
            </button>
          </div>
        ) : null}

        {job && shape && !pick ? (
          <div className="mt-6 grid gap-3">
            <button type="button" onClick={() => setShape(null)} className="press h-12 w-fit rounded-full border border-line bg-elevated px-4 text-base">
              Back
            </button>
            <p className="rounded-3xl border border-line bg-elevated p-5 text-lg leading-snug">Nothing on the shelf fits that. Go back and pick the other one.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
