import {
  APARTMENT_RECORDS,
  APARTMENT_TIMELINE,
  BOT_AS_OF,
  EXTRA_JOB,
  HOUSING,
  INDUSTRY_COUNTS,
  JOB_REPLY_ENTRIES,
  JOB_ROWS,
  JOB_SPICE_PROMPT,
  JOB_TOTALS,
  JOBS,
  PLATFORM_COUNTS,
  PLACES,
  QUEUED_JOBS,
  REGION_COUNTS,
  SKIPPED_JOBS,
  TIMELINE,
  industryChart,
  jobsByIndustry,
  rentChart,
  type Count,
  type JobRow,
  type Place,
} from "@/data/bot-log";
import { Briefcase, Building2, Check, Copy, Lock, MessageSquare, Reply } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const tip = {
  cursor: { fill: "var(--color-subtle)" },
  contentStyle: {
    background: "var(--color-elevated)",
    border: "1px solid var(--color-line)",
    borderRadius: 12,
    color: "var(--color-fg)",
    fontSize: 13,
  },
  labelStyle: { color: "var(--color-fg)" },
  itemStyle: { color: "var(--color-muted)" },
};

const JOB_BOT_FEATURES = [
  "Finds jobs on LinkedIn, Indeed, and company career sites",
  "Only shows jobs within a 30–60 minute drive",
  "Applies with a custom résumé and cover letter",
  "Screenshots the confirmation and the original posting",
  "Emails full details, link, and confirmed distance",
  "Includes driving and bus/transit directions",
  "Sends possible interview questions for the position",
  "Gives company history and what the role involves",
  "Notes whether the workplace is unionized",
  "Pulls recent Glassdoor reviews (newest negative + newest 5-star)",
  "Gives a simple match score",
  "Flags listed pay and competitiveness",
  "Notes red flags (high turnover, bad reviews, closing soon)",
  "Suggests questions to ask in the interview",
  "Tracks every application and reminds when to follow up",
  "Alerts if the company emails back",
  "Avoids applying to the same company twice unless asked",
  "Summarizes benefits, hours, and schedule",
  "Tells if remote, hybrid, or on-site",
  "Keeps a running list of applications",
  "Flags roles that just went live (first 24 hours)",
  "Detects mass-hiring events and prioritizes them",
  "Identifies reposting patterns",
  "A/B tests résumé variants",
  "Tailors the résumé headline per posting",
  "Checks for duplicates within 6 months",
  "Auto-fills known portals (Workday, Taleo, iCIMS)",
  "Salary negotiation simulator",
  "Flags offer deadlines and drafts extension requests",
  "Reference prep kit",
  "Post-interview debrief prompt",
  "Scam detector",
  "Reverse-image checks on logos",
  "Burnout meter",
  "Drafts LinkedIn connection requests",
  "Referral finder for 2nd-degree connections",
  "90-day check-in reminders",
  "Exit strategy tracker",
  "Weekly digest email",
];

/** Copy text, with a hidden-textarea fallback because drew.wtf runs inside a frame where the clipboard API can be blocked. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall through */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export function Bots({ onLock }: { onLock: () => void }) {
  const industries = industryChart();
  const groups = jobsByIndustry();
  const rents = rentChart();

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur-md">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-[0.22em] text-muted">CODE 1111</p>
          <h1 className="truncate font-display text-2xl leading-tight">What the bots did</h1>
        </div>
        <button
          type="button"
          onClick={onLock}
          aria-label="Lock"
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-subtle"
        >
          <Lock className="size-5" />
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6 pb-16">
        <p className="text-sm text-muted">
          {BOT_AS_OF}. Intersections and rents. No house numbers, names, or contact details.
        </p>

        <section className="grid grid-cols-2 gap-3">
          <Stat icon={Building2} label="Places messaged" value={HOUSING.looked} />
          <Stat icon={MessageSquare} label="Messages sent" value={HOUSING.sent} />
          <Stat icon={Reply} label="Replies received" value={HOUSING.replies} />
          <Stat icon={Briefcase} label="Job applications" value={JOB_TOTALS.submitted} />
        </section>

        <section className="grid grid-cols-3 gap-3 text-center">
          <Mini label="Open threads" value={HOUSING.threads} />
          <Mini label="Still waiting" value={HOUSING.waiting} />
          <Mini label="Job reply emails" value={JOB_TOTALS.replyEmails} />
        </section>

        <section>
          <h2 className="font-display text-xl">Apartment Search: totals</h2>
          <p className="mt-1 text-sm text-muted">
            Everything the apartment search bot did from Dec 13 to Dec 19, 2026 (ET). Paused on Dec 19.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Mini label="Places messaged" value={HOUSING.looked} />
            <Mini label="Messages sent" value={HOUSING.sent} />
            <Mini label="Replies received" value={HOUSING.replies} />
            <Mini label="Places that replied" value={HOUSING.threads} />
            <Mini label="Still waiting" value={HOUSING.waiting} />
            <Mini label="Record emails sent" value={APARTMENT_RECORDS.recordEmails} />
            <Mini label="Summaries sent" value={APARTMENT_RECORDS.summaries} />
            <Mini label="Screenshot emails sent" value={APARTMENT_RECORDS.screenshotEmails} />
          </div>
          <p className="mt-3 text-sm leading-snug text-muted">
            Replies are counted per landlord message. Facebook Marketplace
            chats are not in email, so any Facebook replies would not show here.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl">Apartment Search: activity log</h2>
          <ol className="mt-3 flex flex-col gap-2">
            {APARTMENT_TIMELINE.map((entry) => (
              <li
                key={entry.at + entry.text}
                className="rounded-xl border border-line bg-elevated px-4 py-3"
              >
                <p className="text-xs font-medium text-muted">{entry.at} ET</p>
                <p className="mt-1 text-sm leading-snug">{entry.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="font-display text-xl">Job Search Spice Girl: totals</h2>
          <p className="mt-1 text-sm text-muted">
            Everything the job search bot did from Dec 13 to Dec 19, 2026 (ET).
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Mini label="Submitted (log)" value={JOB_TOTALS.submitted} />
            <Mini label="Skipped" value={JOB_TOTALS.skipped} />
            <Mini label="Still queued" value={JOB_TOTALS.queued} />
            <Mini label="Companies that replied" value={JOB_TOTALS.replyCompanies} />
            <Mini label="Tailored résumé PDFs" value={JOB_TOTALS.resumePdfs} />
            <Mini label="Cover letter PDFs" value={JOB_TOTALS.coverPdfs} />
            <Mini label="Record emails sent" value={JOB_TOTALS.recordEmails} />
            <Mini label="Daily summaries sent" value={JOB_TOTALS.summaries} />
          </div>
          <p className="mt-3 text-sm leading-snug text-muted">
            The application log has {JOB_TOTALS.submitted} submitted applications. An earlier
            version of this page also listed Vida's Vision, which is not in the log, so the total is{" "}
            {JOB_TOTALS.withExtra} if Vida's Vision is counted. Tailored résumé PDFs include
            alternate versions and résumés prepared for jobs that were skipped, queued, or not
            applied to, plus 2 sample files.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl">Job replies</h2>
          <p className="mt-1 text-sm text-muted">
            {JOB_TOTALS.replyEmails} reply emails from {JOB_TOTALS.replyCompanies} companies.
            Automatic "thank you for applying" confirmations are not counted.
          </p>
          <ul className="mt-3 flex flex-col gap-3">
            {JOB_REPLY_ENTRIES.map((reply) => (
              <li
                key={reply.company + reply.at}
                className="rounded-xl border border-line bg-elevated px-4 py-3"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium">{reply.company}</p>
                  <p className="shrink-0 text-xs text-faint">{reply.kind}</p>
                </div>
                <p className="text-xs text-muted">{reply.at} ET</p>
                <p className="mt-2 text-sm leading-snug">{reply.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <CountList title="By region" rows={REGION_COUNTS} />
          <CountList title="By platform" rows={PLATFORM_COUNTS} />
        </section>

        <section className="rounded-xl border border-line bg-elevated p-4">
          <h2 className="font-display text-xl">Jobs by industry</h2>
          <p className="mt-1 text-sm text-muted">
            {JOB_ROWS.length} logged applications, shown by detailed industry below.
          </p>
          <div className="mt-3" style={{ height: INDUSTRY_COUNTS.length * 30 + 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={INDUSTRY_COUNTS}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
              >
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={118}
                  tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip {...tip} />
                <Bar
                  dataKey="count"
                  name="Applications"
                  fill="var(--color-accent)"
                  radius={[0, 8, 8, 0]}
                  barSize={14}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl">Every application</h2>
          <p className="mt-1 text-sm text-muted">
            All {JOB_ROWS.length} submitted applications in order. Times are ET. Intersections are
            the closest major intersection where a street address or mall was known.
          </p>
          <ol className="mt-3 flex flex-col gap-3">
            {JOB_ROWS.map((job) => (
              <JobCard key={job.n ?? job.company} job={job} />
            ))}
          </ol>
          <h3 className="mt-6 text-sm font-medium tracking-wide text-muted">
            Listed before, not in the application log
          </h3>
          <ol className="mt-2 flex flex-col gap-3">
            <JobCard job={EXTRA_JOB} />
          </ol>
        </section>

        <section>
          <h2 className="font-display text-xl">Skipped</h2>
          <ol className="mt-3 flex flex-col gap-3">
            {SKIPPED_JOBS.map((job) => (
              <JobCard key={job.company} job={job} />
            ))}
          </ol>
        </section>

        <section>
          <h2 className="font-display text-xl">Still queued</h2>
          <p className="mt-1 text-sm text-muted">
            {QUEUED_JOBS.length} approved GTA-list jobs not submitted yet.
          </p>
          <ol className="mt-3 flex flex-col gap-3">
            {QUEUED_JOBS.map((job) => (
              <JobCard key={job.company + job.role} job={job} />
            ))}
          </ol>
        </section>

        <section>
          <h2 className="font-display text-xl">Activity log</h2>
          <ol className="mt-3 flex flex-col gap-2">
            {TIMELINE.map((entry) => (
              <li
                key={entry.at + entry.text}
                className="rounded-xl border border-line bg-elevated px-4 py-3"
              >
                <p className="text-xs font-medium text-muted">{entry.at} ET</p>
                <p className="mt-1 text-sm leading-snug">{entry.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <PromptBox />

        <section className="rounded-xl border border-line bg-elevated p-4">
          <h2 className="font-display text-xl">Rent per month</h2>
          <p className="mt-1 text-sm text-muted">
            What each place asked. Extras like utilities or parking are on the card.
          </p>
          <div className="mt-3" style={{ height: rents.length * 28 + 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rents}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip {...tip} formatter={(value) => [`$${value} / mo`, "Rent"]} />
                <Bar
                  dataKey="rent"
                  name="Rent"
                  fill="var(--color-accent)"
                  radius={[0, 8, 8, 0]}
                  barSize={14}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl">Each place</h2>
          <p className="mt-1 text-sm text-muted">
            All details and conversations are shown below. Just scroll.
          </p>
          <ul className="mt-4 flex flex-col gap-3">
            {PLACES.map((place) => (
              <PlaceCard key={place.id} place={place} />
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-line bg-elevated p-4">
          <h2 className="font-display text-xl">Applications by industry group</h2>
          <p className="mt-1 text-sm text-muted">{JOBS.length} entries, including Vida's Vision.</p>
          <div className="mt-3" style={{ height: industries.length * 36 + 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={industries}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
              >
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={118}
                  tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip {...tip} />
                <Bar
                  dataKey="count"
                  name="Applications"
                  fill="var(--color-accent)"
                  radius={[0, 8, 8, 0]}
                  barSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl">Each application, by industry group</h2>
          <div className="mt-4 flex flex-col gap-6">
            {groups.map((group) => (
              <div key={group.name}>
                <h3 className="flex items-baseline justify-between gap-3 text-sm font-medium tracking-wide text-muted">
                  <span>{group.name}</span>
                  <span className="tabular-nums text-fg">{group.jobs.length}</span>
                </h3>
                <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-elevated">
                  {group.jobs.map((job) => (
                    <li
                      key={job.company}
                      className="flex items-start justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">{job.company}</p>
                        <p className="text-sm text-muted">{job.role}</p>
                      </div>
                      <p className="shrink-0 text-right text-xs text-faint">{job.industry}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl">Job bot capabilities</h2>
          <p className="mt-1 text-sm text-muted">What the job search bot can do.</p>
          <ul className="mt-3 flex flex-col gap-1 text-sm">
            {JOB_BOT_FEATURES.map((feature) => (
              <li key={feature} className="leading-snug">
                • {feature}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

function PromptBox() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    const ok = await copyText(JOB_SPICE_PROMPT);
    setState(ok ? "copied" : "failed");
    window.setTimeout(() => setState("idle"), 2500);
  }
  return (
    <section className="rounded-xl border border-line bg-elevated p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl">Bring Job Search Spice Girl Back to Life</h2>
          <p className="mt-1 text-sm text-muted">
            Copy this prompt into a fresh bot, then fill in the [placeholders].
          </p>
        </div>
        <button
          type="button"
          onClick={copy}
          className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-accent-fg"
        >
          {state === "copied" ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {state === "copied" ? "Copied!" : state === "failed" ? "Copy failed" : "Copy Prompt"}
        </button>
      </div>
      <pre className="mt-3 max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-bg p-3 font-mono text-xs leading-relaxed text-fg">
        {JOB_SPICE_PROMPT}
      </pre>
    </section>
  );
}

function CountList({ title, rows }: { title: string; rows: Count[] }) {
  return (
    <div className="rounded-xl border border-line bg-elevated p-4">
      <h3 className="font-display text-lg">{title}</h3>
      <ul className="mt-2 divide-y divide-line text-sm">
        {rows.map((row) => (
          <li key={row.name} className="flex items-baseline justify-between gap-3 py-1.5">
            <span>{row.name}</span>
            <span className="tabular-nums text-muted">{row.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function JobCard({ job }: { job: JobRow }) {
  return (
    <li className="rounded-xl border border-line bg-elevated px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">
            {job.n ? `${job.n}. ` : ""}
            {job.company}
          </p>
          <p className="text-sm text-muted">{job.role}</p>
        </div>
        <span className="shrink-0 rounded-full bg-subtle px-2 py-1 text-xs text-muted">
          {job.region}
        </span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        <Fact label="City / region" value={job.city} />
        <Fact label="Closest major intersection" value={job.intersection} />
        <Fact label="Pay" value={job.pay} />
        <Fact label="Platform" value={job.platform} />
        <Fact label="Industry" value={job.industry} />
        <Fact label="Submitted" value={job.submitted} />
        <div className="col-span-2">
          <Fact label="Status / notes" value={job.status} />
        </div>
      </dl>
    </li>
  );
}

function PlaceCard({ place }: { place: Place }) {
  const replies = place.messages.filter((turn) => turn.who === "them").length;
  return (
    <li className="overflow-hidden rounded-xl border border-line bg-elevated">
      <div className="flex w-full items-start gap-3 px-4 py-3 text-left">
        <div className="min-w-0 flex-1">
          <p className="font-medium">{place.intersection}</p>
          <p className="text-sm text-muted">{place.kind}</p>
          <p className="mt-1 text-sm tabular-nums">
            {place.rent}
            <span className="text-muted"> / month</span>
          </p>
        </div>
        <span
          className={
            "rounded-full px-2 py-1 text-xs " +
            (replies ? "bg-accent text-accent-fg" : "bg-subtle text-muted")
          }
        >
          {replies ? `${replies} replied` : "Waiting"}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line px-4 py-3 text-sm">
        <Fact
          label="Size"
          value={place.sqftFrom === "ad" ? `${place.sqft} sq ft` : `~${place.sqft} sq ft est.`}
        />
        <Fact label="Sent" value={`${place.sent} message${place.sent === 1 ? "" : "s"}`} />
        <Fact label="When" value={place.sentAt} />
        <Fact label="Where" value={place.via} />
        <Fact label="Bath" value={place.bath} />
        <Fact label="Parking" value={place.parking} />
        <div className="col-span-2 text-muted">{place.km}</div>
      </dl>
      <div className="flex flex-col gap-2 border-t border-line bg-bg px-4 py-3">
        <p className="text-xs font-medium tracking-wide text-muted">
          {place.messages.length} in this thread
        </p>
        {place.messages.map((turn, index) => (
          <div
            key={index}
            className={
              "max-w-[95%] rounded-2xl px-3 py-2 text-sm " +
              (turn.who === "you"
                ? "self-end bg-accent text-accent-fg"
                : "self-start border border-line bg-elevated")
            }
          >
            <p className="text-xs opacity-70">
              {turn.who === "you" ? "You" : "Them"} · {turn.at}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{turn.text}</p>
          </div>
        ))}
      </div>
    </li>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-faint">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-elevated px-2 py-3">
      <p className="font-display text-2xl tabular-nums leading-none">{value}</p>
      <p className="mt-1 text-xs text-muted">{label}</p>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Building2;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-line bg-elevated px-4 py-3">
      <Icon className="size-4 text-accent" aria-hidden="true" />
      <p className="mt-2 font-display text-3xl tabular-nums leading-none">{value}</p>
      <p className="mt-2 text-sm leading-snug text-muted">{label}</p>
    </div>
  );
}
