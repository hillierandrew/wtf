import { codeBlob } from "@/lib/codes";
import { ItemCode } from "@/components/item-code";
import { useEffect, useMemo, useState } from "react";
import { Check, Search, X } from "lucide-react";
import { PARTS, careerPicks, dealFrom, explainBuild, explainPart, machineScore, money, spendOf, tagsOf, aiScore, type AiPick, type Part, type ShelfSort } from "@/lib/catalog";
import { CopyList, buildNames, partLine , buildRawNames, buildRefs} from "@/components/copy-list";
import { deskMarks } from "@/components/marks";
import { RankBadge } from "@/components/rank";
import { SortRow } from "@/components/sorts";
import { ThemeToggle, usePane } from "@/lib/theme";
import { AddButton, ThreeSearch } from "@/components/bag";
import { partBag } from "@/lib/bag";

type Filter = "all" | "gaming" | "desk" | "mini" | "aio" | "college" | "career" | "programs";

const FILTERS: { id: Filter; label: string; line: string }[] = [
  { id: "all", label: "All", line: "Every finished PC. Score is 0 to 100." },
  { id: "gaming", label: "Games", line: "These have a graphics card." },
  { id: "programs", label: "Programs", line: "Strong enough for class software and creative work." },
  { id: "college", label: "College", line: "A desk PC for notes, class, and a browser." },
  { id: "career", label: "Careers", line: "Office, teaching, nursing, law, and the job builds below." },
  { id: "desk", label: "Desk", line: "Office and home. No big graphics card." },
  { id: "mini", label: "Mini", line: "A small box. Easy to hide." },
  { id: "aio", label: "All-in-one", line: "The screen is built in." },
];

const KEY = "drew-desktop";

function fits(part: Part, filter: Filter) {
  if (filter === "gaming") return part.form === "gaming" || /RTX|RX\s?\d|GEFORCE|RADEON/i.test(part.name);
  if (filter === "mini") return part.form === "mini";
  if (filter === "aio") return part.form === "aio";
  if (filter === "desk") return part.form === "desk" || part.form === "aio";
  if (filter === "college") return part.form === "desk" || part.form === "aio" || part.form === "mini";
  if (filter === "career") return part.form !== "gaming";
  if (filter === "programs") return machineScore(part.name) >= 45;
  return true;
}

export function Desktops({ onLeave, onUse }: { onLeave: () => void; onUse?: (pick: AiPick) => void }) {
  const items = useMemo(() => PARTS.filter((part) => part.cat === "prebuilt"), []);
  const [filter, setFilter] = useState<Filter>("all");
  const [picked, setPicked] = useState("");
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("all");
  const [openBox, setOpenBox] = useState(false);
  const [sort, setSort] = useState<ShelfSort>("score-desc");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setPicked(saved);
    } catch {
      /* empty */
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(KEY, picked);
  }, [picked]);

  const brands = useMemo(() => {
    const names = new Set(items.filter((part) => fits(part, filter)).map((part) => part.brand));
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [items, filter]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((part) => {
        if (!fits(part, filter)) return false;
        if (!openBox && /open\s?box/i.test(part.name)) return false;
        if (brand !== "all" && part.brand !== brand) return false;
        if (q && !`${part.brand} ${part.name} ${codeBlob(part.name)}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const aScore = machineScore(a.name) || 1;
        const bScore = machineScore(b.name) || 1;
        const aDeal = a.price / aScore;
        const bDeal = b.price / bScore;
        if (sort === "price-desc") return b.price - a.price;
        if (sort === "score-asc") return aScore - bScore;
        if (sort === "deal-asc") return aDeal - bDeal;
        if (sort === "deal-desc") return bDeal - aDeal;
        if (sort === "price-asc") return a.price - b.price;
        if (sort === "gig-asc" || sort === "gig-desc") return sort === "gig-desc" ? b.price - a.price : a.price - b.price;
        return bScore - aScore || a.price - b.price;
      });
  }, [items, filter, query, brand, openBox, sort]);

  const choice = items.find((part) => part.id === picked);
  const meta = FILTERS.find((item) => item.id === filter)!;
  const wide = usePane();
  const jobs = filter === "career" || filter === "college" || filter === "programs" ? careerPicks() : [];

  return (
    <div className={`mx-auto flex h-full w-full overflow-hidden bg-bg text-fg ${wide ? "max-w-6xl flex-row" : "max-w-xl flex-col"}`}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="safe-top shrink-0 border-b border-line px-4 py-3">
        <div className="flex items-center justify-between">
          <button type="button" onClick={onLeave} className="text-base text-muted">
            Welcome
          </button>
          <ThemeToggle />
        </div>
        <h1 className="font-display mt-2 text-3xl font-medium leading-none tracking-tight">Prebuilds</h1>
        <p className="mt-1 text-sm text-muted">Pick what you want it for. The computers are under that.</p>
      </header>
      <div className="shrink-0 px-4 pt-3">
        <label className="flex h-12 min-w-0 items-center gap-2 rounded-2xl border border-line bg-elevated px-3">
          <span className="shrink-0 text-sm text-muted">For</span>
          <select
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value as Filter);
              setBrand("all");
            }}
            className="h-full min-w-0 flex-1 truncate bg-transparent text-base outline-none"
          >
            {FILTERS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">
        <p className="text-base text-muted">{meta.line}</p>
        <label className="flex h-12 items-center gap-2 rounded-2xl border border-line bg-elevated px-3">
          <Search className="size-4 text-muted" strokeWidth={1.75} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" className="h-full w-full bg-transparent text-base outline-none" />
        </label>
        <SortRow value={sort} onChange={setSort} />
        {jobs.length ? (
          <div className="space-y-2">
            <p className="text-base font-medium">Built for that job</p>
            {jobs.map((pick) => (
              <div key={pick.id} className="rounded-2xl border border-line bg-elevated px-3 py-3">
                <div className="flex items-start justify-between gap-3">
                  <span>
                    <span className="block text-lg font-medium">{pick.name}</span>
                    <span className="mt-1 block text-sm text-muted">{pick.why}</span>
                  </span>
                  <span className="tabular shrink-0 text-base font-medium">{money(spendOf(pick.build))}</span>
                </div>
                <div className="mt-2">
                  <RankBadge score={aiScore(pick.build)} lines={explainBuild(pick.build)} />
                </div>
                <button type="button" onClick={() => onUse?.(pick)} className="mt-3 h-12 w-full rounded-xl bg-accent text-base text-accent-fg">
                  Use this build
                </button>
                <CopyList title={pick.name} names={buildRawNames(pick.build)} items={buildRefs(pick.build)} />
              </div>
            ))}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setOpenBox((value) => !value)} className={`h-11 rounded-full border px-4 text-base ${openBox ? "border-accent bg-subtle" : "border-line"}`}>
            {openBox ? "Open box on" : "Open box off"}
          </button>
        </div>
        <select value={brand} onChange={(event) => setBrand(event.target.value)} className="h-12 w-full rounded-2xl border border-line bg-elevated px-3 text-base">
          <option value="all">Every brand</option>
          {brands.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <ul className="flex flex-col gap-2">
          {query.trim() ? (
            <ThreeSearch
              rows={shown.map((part) => ({ id: part.id, name: part.name, brand: part.brand, price: part.price, score: machineScore(part.name) }))}
              who={query.trim()}
              lineFor={(item, how) => partBag(item, how)}
            />
          ) : shown.map((part) => {
            const selected = picked === part.id;
            const score = machineScore(part.name);
            return (
              <li key={part.id} className={`overflow-hidden rounded-2xl border ${selected ? "border-accent bg-subtle" : "border-line bg-elevated"}`}>
                <div className="flex items-start justify-between gap-3 px-3 py-4">
                  <button type="button" onClick={() => setPicked(part.id)} className="press min-w-0 flex-1 text-left">
                    <span className="flex items-center gap-2 text-sm text-muted">
                      {part.brand}
                      {selected ? <Check className="size-4 text-accent" /> : null}
                    </span>
                    <span className="mt-1 block text-base font-medium leading-snug">{part.name.replace(/\(Open Box\)/i, "").trim()}</span>
                    <ItemCode name={part.name} />
                    <span className="mt-1 block text-sm text-muted">{tagsOf(part).join(" · ")}</span>
                  </button>
                  <span className="shrink-0 text-right">
                    <RankBadge score={score} lines={explainPart(part)} />
                    <span className="tabular mt-1 block text-base font-medium" style={{ color: dealFrom(part.price, score).fg }}>{money(part.price)}</span>
                    <span className="block text-sm" style={{ color: dealFrom(part.price, score).fg }}>{money(part.price / score)} / point</span>
                    {part.was ? <span className="block text-sm text-ok">Down {money(part.was - part.price)}</span> : null}
                  </span>
                </div>
                <div className="px-3 pb-3">
                  <AddButton line={partBag(part, `Desktop shelf. Budget ${money(part.price)}. Score ${score}.`)} />
                  {deskMarks(part)}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      </div>
      <aside className={`shrink-0 bg-elevated px-4 py-4 ${wide ? "flex w-80 flex-col border-l border-line" : "safe-bottom border-t border-line"}`}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-base font-medium">{choice ? money(choice.price) : "No PC yet"}</p>
          {choice ? deskMarks(choice) : null}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-base">{choice ? choice.name.replace(/\(Open Box\)/i, "").trim() : "Tap one PC."}</span>
          {choice ? (
            <button type="button" onClick={() => setPicked("")} aria-label="Remove" className="flex size-11 items-center justify-center rounded-full border border-line">
              <X className="size-4" />
            </button>
          ) : null}
        </div>
        {choice ? <CopyList title="Desktop" names={[choice.name]} items={[choice]} /> : null}
      </aside>
    </div>
  );
}
