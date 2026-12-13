import { DOOR_CODES } from "@/lib/door-codes";
import { Prices } from "@/components/prices";
import { QrButton } from "@/components/qr-button";
import { copyToClipboard, itemCodesText, type CodeRef } from "@/lib/codes";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  PARTS,
  gbOf,
  isJunk,
  money,
  needWatts,
  psuForGpu,
  shortName,
  spendOf,
  suggest,
  wattOf,
  type Build,
  type Part,
} from "@/lib/catalog";

type Job = "game" | "zoom" | "office" | "school" | "cad" | "video";
type GameRes = "1080" | "1440" | "4k";
type CadKind = "2d" | "3d";
type VideoKind = "youtube" | "4k";
type Side = "parts" | "pre";

const WINDOWS = 160;

const JOBS: { id: Job; title: string; line: string }[] = [
  { id: "game", title: "Games", line: "A graphics card, sized to the screen." },
  { id: "zoom", title: "Zoom", line: "Calls, a camera, and a browser." },
  { id: "office", title: "Office", line: "Word, Excel, email, and the web." },
  { id: "school", title: "School", line: "Class, essays, and video lessons." },
  { id: "cad", title: "AutoCAD", line: "Drawings, or a 3D model." },
  { id: "video", title: "Video editing", line: "YouTube, or a 4K timeline." },
];

const ORDER = ["cpu", "gpu", "memory", "storage", "motherboard", "cooler", "psu", "case"] as const;

const PIECE: Record<(typeof ORDER)[number], { title: string; what: string }> = {
  cpu: { title: "Processor", what: "The brain. It does the work." },
  gpu: { title: "Graphics card", what: "The piece that draws the picture." },
  memory: { title: "Memory", what: "How much the computer can hold open at once." },
  storage: { title: "Drive", what: "Where Windows, the programs, and the files live." },
  motherboard: { title: "Motherboard", what: "The board this processor plugs into. Another board would not fit the chip." },
  cooler: { title: "Cooler", what: "The fan that keeps the processor from getting too hot." },
  psu: { title: "Power supply", what: "Feeds power to every part." },
  case: { title: "Case", what: "The box the parts go into. This board fits it." },
};

function fresh(name: string) {
  return !/open\s?box|barebone|renewed|refurbished/i.test(name);
}

function hasWindows(name: string) {
  return /WIN|W11/i.test(name);
}

function cardName(name: string) {
  const n = name.toUpperCase();
  const rows: [RegExp, string][] = [
    [/5090/, "RTX 5090"],
    [/5080/, "RTX 5080"],
    [/5070\s?TI/, "RTX 5070 Ti"],
    [/9070\s?XT/, "RX 9070 XT"],
    [/\b5070\b/, "RTX 5070"],
    [/\b9070\b/, "RX 9070"],
    [/5060\s?TI/, "RTX 5060 Ti"],
    [/4060\s?TI/, "RTX 4060 Ti"],
    [/\b5060\b/, "RTX 5060"],
    [/\b4060\b/, "RTX 4060"],
    [/7600/, "RX 7600"],
    [/3050/, "RTX 3050"],
    [/3060/, "RTX 3060"],
  ];
  for (const [re, label] of rows) if (re.test(n)) return label;
  return "";
}

function cardRank(name: string) {
  const label = cardName(name).replace(/^RTX |^RX /, "");
  const order = ["3050", "3060", "4060", "7600", "5060", "5060 Ti", "9070", "5070", "9070 XT", "5070 Ti", "5080", "5090"];
  return order.indexOf(label);
}

/** 0 office, 1 a 1080p card, 2 a 1440p card, 3 a 4K card. */
function familyOf(name: string) {
  const n = name.toUpperCase();
  if (!/RTX|GEFORCE|RADEON|RX\s?\d{3,4}|\bARC\b/.test(n)) return 0;
  if (/5090|5080|5070\s?TI|9070\s?XT|4090|4080/.test(n)) return 3;
  if (/5060\s?TI|\b5070\b|\b9070\b|4070|7900/.test(n)) return 2;
  if (/5060|4060|4050|3060|3050|7600|9060|6600|2060|1660/.test(n)) return 1;
  return 1;
}

function targetFamily(job: Job, res: GameRes, cad: CadKind, video: VideoKind) {
  if (job === "game") return res === "4k" ? 3 : res === "1440" ? 2 : 1;
  if (job === "cad") return cad === "3d" ? 2 : 0;
  if (job === "video") return video === "4k" ? 2 : 1;
  return 0;
}

function budgetFor(job: Job, res: GameRes, cad: CadKind, video: VideoKind) {
  if (job === "game") return res === "4k" ? 4200 : res === "1440" ? 2600 : 1600;
  if (job === "cad") return cad === "3d" ? 2600 : 900;
  if (job === "video") return video === "4k" ? 2800 : 1700;
  return 850;
}

function ready(job: Job, res: GameRes | null, cad: CadKind | null, video: VideoKind | null) {
  if (job === "game") return res !== null;
  if (job === "cad") return cad !== null;
  if (job === "video") return video !== null;
  return true;
}

function pickPrebuilt(family: number) {
  const rows = PARTS.filter((part) => {
    if (part.cat !== "prebuilt" || isJunk(part, false) || !fresh(part.name)) return false;
    if (!/SSD/i.test(part.name) || !/\d+\s?GB/i.test(part.name) || !hasWindows(part.name)) return false;
    if (part.form === "mini" || /mini|nuc|tiny|brix/i.test(part.name)) return false;
    return true;
  });
  const exact = rows.filter((part) => familyOf(part.name) >= family && (family > 0 || familyOf(part.name) === 0));
  const near = family > 0 ? rows.filter((part) => familyOf(part.name) === family - 1) : [];
  const pool = (exact.length ? exact : near).slice().sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  if (!pool.length) return undefined;
  const cheapest = pool[0];
  if (/hello kitty/i.test(cheapest.name)) {
    const plain = pool.find((part) => !/hello kitty/i.test(part.name) && part.price <= cheapest.price + 250);
    if (plain) return { part: plain, weaker: familyOf(plain.name) < family };
  }
  return { part: cheapest, weaker: familyOf(cheapest.name) < family };
}

function whyCpu(job: Job, cad: CadKind, video: VideoKind) {
  if (job === "zoom") return "The call, the camera, and the browser run on the processor. A faster gaming chip would not make Zoom clearer.";
  if (job === "office") return "Excel, Word, and a pile of browser tabs use the processor. A gaming chip does not make a spreadsheet faster.";
  if (job === "school") return "Class sites and essays are light work. This chip does that without the price of a gaming processor.";
  if (job === "cad" && cad === "2d") return "AutoCAD in 2D is lines and text. The processor does that work. A more expensive chip does not redraw a floor plan in a way you can see.";
  if (job === "cad") return "3D still needs a strong processor to open the file and run the program. The graphics card spins the model. This chip does the rest.";
  if (job === "video" && video === "4k") return "The timeline and the export share the work with the graphics card. 4K wants a chip that does not fall behind the card.";
  if (job === "video") return "Cutting a normal video is the processor plus the card. This chip is enough for a YouTube edit. A studio chip is extra.";
  return "Games use the processor to run the world, and the graphics card to draw it. This chip keeps up with the card on the list. A pricier chip would sit and wait.";
}

function whyGpu(job: Job, res: GameRes, cad: CadKind, video: VideoKind, part: Part) {
  const card = cardName(part.name) || "This card";
  if (job === "game" && res === "1080") {
    return `${card} is the right size for a normal 1080p screen. New games stay smooth at that sharpness. A weaker card makes them choppy. A 1440p or 4K card costs more, and you would not see the extra on this screen.`;
  }
  if (job === "game" && res === "1440") {
    return `A 1440p screen has almost twice the pixels of a normal 1080p screen, so the card draws almost twice as much. ${card} is the one on the shelf that stays smooth there. A 1080p card would stutter. A 4K card is extra money you would not use.`;
  }
  if (job === "game" && res === "4k") {
    return `A 4K screen has four times the pixels of a normal screen. ${card} is the strongest card here that is still a normal price. A smaller card cannot keep up. A 5090 exists, and it costs so much more that the picture is not worth the jump.`;
  }
  if (job === "cad" && cad === "3d") {
    return `In 3D the graphics card draws the model while you spin it. AutoCAD 3D, Revit, and SolidWorks need a real card with enough memory to hold the building or the machine. ${card} has that room. A tiny card runs out of memory on a large model. A 4K gaming card is extra unless the models are huge.`;
  }
  if (job === "video" && video === "4k") {
    return `The card does the color and the export. 4K frames are heavy. ${card} keeps the preview moving. The processor still cuts the story. The card stops the wait.`;
  }
  if (job === "video") {
    return `${card} helps the editor show the video and export it. It is enough for a normal YouTube video. A 4K card is wasted money if the footage is not 4K.`;
  }
  return `${card} draws the picture for this work.`;
}

function whyNone(job: Job, cad: CadKind) {
  if (job === "cad" && cad === "2d") {
    return "AutoCAD in 2D is lines and text. The processor does that. This chip draws the screen itself, so a separate graphics card is money you do not need. A gaming card does not make a floor plan faster.";
  }
  if (job === "zoom") return "Zoom uses the processor for the call. A graphics card does not make a face clearer. This chip already draws the screen.";
  if (job === "office") return "Word, Excel, and email do not use a graphics card. Paying for one does not make a spreadsheet faster. This chip draws the screen.";
  if (job === "school") return "Class, essays, and a browser do not need a gaming card. This chip draws the screen. The money stays in the computer, not in a card you will not use.";
  return "This processor draws the screen, so there is no separate graphics card.";
}

function whyMemory(job: Job, cad: CadKind, video: VideoKind, part: Part) {
  const gb = gbOf(part);
  if (gb >= 32 && job === "cad") return `${gb} GB stays open while a 3D model, the program, and a browser are all running. 16 GB starts to stall on a large file.`;
  if (gb >= 32 && job === "video") return `${gb} GB holds a 4K timeline. 16 GB makes the editor stop and think on a long cut.`;
  if (gb >= 32 && job === "game") return `${gb} GB leaves room for the game and anything else you leave open. 16 GB is the minimum. This is the comfortable amount.`;
  if (job === "zoom" || job === "office" || job === "school") return `${gb || 16} GB holds the call or the document and a browser. More memory would not make Zoom or Word feel different.`;
  return `${gb || 16} GB is the amount this work actually uses. More would sit empty.`;
}

function whyDrive(part: Part) {
  const gb = gbOf(part);
  const size = gb >= 1000 ? `${Math.round(gb / 1000)} TB` : `${gb} GB`;
  return `${size} is enough for Windows, the programs, and a normal pile of files. This is a fast solid-state drive, so the computer starts quickly. A hard drive would be cheaper and feel slow every time it opens.`;
}

function whyPower(build: Build, part: Part) {
  const watts = wattOf(part);
  if (!build.gpu) return `${watts || "This"} watts is enough because there is no graphics card. The processor, the drive, and the screen are a small load.`;
  const need = psuForGpu(build.gpu);
  return `The graphics card wants about ${need.comfortable}W so the computer does not shut off in the middle of the work. This supply is ${watts || need.comfortable}W, which covers the card and leaves room.`;
}

function whyFor(key: (typeof ORDER)[number], build: Build, part: Part, job: Job, res: GameRes, cad: CadKind, video: VideoKind) {
  if (key === "cpu") return whyCpu(job, cad, video);
  if (key === "gpu") return whyGpu(job, res, cad, video, part);
  if (key === "memory") return whyMemory(job, cad, video, part);
  if (key === "storage") return whyDrive(part);
  if (key === "psu") return whyPower(build, part);
  if (key === "cooler") return "The processor needs moving air. This is the cooler on the shelf that fits it.";
  if (key === "motherboard") return "It matches the processor's socket and the memory type. That is the whole reason it is on the list.";
  return "It holds the board and the power supply, with room to close the side panel.";
}

function inside(name: string) {
  const lines = [];
  const card = cardName(name);
  lines.push(card ? `Graphics card: ${card}. It is already installed.` : "No separate graphics card. The processor draws the screen.");
  const ram = name.match(/(\d+)\s?GB\s?RAM/i);
  if (ram) lines.push(`${ram[1]} GB of memory, already in the computer.`);
  const ssd = name.match(/(\d+(?:\.\d+)?)\s?(TB|GB)\s?SSD/i);
  if (ssd) lines.push(`A ${ssd[1]} ${ssd[2].toUpperCase()} drive, already in the computer.`);
  if (/WIN|W11/i.test(name)) lines.push("Windows is already on it.");
  return lines;
}

function planOf(job: Job, res: GameRes, cad: CadKind, video: VideoKind) {
  const family = targetFamily(job, res, cad, video);
  const build = suggest(budgetFor(job, res, cad, video));
  const partsTotal = spendOf(build);
  const landed = partsTotal + WINDOWS;
  const pre = pickPrebuilt(family);
  const partsCard = build.gpu ? cardName(build.gpu.name) : "";
  const preCard = pre ? cardName(pre.part.name) : "";
  const partsStronger = Boolean(pre && partsCard && preCard && cardRank(build.gpu?.name ?? "") > cardRank(pre.part.name));
  let winner: Side = "parts";
  let verdict = "";
  if (pre && !pre.weaker && pre.part.price <= landed + 80) {
    winner = "pre";
    const gap = pre.part.price - partsTotal;
    const stronger = partsStronger ? ` The parts use an ${partsCard}, which is the stronger card. The finished computer uses an ${preCard}, and that is still the right class for this work.` : "";
    verdict =
      gap <= 0
        ? `The finished computer is ${money(pre.part.price)}. The parts add up to ${money(partsTotal)} before Windows. The finished one costs less, includes Windows, and you do not build it.${stronger}`
        : `The parts are ${money(partsTotal)} before Windows. Windows is about ${money(WINDOWS)} more, so the parts land near ${money(landed)}. The finished computer is ${money(pre.part.price)} with Windows already on it. You also skip the build. That is the better buy.${stronger}`;
  } else if (pre) {
    winner = "parts";
    const extra = pre.part.price - landed;
    verdict = pre.weaker
      ? `The parts are the better match. They add up to ${money(partsTotal)}, plus about ${money(WINDOWS)} for Windows. The finished computer is ${money(pre.part.price)} and its graphics card is a step smaller. Buy the parts if you want the right card. Buy the finished one if you do not want to build.`
      : `The parts are the better price. They are ${money(partsTotal)}, plus about ${money(WINDOWS)} for Windows. The finished computer is ${money(pre.part.price)}, which is ${money(Math.max(0, extra))} more. That extra is the building, the testing, and one warranty.`;
  } else {
    verdict = `The shelf does not have a finished computer for this. The parts are ${money(partsTotal)}, plus about ${money(WINDOWS)} for Windows.`;
  }
  return { build, partsTotal, landed, pre, winner, verdict, family };
}

export function Fit({ onLock }: { onLock: () => void }) {
  const [searching, setSearching] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
  const [res, setRes] = useState<GameRes | null>(null);
  const [cad, setCad] = useState<CadKind | null>(null);
  const [video, setVideo] = useState<VideoKind | null>(null);
  const [copied, setCopied] = useState<Side | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const open = job !== null && ready(job, res, cad, video);
  const plan = useMemo(
    () => (job && open ? planOf(job, res ?? "1080", cad ?? "2d", video ?? "youtube") : null),
    [job, open, res, cad, video],
  );

  useEffect(() => {
    if (!job) return;
    panel.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [job]);

  function choose(next: Job) {
    setJob(next);
    setRes(null);
    setCad(null);
    setVideo(null);
    setCopied(null);
  }

  async function copySide(side: Side) {
    if (!plan || !job) return;
    // Copies only the item codes, separated by commas.
    const names: CodeRef[] = [];
    if (side === "pre" && plan.pre) {
      names.push(plan.pre.part);
    } else {
      for (const key of ORDER) {
        const part = plan.build[key];
        if (part) names.push(part);
      }
    }
    try {
      if (!(await copyToClipboard(itemCodesText(names)))) throw new Error("copy failed");
      setCopied(side);
    } catch {
      setCopied(null);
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
      <div className="mx-auto w-full max-w-lg pl-[max(1rem,var(--in-l))] pr-[max(1rem,var(--in-r))] pb-[max(2rem,var(--in-b))] pt-[max(1rem,var(--in-t))]">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium tracking-[0.22em] text-faint">{DOOR_CODES.FIT}</p>
            <h1 className="font-display text-4xl leading-none">What is it for?</h1>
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
        <p className="mt-3 text-lg leading-snug text-muted">Tap one. It opens into the parts, and into a finished computer when that is the better buy.</p>

        <div className="mt-5 grid gap-3">
          {JOBS.map((item) => {
            const on = job === item.id;
            return (
              <section key={item.id} ref={on ? panel : undefined} className={`rounded-3xl border bg-elevated ${on ? "border-accent" : "border-line"}`}>
                <button type="button" aria-expanded={on} onClick={() => choose(item.id)} className="press flex min-h-20 w-full items-center justify-between gap-3 px-5 py-4 text-left">
                  <span>
                    <span className="block font-display text-2xl leading-tight">{item.title}</span>
                    <span className="mt-1 block text-base leading-snug text-muted">{item.line}</span>
                  </span>
                  <span className="text-sm text-faint">{on ? "Close" : "Open"}</span>
                </button>
                {on ? (
                  <div className="border-t border-line px-5 py-4">
                    {item.id === "game" ? (
                      <Question
                        label="How sharp is the screen?"
                        value={res}
                        options={[
                          ["1080", "1080p", "A normal screen."],
                          ["1440", "1440p", "Sharper. More pixels."],
                          ["4k", "4K", "Four times a normal screen."],
                        ]}
                        onPick={(id) => {
                          setRes(id as GameRes);
                          setCopied(null);
                        }}
                      />
                    ) : null}
                    {item.id === "cad" ? (
                      <Question
                        label="What kind of AutoCAD?"
                        value={cad}
                        options={[
                          ["2d", "Drawings", "Lines and floor plans."],
                          ["3d", "3D models", "You spin a building or a part."],
                        ]}
                        onPick={(id) => {
                          setCad(id as CadKind);
                          setCopied(null);
                        }}
                      />
                    ) : null}
                    {item.id === "video" ? (
                      <Question
                        label="What are you editing?"
                        value={video}
                        options={[
                          ["youtube", "YouTube", "Normal video."],
                          ["4k", "4K", "A heavy timeline."],
                        ]}
                        onPick={(id) => {
                          setVideo(id as VideoKind);
                          setCopied(null);
                        }}
                      />
                    ) : null}
                    {plan ? (
                      <Result plan={plan} job={item.id} res={res ?? "1080"} cad={cad ?? "2d"} video={video ?? "youtube"} copied={copied} onCopy={copySide} />
                    ) : null}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Question({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: string | null;
  options: [string, string, string][];
  onPick: (id: string) => void;
}) {
  return (
    <div className="mb-4">
      <p className="text-base text-faint">{label}</p>
      <div className={`mt-2 grid gap-2 ${options.length === 3 ? "grid-cols-1" : "grid-cols-2"}`}>
        {options.map(([id, title, line]) => (
          <button
            key={id}
            type="button"
            onClick={() => onPick(id)}
            className={`press min-h-16 rounded-2xl px-3 py-3 text-left ${value === id ? "bg-accent text-accent-fg" : "border border-line bg-bg"}`}
          >
            <span className="block text-lg font-medium leading-tight">{title}</span>
            <span className={`mt-0.5 block text-sm leading-snug ${value === id ? "text-accent-fg" : "text-muted"}`}>{line}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Result({
  plan,
  job,
  res,
  cad,
  video,
  copied,
  onCopy,
}: {
  plan: ReturnType<typeof planOf>;
  job: Job;
  res: GameRes;
  cad: CadKind;
  video: VideoKind;
  copied: Side | null;
  onCopy: (side: Side) => void;
}) {
  const partsFirst = plan.winner === "parts";
  const parts = (
    <PartsBlock build={plan.build} total={plan.partsTotal} landed={plan.landed} job={job} res={res} cad={cad} video={video} copied={copied === "parts"} onCopy={() => onCopy("parts")} better={plan.winner === "parts"} />
  );
  const pre = plan.pre ? (
    <PreBlock part={plan.pre.part} weaker={plan.pre.weaker} copied={copied === "pre"} onCopy={() => onCopy("pre")} better={plan.winner === "pre"} />
  ) : null;
  return (
    <div className="grid gap-3">
      <div className="rounded-2xl bg-subtle px-4 py-3">
        <p className="text-sm font-medium tracking-[0.16em] text-faint">BETTER VALUE</p>
        <p className="mt-1 text-lg leading-snug">{plan.verdict}</p>
      </div>
      {partsFirst ? parts : pre}
      {partsFirst ? pre : parts}
    </div>
  );
}

function PartsBlock({
  build,
  total,
  landed,
  job,
  res,
  cad,
  video,
  copied,
  onCopy,
  better,
}: {
  build: Build;
  total: number;
  landed: number;
  job: Job;
  res: GameRes;
  cad: CadKind;
  video: VideoKind;
  copied: boolean;
  onCopy: () => void;
  better: boolean;
}) {
  const rows = ORDER.filter((key) => key === "gpu" || build[key]);
  return (
    <section className="rounded-2xl border border-line bg-bg p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl leading-none">The parts</h3>
          <p className="mt-1 text-base text-muted">You put these together.</p>
        </div>
        {better ? <Badge>Better value</Badge> : null}
      </div>
      <p className="mt-3 font-display text-4xl leading-none">{money(total)}</p>
      <p className="mt-1 text-base text-muted">About {money(landed)} after Windows, which is not in the parts.</p>
      <ul className="mt-3">
        {rows.map((key) => {
          const part = build[key];
          const piece = PIECE[key];
          const why = part ? whyFor(key, build, part, job, res, cad, video) : whyNone(job, cad);
          return (
            <li key={key} className="border-t border-line py-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-lg font-medium">{piece.title}</p>
                <p className="shrink-0 text-base font-medium">{part ? money(part.price) : "None"}</p>
              </div>
              <p className="mt-1 text-base leading-snug">{part ? shortName(part) : "Not on this list."}</p>
              <p className="mt-2 text-sm leading-snug text-faint">What</p>
              <p className="text-base leading-snug">{piece.what}</p>
              <p className="mt-2 text-sm leading-snug text-faint">Why this one</p>
              <p className="text-base leading-snug">{why}</p>
            </li>
          );
        })}
      </ul>
      <p className="text-base leading-snug text-muted">The supply on this list is about {needWatts(build) || wattOf(build.psu) || 450}W of real load.</p>
      <button type="button" onClick={onCopy} className="press mt-3 h-14 w-full rounded-2xl bg-accent text-lg font-medium text-accent-fg">
        {copied ? "Copied" : "Copy the parts"}
      </button>
      <QrButton text={itemCodesText(ORDER.flatMap((key) => (build[key] ? [build[key] as CodeRef] : [])))} className="press mt-2 h-12 w-full rounded-2xl border border-line bg-elevated text-base font-medium" />
    </section>
  );
}

function PreBlock({
  part,
  weaker,
  copied,
  onCopy,
  better,
}: {
  part: Part;
  weaker: boolean;
  copied: boolean;
  onCopy: () => void;
  better: boolean;
}) {
  return (
    <section className="rounded-2xl border border-line bg-bg p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl leading-none">Already built</h3>
          <p className="mt-1 text-base text-muted">You plug it in.</p>
        </div>
        {better ? <Badge>Better value</Badge> : null}
      </div>
      <p className="mt-3 font-display text-4xl leading-none">{money(part.price)}</p>
      <p className="mt-2 text-base leading-snug">{part.name}</p>
      <ul className="mt-3 grid gap-2">
        {inside(part.name).map((line) => (
          <li key={line} className="text-base leading-snug">
            {line}
          </li>
        ))}
      </ul>
      {weaker ? <p className="mt-3 text-base leading-snug text-muted">Its graphics card is a step smaller than the parts list. It is the easier computer, not the stronger one.</p> : null}
      <button type="button" onClick={onCopy} className="press mt-3 h-14 w-full rounded-2xl border border-line bg-elevated text-lg font-medium">
        {copied ? "Copied" : "Copy this computer"}
      </button>
      <QrButton text={itemCodesText([part])} className="press mt-2 h-12 w-full rounded-2xl border border-line bg-elevated text-base font-medium" />
    </section>
  );
}

function Badge({ children }: { children: string }) {
  return <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-fg">{children}</span>;
}
