/** Public cut of the Dec 13–14 rental and job log.
 *  Intersections and rents only. No house numbers, names, phones, or email. */

export type JobSingle = {
  company: string;
  role: string;
  industry: string;
};

export type Turn = {
  who: "you" | "them";
  at: string;
  text: string;
};

export type Place = {
  id: string;
  intersection: string;
  kind: string;
  rent: string;
  perMonth: number;
  sqft: number;
  sqftFrom: "ad" | "estimate";
  km: string;
  bath: string;
  parking: string;
  via: string;
  sentAt: string;
  sent: number;
  messages: Turn[];
};

export const BOT_AS_OF = "Updated Dec 14, 2026, 7:01 PM";

const INTRO =
  "Hi, my name is Andrew. Is this still available? I work nearby at Mavis and Burnhamthorpe and I'm looking for a long-term place, ideally moving in January 1 or sometime in January. I can have first and last month's rent ready. Does it come with a parking spot? I'd like to book a viewing.";

const SHORT =
  "Hi, is this room still available? I work nearby at Mavis and Burnhamthorpe and I'd like to book a viewing. Does it come with a parking spot?";

export const PLACES: Place[] = [
  {
    id: "creditview-room",
    intersection: "Creditview",
    kind: "Furnished room, 2nd floor",
    rent: "$1,050",
    perMonth: 1050,
    sqft: 130,
    sqftFrom: "estimate",
    km: "0.3 km from Mavis & Burnhamthorpe",
    bath: "Shared",
    parking: "Not in the ad",
    via: "Kijiji",
    sentAt: "Dec 13, 8:06 PM",
    sent: 1,
    messages: [{ who: "you", at: "Dec 13, 8:06 PM", text: SHORT + " Asked about a viewing and parking." }],
  },
  {
    id: "sq1-basement",
    intersection: "Near Square One",
    kind: "Furnished basement suite",
    rent: "$950, all in",
    perMonth: 950,
    sqft: 450,
    sqftFrom: "estimate",
    km: "0.7 km from Mavis & Burnhamthorpe",
    bath: "Private",
    parking: "Driveway, confirmed",
    via: "Kijiji",
    sentAt: "Dec 13, 9:02 PM",
    sent: 2,
    messages: [
      { who: "you", at: "Dec 13, 9:02 PM", text: SHORT },
      { who: "them", at: "Dec 13, 10:02 PM", text: "Yes, it comes with a parking spot. I will be able to show you the place at 4 PM tomorrow." },
      { who: "you", at: "Dec 13, 10:46 PM", text: "I can't make 4 PM tomorrow because of work. Friday, December 18 or Saturday, December 19 around 7 PM works." },
      { who: "them", at: "Dec 14, 3:20 PM", text: "We can do this Fri 18th Dec at 7:30 PM. Does that work for you?" },
    ],
  },
  {
    id: "erindale-utm",
    intersection: "Erindale / UTM",
    kind: "Basement suite",
    rent: "$1,000",
    perMonth: 1000,
    sqft: 500,
    sqftFrom: "estimate",
    km: "1.9 km from Mavis & Burnhamthorpe",
    bath: "Private",
    parking: "Included",
    via: "Facebook",
    sentAt: "Dec 13, 9:02 PM",
    sent: 1,
    messages: [{ who: "you", at: "Dec 13, 9:02 PM", text: "Earlier intro. The exact wording wasn't saved. No reply yet." }],
  },
  {
    id: "eglinton-creditview",
    intersection: "Eglinton & Creditview",
    kind: "Master room",
    rent: "$970, utilities in",
    perMonth: 970,
    sqft: 160,
    sqftFrom: "estimate",
    km: "2.9 km from Mavis & Burnhamthorpe",
    bath: "Private",
    parking: "Ask. A second ad lists none",
    via: "Text",
    sentAt: "Dec 13, 11:30 PM",
    sent: 1,
    messages: [{ who: "you", at: "Dec 13, 11:30 PM", text: "You sent this text yourself. The exact wording wasn't saved." }],
  },
  {
    id: "erindale-suite",
    intersection: "Erindale",
    kind: "Furnished basement suite",
    rent: "$850, all in",
    perMonth: 850,
    sqft: 450,
    sqftFrom: "estimate",
    km: "2.2 km from Mavis & Burnhamthorpe",
    bath: "Private 3-piece",
    parking: "Not in the ad",
    via: "Kijiji",
    sentAt: "Dec 13, 11:39 PM",
    sent: 1,
    messages: [{ who: "you", at: "Dec 13, 11:39 PM", text: INTRO }],
  },
  {
    id: "mavis-room",
    intersection: "Near Mavis",
    kind: "Furnished room, private ensuite",
    rent: "$1,100, utilities in",
    perMonth: 1100,
    sqft: 140,
    sqftFrom: "estimate",
    km: "1.8 km from Mavis & Burnhamthorpe",
    bath: "Private ensuite",
    parking: "1 spot included",
    via: "Kijiji",
    sentAt: "Dec 13, 11:55 PM",
    sent: 1,
    messages: [{ who: "you", at: "Dec 13, 11:55 PM", text: INTRO }],
  },
  {
    id: "hurontario-studio",
    intersection: "Hurontario",
    kind: "New studio, separate entrance",
    rent: "$1,000 + $50 utilities",
    perMonth: 1050,
    sqft: 400,
    sqftFrom: "estimate",
    km: "3.6 km from Mavis & Burnhamthorpe",
    bath: "Private 3-piece",
    parking: "Not included",
    via: "Email",
    sentAt: "Dec 13, 11:56 PM",
    sent: 1,
    messages: [
      { who: "you", at: "Dec 13, 11:56 PM", text: INTRO },
      { who: "them", at: "Dec 14, 12:01 PM", text: "Parking is not included." },
    ],
  },
  {
    id: "heartland-1bed",
    intersection: "Heartland",
    kind: "1-bedroom basement",
    rent: "$1,100",
    perMonth: 1100,
    sqft: 600,
    sqftFrom: "ad",
    km: "5.1 km from Mavis & Burnhamthorpe",
    bath: "Private",
    parking: "1 included",
    via: "Kijiji",
    sentAt: "Dec 14, 12:00 AM",
    sent: 1,
    messages: [{ who: "you", at: "Dec 14, 12:00 AM", text: INTRO }],
  },
  {
    id: "sq1-room",
    intersection: "Square One",
    kind: "Room, private bath",
    rent: "$900, utilities in",
    perMonth: 900,
    sqft: 130,
    sqftFrom: "estimate",
    km: "2.6 km from Mavis & Burnhamthorpe",
    bath: "Private",
    parking: "Extra $100 / month",
    via: "Kijiji",
    sentAt: "Dec 14, 12:00 AM",
    sent: 1,
    messages: [
      { who: "you", at: "Dec 14, 12:00 AM", text: INTRO },
      { who: "them", at: "Dec 14, 11:23 AM", text: "Hello. The room is still available. We have one parking spot with extra $100 on the rent." },
    ],
  },
  {
    id: "sq1-arista",
    intersection: "Square One",
    kind: "Room",
    rent: "$1,000",
    perMonth: 1000,
    sqft: 120,
    sqftFrom: "estimate",
    km: "2.2 km from Mavis & Burnhamthorpe",
    bath: "Private",
    parking: "Not in the ad",
    via: "Kijiji",
    sentAt: "Dec 14, 12:00 AM",
    sent: 1,
    messages: [{ who: "you", at: "Dec 14, 12:00 AM", text: INTRO }],
  },
  {
    id: "cawthra-burnhamthorpe",
    intersection: "Cawthra & Burnhamthorpe",
    kind: "Private studio in a house",
    rent: "$1,350 + 15% utilities",
    perMonth: 1350,
    sqft: 450,
    sqftFrom: "estimate",
    km: "4–5 km from Mavis & Burnhamthorpe",
    bath: "Own bathroom",
    parking: "1 included",
    via: "Facebook",
    sentAt: "Dec 14, 12:30 AM",
    sent: 1,
    messages: [{ who: "you", at: "Dec 14, 12:30 AM", text: INTRO }],
  },
  {
    id: "eglinton-terry-fox",
    intersection: "Eglinton & Terry Fox",
    kind: "1-bedroom basement",
    rent: "$1,200, utilities in",
    perMonth: 1200,
    sqft: 650,
    sqftFrom: "estimate",
    km: "6–7 km from Mavis & Burnhamthorpe",
    bath: "Private",
    parking: "1 included",
    via: "Facebook",
    sentAt: "Dec 14, 12:30 AM",
    sent: 1,
    messages: [{ who: "you", at: "Dec 14, 12:30 AM", text: INTRO }],
  },
];

export const HOUSING = {
  looked: PLACES.length,
  sent: PLACES.reduce((sum, place) => sum + place.sent, 0),
  replies: PLACES.reduce((sum, place) => sum + place.messages.filter((turn) => turn.who === "them").length, 0),
  threads: PLACES.filter((place) => place.messages.some((turn) => turn.who === "them")).length,
  waiting: PLACES.filter((place) => !place.messages.some((turn) => turn.who === "them")).length,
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
  { company: "Vida's Vision", role: "Sales", industry: "Marketing & sales" },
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

export type JobReply = {
  company: string;
  at: string;
  text: string;
};

/** Employer replies only. No names, numbers, or email addresses. */
export const JOB_REPLY_LOG: JobReply[] = [
  {
    company: "Vida's Vision",
    at: "Dec 14, 5:48 PM",
    text: "Voicemail about the Indeed application. They want a couple of details confirmed, by email or a call back. The caller's name and number stay off this page. The recording was marked low confidence.",
  },
];

export const JOB_REPLIES = JOB_REPLY_LOG.length;

const GROUPS: Record<string, string> = {
  "Wireless retail": "Wireless retail",
  "Phone retail": "Wireless retail",
  Banking: "Banking",
  "Consumer lending": "Lending & fintech",
  Fintech: "Lending & fintech",
  Retail: "Shops & home",
  "Home goods": "Shops & home",
  "Contact centre": "Contact centre",
  "Marketing & sales": "Marketing & sales",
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

export function rentChart() {
  return [...PLACES].sort((a, b) => a.perMonth - b.perMonth).map((place) => ({
    name: place.intersection.split(" & ")[0],
    rent: place.perMonth,
  }));
}
