/** Public cut of the Dec 13–14 bot log. Counts and employers only — no names, streets, or contact details. */

export type JobSingle = {
  company: string;
  role: string;
  industry: string;
};

export const BOT_AS_OF = "Dec 13–14, 2026";

export const HOUSING = {
  looked: 12,
  sent: 12,
  replies: 3,
  kinds: [
    { name: "Private room", count: 5 },
    { name: "Basement", count: 5 },
    { name: "Studio", count: 2 },
  ],
};

/** One row per application the job bot actually submitted. */
export const JOBS: JobSingle[] = [
  { company: "Josef Gas", role: "Inside sales", industry: "Industrial supply" },
  { company: "Optima Communications", role: "Inbound support", industry: "Contact centre" },
  { company: "Global Trade & Distribution", role: "E-commerce support", industry: "Wholesale" },
  { company: "Neptune Technology Group", role: "Contact centre", industry: "Water technology" },
  { company: "Cellular Planet", role: "Wireless sales", industry: "Wireless retail" },
  { company: "Techspirit", role: "Sales associate", industry: "Retail" },
  { company: "Vida Performance Group", role: "Customer sales", industry: "Contact centre" },
  { company: "RBC", role: "Client advisor", industry: "Banking" },
  { company: "Money Mart", role: "Financial services", industry: "Consumer lending" },
  { company: "ATB Financial", role: "Everyday banking", industry: "Banking" },
  { company: "Dr Phone Fix", role: "Sales clerk", industry: "Phone retail" },
  { company: "Staples", role: "Wireless sales", industry: "Wireless retail" },
  { company: "London Drugs", role: "Tech specialist", industry: "Retail" },
  { company: "BMO", role: "Customer service", industry: "Banking" },
  { company: "WirelessWave", role: "Sales associate", industry: "Wireless retail" },
  { company: "Fincentify", role: "Customer support", industry: "Fintech" },
  { company: "Cozey", role: "Customer happiness", industry: "Home goods" },
  { company: "UniFirst", role: "Customer service", industry: "Uniform services" },
  { company: "Rogers", role: "Sales associate", industry: "Wireless retail" },
  { company: "DUCA", role: "Member connect", industry: "Banking" },
  { company: "Bell", role: "Sales consultant", industry: "Wireless retail" },
  { company: "CRH", role: "Customer service", industry: "Building materials" },
  { company: "LendDirect", role: "Financial services", industry: "Consumer lending" },
  { company: "WOW Mobile", role: "Sales associate", industry: "Wireless retail" },
  { company: "FirstOntario", role: "Member experience", industry: "Banking" },
];

export const JOB_REPLIES = 0;

const GROUPS: Record<string, string> = {
  "Wireless retail": "Wireless retail",
  "Phone retail": "Wireless retail",
  Banking: "Banking",
  "Consumer lending": "Lending & fintech",
  Fintech: "Lending & fintech",
  Retail: "Shops & home",
  "Home goods": "Shops & home",
  "Contact centre": "Contact centre",
  "Industrial supply": "Supply & trades",
  Wholesale: "Supply & trades",
  "Water technology": "Supply & trades",
  "Uniform services": "Supply & trades",
  "Building materials": "Supply & trades",
};

export function industryChart() {
  const counts = new Map<string, number>();
  for (const job of JOBS) {
    const name = GROUPS[job.industry] ?? job.industry;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function jobsByIndustry() {
  const order = industryChart().map((row) => row.name);
  return order.map((group) => ({
    name: group,
    jobs: JOBS.filter((job) => (GROUPS[job.industry] ?? job.industry) === group),
  }));
}
