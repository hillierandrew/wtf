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
  REPLY_TRACKER,
  REPLY_TRACKER_COMPANIES,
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
  type ReplyStatus,
  type TrackedReply,
} from "@/data/bot-log";
import { SARAH_STATS } from "@/data/sarah-jobs";
import { SarahJourney } from "@/components/sarah-journey";
import { AndrewOptions } from "@/components/andrew-options";
import { ANDREW_OPTIONS_STATS } from "@/data/andrew-jobs";
import "@/components/bots-contrast.css";
import {
  Briefcase,
  Building2,
  Check,
  Copy,
  Lock,
  MessageSquare,
  Reply,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";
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
  const [view, setView] = useState<View>("combined");

  return (
    <div className="bots-1111 min-h-dvh bg-bg text-fg">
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

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 pb-16">
        <CombinedBanner />

        <ViewTabs view={view} onChange={setView} />

        {view !== "andrew" ? <SarahJourney /> : null}

        {view !== "sarah" ? (
          <div className="flex flex-col gap-8">
            {view === "combined" ? (
              <h2 className="border-t border-line pt-6 font-display text-2xl">
                Andrew's job search &amp; apartment hunt
              </h2>
            ) : null}
            <p className="text-sm text-muted">
              {BOT_AS_OF}. Intersections and rents. No house numbers, names, or contact details.
            </p>

            <AndrewOptions />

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
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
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
                version of this page also listed Vida's Vision, which is not in the log, so the
                total is {JOB_TOTALS.withExtra} if Vida's Vision is counted. Tailored résumé PDFs
                include alternate versions and résumés prepared for jobs that were skipped, queued,
                or not applied to, plus 2 sample files.
              </p>
            </section>

            <ReplyTracker />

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

            <ApplicationTable />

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
                All {JOB_ROWS.length} submitted applications in order. Times are ET. Intersections
                are the closest major intersection where a street address or mall was known.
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
              <p className="mt-1 text-sm text-muted">
                {JOBS.length} entries, including Vida's Vision.
              </p>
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
          </div>
        ) : null}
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

type View = "combined" | "andrew" | "sarah";

const VIEWS: { key: View; label: string }[] = [
  { key: "combined", label: "Combined" },
  { key: "andrew", label: "Andrew" },
  { key: "sarah", label: "Sarah" },
];

function CombinedBanner() {
  const pdfs =
    JOB_TOTALS.resumePdfs + JOB_TOTALS.coverPdfs + SARAH_STATS.resumePdfs + SARAH_STATS.coverPdfs;
  const items = [
    { label: "Applications submitted for Andrew", value: JOB_TOTALS.submitted },
    { label: "Active job options for Andrew (find-only)", value: ANDREW_OPTIONS_STATS.total },
    { label: "Active remote jobs for Sarah B.", value: SARAH_STATS.active },
    { label: "Tailored résumés & cover letters", value: pdfs },
    { label: "Employer replies (Andrew)", value: REPLY_TRACKER.length },
  ];
  return (
    <section
      aria-label="Combined bot totals"
      className="rounded-2xl border border-accent/50 bg-elevated p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg">Combined bot totals</h2>
        <p className="text-xs text-faint">Updated Dec 20, 2026 (ET)</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="rounded-xl bg-subtle px-3 py-3">
            <p className="font-display text-3xl tabular-nums leading-none text-accent">
              {item.value}
            </p>
            <p className="mt-1 text-xs leading-snug text-muted">{item.label}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-snug text-faint">
        Tailored PDFs = Andrew's {JOB_TOTALS.resumePdfs} résumés + {JOB_TOTALS.coverPdfs} cover
        letters, plus Sarah B.'s {SARAH_STATS.resumePdfs} résumés + {SARAH_STATS.coverPdfs} cover
        letters. Employer replies = {REPLY_TRACKER.length} reply emails from{" "}
        {REPLY_TRACKER_COMPANIES} companies, including BMO on Dec 22 and Cozey on Dec 20.
      </p>
    </section>
  );
}

function ViewTabs({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Dashboard view"
      className="sticky top-[68px] z-[5] grid grid-cols-3 gap-1 rounded-full border border-line bg-bg/90 p-1 backdrop-blur-md"
    >
      {VIEWS.map((v) => {
        const on = view === v.key;
        return (
          <button
            key={v.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => {
              onChange(v.key);
              window.scrollTo({ top: 0 });
            }}
            className={
              "h-10 rounded-full text-sm font-medium transition-colors " +
              (on ? "bg-accent text-accent-fg" : "text-muted hover:bg-subtle hover:text-fg")
            }
          >
            {v.label}
          </button>
        );
      })}
    </div>
  );
}

const STATUS_STYLE: Record<ReplyStatus, string> = {
  "Action Needed": "border-amber-400/70 bg-amber-400/10 text-amber-300",
  "Deadline Passed": "border-line bg-subtle text-muted",
  Caution: "border-red-400/70 bg-red-400/10 text-red-300",
  Info: "border-accent/60 bg-accent/10 text-accent",
};

function StatusPill({ status }: { status: ReplyStatus }) {
  return (
    <span
      className={
        "shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium " + STATUS_STYLE[status]
      }
    >
      {status}
    </span>
  );
}

function ReplyTracker() {
  const counts = REPLY_TRACKER.reduce<Record<string, number>>((acc, r) => {
    acc[r.status] = (acc[r.status] ?? 0) + 1;
    return acc;
  }, {});
  return (
    <section>
      <h2 className="font-display text-xl">Employer replies &amp; next steps</h2>
      <p className="mt-1 text-sm text-muted">
        {REPLY_TRACKER.length} reply emails from {REPLY_TRACKER_COMPANIES} companies, newest first.
        Times are ET.
      </p>
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        {(["Action Needed", "Deadline Passed", "Caution"] as ReplyStatus[]).map((s) => (
          <span key={s} className="inline-flex items-center gap-1 text-muted">
            <StatusPill status={s} /> {counts[s] ?? 0}
          </span>
        ))}
      </div>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {REPLY_TRACKER.map((reply: TrackedReply) => (
          <li
            key={reply.company + reply.at}
            className="rounded-xl border border-line bg-elevated px-4 py-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{reply.company}</p>
                <p className="text-sm text-muted">
                  {reply.role} · {reply.pay}
                </p>
              </div>
              <StatusPill status={reply.status} />
            </div>
            <p className="mt-1 text-xs text-faint">
              {reply.at} ET · {reply.kind}
            </p>
            <p className="mt-2 text-sm leading-snug">{reply.text}</p>
            <p className="mt-2 text-sm leading-snug">
              <span className="text-xs font-medium text-muted">Next: </span>
              {reply.next}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

type AppSort = "date" | "company" | "pay" | "status" | "region";

const APP_SORTS: { key: AppSort; label: string }[] = [
  { key: "date", label: "Date" },
  { key: "company", label: "Company" },
  { key: "pay", label: "Pay" },
  { key: "status", label: "Status" },
  { key: "region", label: "Region" },
];

/** Rough annual CAD value from a pay string, for sorting only. "Not listed" sorts last. */
function payValue(pay: string): number {
  const nums = [...pay.matchAll(/\$?([\d,]+(?:\.\d+)?)/g)].map((m) =>
    Number(m[1].replace(/,/g, "")),
  );
  if (!nums.length || !/\$/.test(pay)) return -1;
  const top = Math.max(...nums);
  return /\/\s*h|hour/i.test(pay) ? top * 2080 : top;
}

function dateValue(job: JobRow): number {
  return job.n ?? 0;
}

function ApplicationTable() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<AppSort>("date");
  const [desc, setDesc] = useState(false);
  const [region, setRegion] = useState<string>("All");

  const all = useMemo(() => [...JOB_ROWS, EXTRA_JOB], []);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = all.filter((j) => {
      if (region !== "All" && j.region !== region) return false;
      if (!q) return true;
      return [
        j.company,
        j.role,
        j.city,
        j.intersection,
        j.pay,
        j.platform,
        j.status,
        j.industry,
        j.submitted,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    const cmp = (a: JobRow, b: JobRow) => {
      switch (sort) {
        case "company":
          return a.company.localeCompare(b.company);
        case "pay":
          return payValue(a.pay) - payValue(b.pay);
        case "status":
          return a.status.localeCompare(b.status);
        case "region":
          return a.region.localeCompare(b.region) || dateValue(a) - dateValue(b);
        default:
          return dateValue(a) - dateValue(b);
      }
    };
    list.sort((a, b) => (desc ? -cmp(a, b) : cmp(a, b)));
    return list;
  }, [all, query, sort, desc, region]);

  function pick(key: AppSort) {
    if (key === sort) setDesc((d) => !d);
    else {
      setSort(key);
      setDesc(key === "pay");
    }
  }

  return (
    <section>
      <h2 className="font-display text-xl">Application table (sortable &amp; searchable)</h2>
      <p className="mt-1 text-sm text-muted">
        The {JOB_ROWS.length} logged applications plus Vida's Vision. Tap a column or sort button to
        change the order. The full cards with intersections are below.
      </p>
      <div className="mt-3 flex flex-col gap-2">
        <label className="relative block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company, role, city, status…"
            aria-label="Search Andrew's applications"
            className="h-11 w-full rounded-xl border border-line bg-elevated pl-9 pr-3 text-sm text-fg placeholder:text-faint"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {["All", "GTA", "Alberta", "Remote"].map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={region === r}
              onClick={() => setRegion(r)}
              className={
                "rounded-full border px-3 py-1 text-xs " +
                (region === r ? "border-accent bg-accent text-accent-fg" : "border-line text-muted")
              }
            >
              {r}
            </button>
          ))}
          <span className="ml-2 text-xs text-muted">Sort:</span>
          {APP_SORTS.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={sort === s.key}
              onClick={() => pick(s.key)}
              className={
                "rounded-lg border px-2.5 py-1 text-xs " +
                (sort === s.key ? "border-accent text-accent" : "border-line text-muted")
              }
            >
              {s.label}
              {sort === s.key ? (desc ? " ▼" : " ▲") : ""}
            </button>
          ))}
        </div>
        <p className="text-xs text-faint" aria-live="polite">
          Showing {rows.length} of {all.length}
        </p>
      </div>
      <div className="mt-2 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-subtle text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              {(
                [
                  ["company", "Company / role"],
                  ["date", "Submitted"],
                  ["pay", "Pay"],
                  ["region", "Region"],
                  ["status", "Status"],
                ] as [AppSort, string][]
              ).map(([k, label]) => (
                <th key={k} className="px-3 py-2 font-medium">
                  <button
                    type="button"
                    onClick={() => pick(k)}
                    className={sort === k ? "text-accent" : "hover:text-fg"}
                  >
                    {label}
                    {sort === k ? (desc ? " ▼" : " ▲") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((j) => (
              <tr key={(j.n ?? "x") + j.company} className="bg-elevated align-top">
                <td className="px-3 py-2 tabular-nums text-faint">{j.n ?? "—"}</td>
                <td className="px-3 py-2">
                  <p className="font-medium">{j.company}</p>
                  <p className="text-xs text-muted">{j.role}</p>
                  <p className="text-xs text-faint">{j.intersection}</p>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-xs">{j.submitted}</td>
                <td className="whitespace-nowrap px-3 py-2">{j.pay}</td>
                <td className="px-3 py-2">
                  {j.region}
                  <p className="text-xs text-faint">{j.city}</p>
                </td>
                <td className="px-3 py-2 text-xs">{j.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <p className="bg-elevated px-4 py-6 text-center text-sm text-muted">
            No applications match.
          </p>
        ) : null}
      </div>
    </section>
  );
}
