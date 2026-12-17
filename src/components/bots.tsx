import { BOT_AS_OF, HOUSING, JOB_REPLIES, JOB_REPLY_LOG, JOBS, PLACES, industryChart, jobsByIndustry, rentChart, type Place } from "@/data/bot-log";
import { Briefcase, Building2, Lock, MessageSquare, Reply } from "lucide-react";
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
        <button type="button" onClick={onLock} aria-label="Lock" className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-subtle">
          <Lock className="size-5" />
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6 pb-16">
        <p className="text-sm text-muted">{BOT_AS_OF}. Intersections and rents. No house numbers, names, or contact details.</p>

        <section className="grid grid-cols-2 gap-3">
          <Stat icon={Building2} label="Places messaged" value={HOUSING.looked} />
          <Stat icon={MessageSquare} label="Messages sent" value={HOUSING.sent} />
          <Stat icon={Reply} label="Replies received" value={HOUSING.replies} />
          <Stat icon={Briefcase} label="Job applications" value={JOBS.length} />
        </section>

        <section className="grid grid-cols-3 gap-3 text-center">
          <Mini label="Open threads" value={HOUSING.threads} />
          <Mini label="Still waiting" value={HOUSING.waiting} />
          <Mini label="Job replies" value={JOB_REPLIES} />
        </section>

        {JOB_REPLY_LOG.length ? (
          <section>
            <h2 className="font-display text-xl">Job replies</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {JOB_REPLY_LOG.map((reply) => (
                <li key={reply.company + reply.at} className="rounded-xl border border-line bg-elevated px-4 py-3">
                  <p className="font-medium">{reply.company}</p>
                  <p className="text-xs text-muted">{reply.at}</p>
                  <p className="mt-2 text-sm leading-snug">{reply.text}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="rounded-xl border border-line bg-elevated p-4">
          <h2 className="font-display text-xl">Rent per month</h2>
          <p className="mt-1 text-sm text-muted">What each place asked. Extras like utilities or parking are on the card.</p>
          <div className="mt-3" style={{ height: rents.length * 28 + 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rents} layout="vertical" margin={{ top: 0, right: 12, left: 4, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={108} tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip {...tip} formatter={(value) => [`$${value} / mo`, "Rent"]} />
                <Bar dataKey="rent" name="Rent" fill="var(--color-accent)" radius={[0, 8, 8, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl">Each place</h2>
          <p className="mt-1 text-sm text-muted">All details and conversations are shown below. Just scroll.</p>
          <ul className="mt-4 flex flex-col gap-3">
            {PLACES.map((place) => (
              <PlaceCard key={place.id} place={place} />
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-line bg-elevated p-4">
          <h2 className="font-display text-xl">Jobs by industry</h2>
          <p className="mt-1 text-sm text-muted">{JOBS.length} applications. {JOB_REPLIES} replies from employers.</p>
          <div className="mt-3" style={{ height: industries.length * 36 + 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={industries} layout="vertical" margin={{ top: 0, right: 12, left: 4, bottom: 0 }}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={118} tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip {...tip} />
                <Bar dataKey="count" name="Applications" fill="var(--color-accent)" radius={[0, 8, 8, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl">Each application</h2>
          <div className="mt-4 flex flex-col gap-6">
            {groups.map((group) => (
              <div key={group.name}>
                <h3 className="flex items-baseline justify-between gap-3 text-sm font-medium tracking-wide text-muted">
                  <span>{group.name}</span>
                  <span className="tabular-nums text-fg">{group.jobs.length}</span>
                </h3>
                <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-elevated">
                  {group.jobs.map((job) => (
                    <li key={job.company} className="flex items-start justify-between gap-3 px-4 py-3">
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
              <li key={feature} className="leading-snug">• {feature}</li>
            ))}
          </ul>
        </section>
      </main>
    </div>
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
        <span className={"rounded-full px-2 py-1 text-xs " + (replies ? "bg-accent text-accent-fg" : "bg-subtle text-muted")}>
          {replies ? `${replies} replied` : "Waiting"}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line px-4 py-3 text-sm">
        <Fact label="Size" value={place.sqftFrom === "ad" ? `${place.sqft} sq ft` : `~${place.sqft} sq ft est.`} />
        <Fact label="Sent" value={`${place.sent} message${place.sent === 1 ? "" : "s"}`} />
        <Fact label="When" value={place.sentAt} />
        <Fact label="Where" value={place.via} />
        <Fact label="Bath" value={place.bath} />
        <Fact label="Parking" value={place.parking} />
        <div className="col-span-2 text-muted">{place.km}</div>
      </dl>
      <div className="flex flex-col gap-2 border-t border-line bg-bg px-4 py-3">
        <p className="text-xs font-medium tracking-wide text-muted">{place.messages.length} in this thread</p>
        {place.messages.map((turn, index) => (
          <div key={index} className={"max-w-[95%] rounded-2xl px-3 py-2 text-sm " + (turn.who === "you" ? "self-end bg-accent text-accent-fg" : "self-start border border-line bg-elevated")}>
            <p className="text-xs opacity-70">{turn.who === "you" ? "You" : "Them"} · {turn.at}</p>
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
