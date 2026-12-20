import {
  SARAH,
  SARAH_JOBS,
  SARAH_MILESTONES,
  SARAH_RULES,
  SARAH_STATS,
  type SarahJob,
} from "@/data/sarah-jobs";
import { ChevronDown, Download, ExternalLink, Search } from "lucide-react";
import { Fragment, useMemo, useState } from "react";

type SortKey = "pay" | "best" | "rating" | "fit" | "company";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "pay", label: "Pay (High → Low)" },
  { key: "best", label: "Best Overall Score" },
  { key: "rating", label: "Company Rating (High → Low)" },
  { key: "fit", label: "Fit Score" },
  { key: "company", label: "Company (A–Z)" },
];

type ChipKey = "pay60" | "stars4" | "posted" | "pft" | "noflags" | "new";

const CHIPS: { key: ChipKey; label: string; test: (j: SarahJob) => boolean }[] = [
  { key: "pay60", label: "$60k+", test: (j) => j.est_annual_cad >= 60000 },
  { key: "stars4", label: "4★+ Reviews", test: (j) => (j.rating ?? 0) >= 4 },
  { key: "posted", label: "Posted Pay Only", test: (j) => j.pay_source === "Posted" },
  { key: "pft", label: "Permanent FT", test: (j) => j.permanent_full_time },
  { key: "noflags", label: "No Red Flags", test: (j) => j.flags.length === 0 },
  { key: "new", label: "New Today", test: (j) => j.new_today },
];

const FLAG_STYLE: Record<string, string> = {
  "Contract / No Benefits": "border-amber-400/60 text-amber-300",
  "Sensitive Content": "border-fuchsia-400/60 text-fuchsia-300",
  "Low Contractor Reviews": "border-red-400/60 text-red-300",
  "Commission-Heavy": "border-orange-400/60 text-orange-300",
  "Hybrid Risk": "border-yellow-300/60 text-yellow-200",
  "Part-Time": "border-sky-400/60 text-sky-300",
};

function money(n: number) {
  return "$" + Math.round(n).toLocaleString("en-CA");
}

function bySort(key: SortKey) {
  return (a: SarahJob, b: SarahJob) => {
    switch (key) {
      case "pay":
        return b.est_annual_cad - a.est_annual_cad || a.rank - b.rank;
      case "best":
        return b.best_overall_score - a.best_overall_score || b.est_annual_cad - a.est_annual_cad;
      case "rating":
        return (b.rating ?? -1) - (a.rating ?? -1) || b.est_annual_cad - a.est_annual_cad;
      case "fit":
        return b.fit_score - a.fit_score || b.best_overall_score - a.best_overall_score;
      case "company":
        return a.company.localeCompare(b.company) || a.title.localeCompare(b.title);
    }
  };
}

function csvCell(value: unknown) {
  const s = value == null ? "" : String(value);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function downloadCsv(rows: SarahJob[]) {
  const header = [
    "pay_rank",
    "best_overall_rank",
    "orig_num",
    "company",
    "title",
    "pay",
    "pay_source",
    "est_annual_cad",
    "est_hourly_cad",
    "rating",
    "rating_source",
    "review_count",
    "stars",
    "flags",
    "best_overall_score",
    "fit_score",
    "employment_type",
    "permanent_full_time",
    "region",
    "location_note",
    "education_note",
    "fit_note",
    "new_today",
    "apply_url",
  ];
  const lines = [header.join(",")];
  for (const j of rows) {
    lines.push(
      [
        j.rank,
        j.best_overall_rank,
        j.orig_num,
        j.company,
        j.title,
        j.pay_display,
        j.pay_source,
        j.est_annual_cad,
        j.est_hourly_cad,
        j.rating ?? "",
        j.rating_source ?? "",
        j.review_count ?? "",
        j.rating == null ? "No rating" : j.stars_emoji,
        j.flags.join("; "),
        j.best_overall_score,
        j.fit_score,
        j.employment_type,
        j.permanent_full_time ? "yes" : "no",
        j.region,
        j.location_restriction,
        j.education_note,
        j.fit_note,
        j.new_today ? "yes" : "no",
        j.apply_url,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sarah-b-remote-jobs.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Stars({ job }: { job: { rating: number | null; stars_emoji: string } }) {
  if (job.rating == null) return <span className="text-xs text-faint">No rating</span>;
  return <span className="whitespace-nowrap text-sm">{job.stars_emoji}</span>;
}

function Flags({ flags }: { flags: string[] }) {
  if (!flags.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {flags.map((f) => (
        <span
          key={f}
          className={
            "rounded-full border px-2 py-0.5 text-[11px] leading-tight " +
            (FLAG_STYLE[f] ?? "border-line text-muted")
          }
        >
          {f}
        </span>
      ))}
    </span>
  );
}

function PayTag({ source }: { source: string }) {
  const posted = source === "Posted";
  return (
    <span
      className={
        "rounded px-1.5 py-0.5 text-[11px] font-medium " +
        (posted ? "bg-accent/15 text-accent" : "bg-subtle text-muted")
      }
    >
      {posted ? "Posted" : "Est."}
    </span>
  );
}

function ApplyLink({ url, small }: { url: string; small?: boolean }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={
        "inline-flex items-center gap-1 rounded-full bg-accent font-medium text-accent-fg " +
        (small ? "px-3 py-1 text-xs" : "px-4 py-2 text-sm")
      }
    >
      Apply <ExternalLink className="size-3.5" aria-hidden="true" />
    </a>
  );
}

function Tile({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="rounded-xl border border-line bg-elevated px-3 py-3">
      <p className="font-display text-2xl tabular-nums leading-none">{value}</p>
      <p className="mt-1 text-xs leading-snug text-muted">{label}</p>
      {note ? <p className="mt-0.5 text-[11px] text-faint">{note}</p> : null}
    </div>
  );
}

export function SarahJourney() {
  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="font-display text-xl">Sarah B.'s job search journey</h2>
        <p className="mt-1 text-sm text-muted">
          Remote job search for Sarah B. in the Niagara / St. Catharines area. Updated Dec 20, 2026
          (ET). No contact details are shown on this page.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile
            label="Active verified remote jobs"
            value={SARAH_STATS.active}
            note="College / university optional"
          />
          <Tile
            label="Closed links pruned"
            value={SARAH_STATS.pruned}
            note={SARAH_STATS.merged + " checked"}
          />
          <Tile
            label="Companies with verified ratings"
            value={SARAH_STATS.ratedCompanies + " / " + SARAH_STATS.companies}
            note="Glassdoor / Indeed"
          />
          <Tile
            label="New Dec 20 noon picks"
            value={SARAH_STATS.newToday}
            note="Merged into the list"
          />
          <Tile label="Jobs with posted pay" value={SARAH_STATS.posted} />
          <Tile label="Permanent full-time" value={SARAH_STATS.permanentFt} />
          <Tile label="Jobs with red-flag badges" value={SARAH_STATS.flagged} />
          <Tile
            label="Tailored PDFs"
            value={SARAH_STATS.resumePdfs + SARAH_STATS.coverPdfs}
            note={SARAH_STATS.resumePdfs + " résumés + " + SARAH_STATS.coverPdfs + " cover letters"}
          />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-elevated p-4">
          <h3 className="font-display text-lg">Milestones</h3>
          <ol className="mt-3 flex flex-col gap-3">
            {SARAH_MILESTONES.map((m) => (
              <li key={m.at} className="border-l-2 border-accent/60 pl-3">
                <p className="text-xs font-medium text-accent">{m.at}</p>
                <p className="mt-0.5 text-sm leading-snug">{m.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-line bg-elevated p-4">
            <h3 className="font-display text-lg">Search rules</h3>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {SARAH_RULES.map((r) => (
                <li key={r} className="leading-snug">
                  • {r}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-line bg-elevated p-4">
            <h3 className="font-display text-lg">Tailored packages</h3>
            <p className="mt-1 text-sm leading-snug text-muted">
              {SARAH_STATS.resumePdfs} tailored résumés and {SARAH_STATS.coverPdfs} cover letters
              have been prepared, using only her real experience. The latest is the Cohere Data
              Annotation Specialist, Safety package (part-time remote contract, CA$45/hr): résumé,
              cover letter, company history, Glassdoor/Indeed reviews, and 15 interview questions
              with sample answers.
            </p>
          </div>
          <details className="rounded-xl border border-line bg-elevated p-4">
            <summary className="cursor-pointer font-display text-lg">
              {SARAH.pruned_closed.length} closed postings removed
            </summary>
            <ul className="mt-2 flex flex-col gap-1 text-sm text-muted">
              {SARAH.pruned_closed.map((c) => (
                <li key={c.orig_num + c.apply_url}>
                  #{c.orig_num} {c.company} — {c.title} ({c.reason})
                </li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl">Top 10 to apply first</h2>
        <p className="mt-1 text-sm text-muted">
          Strong permanent, well-reviewed, good-fit roles, picked from the Best Overall score.
        </p>
        <ol className="mt-3 grid gap-3 sm:grid-cols-2">
          {SARAH.top_10.map((t) => (
            <li
              key={t.top_rank}
              className="flex flex-col rounded-xl border border-accent/40 bg-elevated p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium tracking-wide text-accent">
                    #{t.top_rank} · list #{t.orig_num}
                  </p>
                  <p className="font-medium">{t.company}</p>
                  <p className="text-sm text-muted">{t.title}</p>
                </div>
                <Stars job={t} />
              </div>
              <p className="mt-2 text-sm">
                {money(t.est_annual_cad)}/yr · ~${t.est_hourly_cad.toFixed(2)}/hr{" "}
                <PayTag source={t.pay_display.includes("[Posted]") ? "Posted" : "Est."} />
              </p>
              <p className="mt-1 text-xs text-muted">{t.pay_display}</p>
              <div className="mt-2">
                <Flags flags={t.flags} />
              </div>
              <p className="mt-2 flex-1 text-sm leading-snug">{t.why_top_10}</p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-xs text-faint">
                  Best overall {t.best_overall_score}/100 · Fit {t.fit_score}/10
                </p>
                <ApplyLink url={t.apply_url} small />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <JobTable />

      <section className="rounded-xl border border-line bg-elevated p-4 text-xs leading-relaxed text-muted">
        <p>{SARAH.rating_notes}</p>
        <p className="mt-2">
          <span className="font-medium text-fg">Best Overall:</span>{" "}
          {SARAH.scoring.best_overall_score}
        </p>
        <p className="mt-2">
          <span className="font-medium text-fg">Fit score:</span> {SARAH.scoring.fit_score}
        </p>
        <p className="mt-2">
          [Posted] = pay listed by the employer. [Est.] = Canadian remote market estimate. Part-time
          and contract hourly roles are ranked by full-time equivalent (hourly × 2,080). USD is
          converted at 1.40 CAD/USD.
        </p>
      </section>
    </div>
  );
}

function JobTable() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("pay");
  const [chips, setChips] = useState<ChipKey[]>([]);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const active = CHIPS.filter((c) => chips.includes(c.key));
    return SARAH_JOBS.filter((j) => {
      if (!active.every((c) => c.test(j))) return false;
      if (!q) return true;
      const hay = [
        j.company,
        j.title,
        j.fit_note,
        j.flags.join(" "),
        j.region,
        j.location_restriction,
        j.education_note,
        j.orig_num,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    }).sort(bySort(sort));
  }, [query, sort, chips]);

  function toggleChip(key: ChipKey) {
    setChips((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }

  const keyOf = (j: SarahJob) => j.orig_num + "|" + j.apply_url;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl">All {SARAH_JOBS.length} active remote jobs</h2>
          <p className="mt-1 text-sm text-muted">
            Tap a row for the full pay breakdown, education note, reviews, and Apply link.
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadCsv(rows)}
          className="flex h-10 items-center gap-2 rounded-full border border-accent px-4 text-sm font-medium text-accent hover:bg-subtle"
        >
          <Download className="size-4" aria-hidden="true" /> Download CSV ({rows.length})
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-3">
        <label className="relative block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company, role, notes, flags…"
            aria-label="Search Sarah B.'s jobs"
            className="h-11 w-full rounded-xl border border-line bg-elevated pl-9 pr-3 text-sm text-fg placeholder:text-faint"
          />
        </label>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filters">
          {CHIPS.map((c) => {
            const on = chips.includes(c.key);
            return (
              <button
                key={c.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggleChip(c.key)}
                className={
                  "rounded-full border px-3 py-1.5 text-xs font-medium " +
                  (on
                    ? "border-accent bg-accent text-accent-fg"
                    : "border-line bg-elevated text-muted hover:text-fg")
                }
              >
                {c.label}
              </button>
            );
          })}
          {chips.length || query ? (
            <button
              type="button"
              onClick={() => {
                setChips([]);
                setQuery("");
              }}
              className="rounded-full px-3 py-1.5 text-xs text-muted underline"
            >
              Clear
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Sort:</span>
          {SORTS.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={sort === s.key}
              onClick={() => setSort(s.key)}
              className={
                "rounded-lg border px-2.5 py-1 text-xs " +
                (sort === s.key
                  ? "border-accent text-accent"
                  : "border-line text-muted hover:text-fg")
              }
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-faint" aria-live="polite">
          Showing {rows.length} of {SARAH_JOBS.length} jobs
        </p>
      </div>

      {/* Desktop table */}
      <div className="mt-3 hidden overflow-x-auto rounded-xl border border-line md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-subtle text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              <SortTh label="Company / role" k="company" sort={sort} setSort={setSort} />
              <SortTh label="Pay" k="pay" sort={sort} setSort={setSort} />
              <SortTh label="Rating" k="rating" sort={sort} setSort={setSort} />
              <SortTh label="Best" k="best" sort={sort} setSort={setSort} />
              <SortTh label="Fit" k="fit" sort={sort} setSort={setSort} />
              <th className="px-3 py-2 font-medium">Flags</th>
              <th className="px-2 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((j, i) => {
              const k = keyOf(j);
              const isOpen = !!open[k];
              const toggle = () => setOpen((o) => ({ ...o, [k]: !o[k] }));
              return (
                <Fragment key={k}>
                  <tr
                    onClick={toggle}
                    className="cursor-pointer bg-elevated align-top hover:bg-subtle"
                  >
                    <td className="px-3 py-2 tabular-nums text-faint">{i + 1}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle();
                        }}
                        className="text-left font-medium"
                      >
                        {j.company}
                        {j.new_today ? (
                          <span className="ml-2 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] text-accent">
                            NEW
                          </span>
                        ) : null}
                      </button>
                      <p className="text-xs text-muted">{j.title}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <p className="tabular-nums">{money(j.est_annual_cad)}/yr</p>
                      <p className="text-xs text-muted tabular-nums">
                        ~${j.est_hourly_cad.toFixed(2)}/hr <PayTag source={j.pay_source} />
                      </p>
                    </td>
                    <td className="px-3 py-2">
                      <Stars job={j} />
                    </td>
                    <td className="px-3 py-2 tabular-nums">{j.best_overall_score}</td>
                    <td className="px-3 py-2 tabular-nums">{j.fit_score}</td>
                    <td className="px-3 py-2">
                      <Flags flags={j.flags} />
                    </td>
                    <td className="px-2 py-2">
                      <ChevronDown
                        className={
                          "size-4 text-muted transition-transform " + (isOpen ? "rotate-180" : "")
                        }
                        aria-hidden="true"
                      />
                    </td>
                  </tr>
                  {isOpen ? (
                    <tr className="bg-bg">
                      <td colSpan={8} className="px-4 py-3">
                        <Details job={j} />
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <p className="bg-elevated px-4 py-6 text-center text-sm text-muted">No jobs match.</p>
        ) : null}
      </div>

      {/* Mobile cards */}
      <ul className="mt-3 flex flex-col gap-2 md:hidden">
        {rows.map((j, i) => {
          const k = keyOf(j);
          const isOpen = !!open[k];
          return (
            <li key={k} className="rounded-xl border border-line bg-elevated">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen((o) => ({ ...o, [k]: !o[k] }))}
                className="flex w-full items-start gap-3 px-3 py-3 text-left"
              >
                <span className="w-6 shrink-0 pt-0.5 text-xs tabular-nums text-faint">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-medium">
                      {j.company}
                      {j.new_today ? (
                        <span className="ml-2 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] text-accent">
                          NEW
                        </span>
                      ) : null}
                    </span>
                    <Stars job={j} />
                  </span>
                  <span className="block text-sm text-muted">{j.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="tabular-nums">{money(j.est_annual_cad)}/yr</span>
                    <span className="text-xs text-muted tabular-nums">
                      ~${j.est_hourly_cad.toFixed(2)}/hr
                    </span>
                    <PayTag source={j.pay_source} />
                    <span className="text-xs text-faint">
                      Best {j.best_overall_score} · Fit {j.fit_score}
                    </span>
                  </span>
                  {j.flags.length ? (
                    <span className="mt-1.5 block">
                      <Flags flags={j.flags} />
                    </span>
                  ) : null}
                </span>
                <ChevronDown
                  className={
                    "mt-1 size-4 shrink-0 text-muted transition-transform " +
                    (isOpen ? "rotate-180" : "")
                  }
                  aria-hidden="true"
                />
              </button>
              {isOpen ? (
                <div className="border-t border-line px-3 py-3">
                  <Details job={j} />
                </div>
              ) : null}
            </li>
          );
        })}
        {rows.length === 0 ? (
          <li className="rounded-xl border border-line bg-elevated px-4 py-6 text-center text-sm text-muted">
            No jobs match.
          </li>
        ) : null}
      </ul>
    </section>
  );
}

function SortTh({
  label,
  k,
  sort,
  setSort,
}: {
  label: string;
  k: SortKey;
  sort: SortKey;
  setSort: (k: SortKey) => void;
}) {
  const on = sort === k;
  return (
    <th
      className="px-3 py-2 font-medium"
      aria-sort={on ? (k === "company" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => setSort(k)}
        className={"inline-flex items-center gap-1 " + (on ? "text-accent" : "hover:text-fg")}
      >
        {label}
        {on ? <span aria-hidden="true">{k === "company" ? "▲" : "▼"}</span> : null}
      </button>
    </th>
  );
}

function Details({ job }: { job: SarahJob }) {
  return (
    <div className="grid gap-3 text-sm md:grid-cols-2">
      <div>
        <p className="text-xs font-medium text-muted">Pay breakdown</p>
        <p className="mt-0.5">{job.pay_display}</p>
        <p className="mt-0.5 text-muted">
          Estimated {money(job.est_annual_cad)}/yr · ~${job.est_hourly_cad.toFixed(2)}/hr ·{" "}
          {job.pay_source === "Posted" ? "Posted by employer" : "Market estimate"}
        </p>
      </div>
      <div>
        <p className="text-xs font-medium text-muted">Education</p>
        <p className="mt-0.5">{job.education_note || "Not mentioned"}</p>
      </div>
      <div>
        <p className="text-xs font-medium text-muted">Company rating</p>
        {job.rating == null ? (
          <p className="mt-0.5 text-muted">
            No rating{job.rating_note ? " — " + job.rating_note : ""}
          </p>
        ) : (
          <p className="mt-0.5">
            {job.rating_url ? (
              <a
                href={job.rating_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline"
              >
                {job.rating_display}
              </a>
            ) : (
              job.rating_display
            )}
            {job.rating_note ? <span className="text-muted"> — {job.rating_note}</span> : null}
          </p>
        )}
        {job.review_pros ? (
          <p className="mt-1">
            <span className="text-emerald-300">Pros:</span> {job.review_pros}
          </p>
        ) : null}
        {job.review_cons ? (
          <p className="mt-1">
            <span className="text-red-300">Cons:</span> {job.review_cons}
          </p>
        ) : null}
      </div>
      <div>
        <p className="text-xs font-medium text-muted">Fit &amp; notes</p>
        <p className="mt-0.5">{job.fit_note || "—"}</p>
        <p className="mt-1 text-muted">
          {job.employment_type || "Employment type not listed"} · {job.region} · via {job.source} ·
          list #{job.orig_num}
        </p>
        {job.location_restriction ? (
          <p className="mt-1">
            <span className="text-xs font-medium text-muted">Location note: </span>
            {job.location_restriction}
          </p>
        ) : null}
      </div>
      <div className="md:col-span-2">
        <ApplyLink url={job.apply_url} />
      </div>
    </div>
  );
}
