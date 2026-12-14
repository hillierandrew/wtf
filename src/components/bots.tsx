import { BOT_AS_OF, HOUSING, JOB_REPLIES, JOBS, industryChart, jobsByIndustry } from "@/data/bot-log";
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

const totals = [
  { name: "Apartments", value: HOUSING.looked },
  { name: "Messages", value: HOUSING.sent },
  { name: "Replies", value: HOUSING.replies },
  { name: "Jobs", value: JOBS.length },
];

export function Bots({ onLock }: { onLock: () => void }) {
  const industries = industryChart();
  const groups = jobsByIndustry();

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
          {BOT_AS_OF}. Counts and employers only. No names, streets, or contact details.
        </p>

        <section className="grid grid-cols-2 gap-3">
          <Stat icon={Building2} label="Apartments looked at" value={HOUSING.looked} />
          <Stat icon={MessageSquare} label="Messages sent" value={HOUSING.sent} />
          <Stat icon={Reply} label="Replies received" value={HOUSING.replies} />
          <Stat icon={Briefcase} label="Job applications" value={JOBS.length} />
        </section>

        <section className="rounded-xl border border-line bg-elevated p-4">
          <h2 className="font-display text-xl">At a glance</h2>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={totals} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--color-faint)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip {...tip} />
                <Bar dataKey="value" name="Total" fill="var(--color-accent)" radius={[8, 8, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-elevated p-4">
          <h2 className="font-display text-xl">Apartments</h2>
          <p className="mt-1 text-sm text-muted">
            {HOUSING.looked} listings opened, {HOUSING.sent} messages sent, {HOUSING.replies} replies back.
            Employer replies on the job side: {JOB_REPLIES}.
          </p>
          <div className="mt-3 h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={HOUSING.kinds} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--color-faint)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip {...tip} />
                <Bar dataKey="count" name="Listings" fill="var(--color-danger)" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-elevated p-4">
          <h2 className="font-display text-xl">Jobs by industry</h2>
          <p className="mt-1 text-sm text-muted">{JOBS.length} applications, one at a time.</p>
          <div className="mt-3" style={{ height: industries.length * 36 + 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={industries} layout="vertical" margin={{ top: 0, right: 12, left: 4, bottom: 0 }}>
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
                <Bar dataKey="count" name="Applications" fill="var(--color-accent)" radius={[0, 8, 8, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl">Each application</h2>
          <p className="mt-1 text-sm text-muted">Company, role, and industry. Nothing else.</p>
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
      </main>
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
