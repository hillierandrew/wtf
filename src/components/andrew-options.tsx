import {
  ANDREW_JOB_OPTIONS,
  ANDREW_OPTIONS_STATS,
  ANDREW_TOP_10,
  type AndrewJobOption,
} from "@/data/andrew-jobs";
import { ChevronDown, Download, ExternalLink, Search } from "lucide-react";
import { Fragment, useMemo, useState } from "react";

type SortKey = "best" | "pay" | "rating" | "drive" | "company";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "best", label: "# Best Overall" },
  { key: "pay", label: "Est. CAD Pay (High → Low)" },
  { key: "rating", label: "Rating (High → Low)" },
  { key: "drive", label: "Drive Time (Shortest)" },
  { key: "company", label: "Company (A–Z)" },
];

type ChipKey = "all" | "remote" | "drive3075" | "pay55" | "stars4" | "clean" | "alberta";

const CHIPS: { key: ChipKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "remote", label: "Remote" },
  { key: "drive3075", label: "30–75 min Drive" },
  { key: "pay55", label: "$55k+" },
  { key: "stars4", label: "4★+ Rated" },
  { key: "clean", label: "Clean Only" },
  { key: "alberta", label: "Alberta (Red Deer/Rimbey)" },
];

function money(n: number) {
  return "$" + Math.round(n).toLocaleString("en-CA");
}

function csvCell(v: unknown) {
  const s = v == null ? "" : String(v);
  return /[,\n\r"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function downloadCsv(rows: AndrewJobOption[]) {
  const headers = [
    "number",
    "title",
    "company",
    "location",
    "work_mode",
    "drive_distance",
    "drive_minutes",
    "pay_display",
    "estimated_annual_cad",
    "rating_value",
    "rating_source",
    "rating_display",
    "red_flags",
    "posted_date",
    "freshness",
    "fit_reason",
    "source",
    "url",
  ];
  const lines = [
    headers.join(","),
    ...rows.map((j) =>
      [
        j.number,
        j.title,
        j.company,
        j.location,
        j.work_mode,
        j.drive_distance,
        j.drive_minutes,
        j.pay_display,
        j.estimated_annual_cad,
        j.rating_value ?? "",
        j.rating_source ?? "",
        j.rating_display,
        j.red_flags.length ? j.red_flags.join("; ") : "Clean",
        j.posted_date,
        j.freshness,
        j.fit_reason,
        j.source,
        j.url,
      ]
        .map(csvCell)
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "andrew_job_options.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function bySort(key: SortKey) {
  return (a: AndrewJobOption, b: AndrewJobOption) => {
    switch (key) {
      case "best":
        return a.number - b.number;
      case "pay":
        return b.estimated_annual_cad - a.estimated_annual_cad || a.number - b.number;
      case "rating":
        return (b.rating_value ?? -1) - (a.rating_value ?? -1) || b.estimated_annual_cad - a.estimated_annual_cad;
      case "drive":
        return a.drive_minutes - b.drive_minutes || a.number - b.number;
      case "company":
        return a.company.localeCompare(b.company) || a.title.localeCompare(b.title);
    }
  };
}

export function AndrewOptions() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("best");
  const [activeChips, setActiveChips] = useState<Set<ChipKey>>(() => new Set(["all"]));
  const [openNum, setOpenNum] = useState<number | null>(null);

  const toggleChip = (key: ChipKey) => {
    setActiveChips((prev) => {
      if (key === "all") return new Set(["all"]);
      const next = new Set(prev);
      next.delete("all");
      if (next.has(key)) next.delete(key);
      else next.add(key);
      if (next.size === 0) next.add("all");
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ANDREW_JOB_OPTIONS.filter((j) => {
      if (!activeChips.has("all")) {
        if (activeChips.has("remote") && j.work_mode !== "Remote") return false;
        if (
          activeChips.has("drive3075") &&
          !(j.work_mode !== "Remote" && j.drive_minutes >= 25 && j.drive_minutes <= 75)
        )
          return false;
        if (activeChips.has("pay55") && j.estimated_annual_cad < 55000) return false;
        if (activeChips.has("stars4") && (j.rating_value ?? 0) < 4) return false;
        if (activeChips.has("clean") && j.red_flags.length > 0) return false;
        if (activeChips.has("alberta") && j.region_group !== "Alberta") return false;
      }
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.drive_distance.toLowerCase().includes(q) ||
        j.fit_reason.toLowerCase().includes(q) ||
        j.source.toLowerCase().includes(q)
      );
    }).sort(bySort(sort));
  }, [query, sort, activeChips]);

  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-accent/40 bg-elevated/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-[0.18em] text-accent">
            FIND-ONLY MODE · ZERO APPLICATIONS SENT
          </p>
          <h2 className="mt-1 font-display text-2xl">
            Andrew's Job Options Explorer ({ANDREW_OPTIONS_STATS.total} Active Roles)
          </h2>
          <p className="mt-1 text-sm text-muted">
            Curated Dec 20, 2026 (ET) from Mississauga, ON (15–75 min drive), Remote Canada/Ontario
            (0 min WFH), and Central Alberta (Red Deer/Rimbey). Excludes all 26 previously applied
            companies, Scotiabank, Job Bank, and sub-$20/hr roles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadCsv(filtered)}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-accent/60 bg-accent/15 px-4 text-xs font-medium text-accent hover:bg-accent/25"
        >
          <Download className="size-4" aria-hidden="true" />
          Download CSV ({filtered.length})
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-line bg-bg px-3 py-3 text-center">
          <p className="font-display text-2xl tabular-nums text-accent">
            {ANDREW_OPTIONS_STATS.total}
          </p>
          <p className="mt-1 text-xs text-muted">Active verified roles</p>
        </div>
        <div className="rounded-xl border border-line bg-bg px-3 py-3 text-center">
          <p className="font-display text-2xl tabular-nums">{ANDREW_OPTIONS_STATS.gta}</p>
          <p className="mt-1 text-xs text-muted">GTA / Southern ON</p>
        </div>
        <div className="rounded-xl border border-line bg-bg px-3 py-3 text-center">
          <p className="font-display text-2xl tabular-nums">{ANDREW_OPTIONS_STATS.remote}</p>
          <p className="mt-1 text-xs text-muted">Remote (0 min WFH)</p>
        </div>
        <div className="rounded-xl border border-line bg-bg px-3 py-3 text-center">
          <p className="font-display text-2xl tabular-nums">{ANDREW_OPTIONS_STATS.alberta}</p>
          <p className="mt-1 text-xs text-muted">Alberta (Red Deer/Rimbey)</p>
        </div>
        <div className="col-span-2 rounded-xl border border-line bg-bg px-3 py-3 text-center sm:col-span-1">
          <p className="font-display text-2xl tabular-nums">
            {ANDREW_OPTIONS_STATS.ratedCompanies}
          </p>
          <p className="mt-1 text-xs text-muted">Rated companies</p>
        </div>
      </div>

      <div>
        <h3 className="font-display text-lg">Top 10 Clean Picks for Andrew</h3>
        <p className="mt-0.5 text-xs text-muted">
          Highest-scoring verified roles with 3.5★+ Glassdoor ratings, zero red flags, and direct
          experience match.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {ANDREW_TOP_10.map((j, idx) => (
            <div
              key={j.number}
              className="flex flex-col justify-between gap-2 rounded-xl border border-line bg-bg p-3.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium leading-snug">
                    <span className="mr-1.5 text-accent">#{j.number}</span>
                    {j.title}
                  </p>
                  <span className="shrink-0 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                    Top {idx + 1}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {j.company} · {j.location} · {j.drive_distance}
                </p>
                <p className="mt-1.5 text-xs font-medium text-fg">
                  {j.pay_display} · <span className="text-amber-300">{j.rating_display}</span>
                </p>
                <p className="mt-1 text-xs leading-snug text-muted">{j.fit_reason}</p>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line pt-2 text-xs">
                <span className="text-faint">
                  {j.work_mode} · {j.freshness} · {j.source}
                </span>
                <a
                  href={j.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                >
                  View posting <ExternalLink className="size-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, company, city, or fit..."
              className="h-10 w-full rounded-full border border-line bg-bg pl-9 pr-4 text-sm text-fg placeholder:text-faint focus:border-accent focus:outline-none"
            />
          </div>
          <select
            aria-label="Sort job options"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-10 rounded-full border border-line bg-bg px-3 text-xs text-fg focus:border-accent focus:outline-none"
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CHIPS.map((c) => {
            const on = activeChips.has(c.key);
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => toggleChip(c.key)}
                className={
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors " +
                  (on
                    ? "border-accent bg-accent text-accent-fg"
                    : "border-line bg-bg text-muted hover:text-fg")
                }
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-muted">
          Showing <span className="font-medium text-fg">{filtered.length}</span> of{" "}
          {ANDREW_JOB_OPTIONS.length} active roles. Tap any row to expand fit notes and source.
        </p>

        <div className="overflow-x-auto rounded-xl border border-line bg-bg">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-subtle/60 text-[11px] uppercase tracking-wider text-muted">
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Role &amp; Stars</th>
                <th className="px-3 py-2.5">Company</th>
                <th className="px-3 py-2.5">Location &amp; Drive</th>
                <th className="px-3 py-2.5">Est. CAD Pay</th>
                <th className="px-3 py-2.5">Rating</th>
                <th className="px-3 py-2.5">Flags</th>
                <th className="px-3 py-2.5">Freshness</th>
                <th className="px-3 py-2.5 text-right">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((j) => {
                const isOpen = openNum === j.number;
                return (
                  <Fragment key={j.number}>
                    <tr
                      onClick={() => setOpenNum(isOpen ? null : j.number)}
                      className="cursor-pointer transition-colors hover:bg-subtle/40"
                    >
                      <td className="px-3 py-2.5 font-mono text-muted">#{j.number}</td>
                      <td className="px-3 py-2.5 font-medium text-fg">
                        <div className="flex items-center gap-1.5">
                          <ChevronDown
                            className={
                              "size-3.5 shrink-0 text-muted transition-transform " +
                              (isOpen ? "rotate-180" : "")
                            }
                          />
                          <span>
                            {j.title}
                            {j.stars_emoji ? (
                              <span className="ml-1.5 text-[11px] text-amber-300">
                                {j.stars_emoji}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-fg">{j.company}</td>
                      <td className="px-3 py-2.5 text-muted">
                        <div>{j.location}</div>
                        <div className="text-[11px] text-faint">{j.drive_distance}</div>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-fg">
                        <div>{money(j.estimated_annual_cad)}/yr</div>
                        <div className="text-[11px] text-faint">{j.pay_source}</div>
                      </td>
                      <td className="px-3 py-2.5 text-muted">{j.rating_display}</td>
                      <td className="px-3 py-2.5">
                        {j.red_flags.length === 0 ? (
                          <span className="inline-block rounded-full border border-emerald-400/50 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                            Clean
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {j.red_flags.map((f) => (
                              <span
                                key={f}
                                className="inline-block rounded-full border border-amber-400/50 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-300"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-muted">{j.freshness}</td>
                      <td
                        className="px-3 py-2.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={j.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-accent/50 px-2.5 py-1 text-[11px] font-medium text-accent hover:bg-accent/15"
                        >
                          Open <ExternalLink className="size-3" />
                        </a>
                      </td>
                    </tr>
                    {isOpen ? (
                      <tr className="bg-subtle/30">
                        <td colSpan={9} className="px-4 py-3 text-xs text-muted">
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div>
                              <span className="font-medium text-fg">Why it fits Andrew: </span>
                              {j.fit_reason}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                              <span>
                                <strong className="text-fg">Pay detail:</strong> {j.pay_display}
                              </span>
                              <span>
                                <strong className="text-fg">Work mode:</strong> {j.work_mode}
                              </span>
                              <span>
                                <strong className="text-fg">Source:</strong> {j.source} ({j.posted_date})
                              </span>
                              {j.rating_url ? (
                                <a
                                  href={j.rating_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-accent hover:underline"
                                >
                                  Glassdoor reviews ↗
                                </a>
                              ) : null}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
