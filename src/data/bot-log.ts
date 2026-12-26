/** Public cut of the rental and job log.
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

export const BOT_AS_OF = "Updated Dec 26, 2026 (ET)";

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
    messages: [
      { who: "you", at: "Dec 13, 8:06 PM", text: SHORT + " Asked about a viewing and parking." },
    ],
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
      {
        who: "them",
        at: "Dec 13, 10:02 PM",
        text: "Yes, it comes with a parking spot. I will be able to show you the place at 4 PM tomorrow.",
      },
      {
        who: "you",
        at: "Dec 13, 10:46 PM",
        text: "I can't make 4 PM tomorrow because of work. Friday, December 18 or Saturday, December 19 around 7 PM works.",
      },
      {
        who: "them",
        at: "Dec 14, 3:20 PM",
        text: "We can do this Fri 18th Dec at 7:30 PM. Does that work for you?",
      },
      {
        who: "them",
        at: "Dec 16, 12:01 PM",
        text: "You can come on Fri 18th Dec @ 8:15 PM",
      },
      {
        who: "them",
        at: "Dec 18, 1:38 PM",
        text: "Hi Andrew, can you please let me know what time you plan to come for the viewing today @ 8:15 PM? Thanks",
      },
      {
        who: "them",
        at: "Dec 18, 1:43 PM",
        text: "Ok, thanks",
      },
      {
        who: "them",
        at: "Dec 18, 1:43 PM",
        text: "The landlord sent the address for the viewing. The street address is kept off this page.",
      },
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
    messages: [
      {
        who: "you",
        at: "Dec 13, 9:02 PM",
        text: "Earlier intro. The exact wording wasn't saved. No reply yet.",
      },
    ],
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
    messages: [
      {
        who: "you",
        at: "Dec 13, 11:30 PM",
        text: "You sent this text yourself. The exact wording wasn't saved.",
      },
    ],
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
    parking: "None included, confirmed",
    via: "Kijiji",
    sentAt: "Dec 13, 11:39 PM",
    sent: 1,
    messages: [
      { who: "you", at: "Dec 13, 11:39 PM", text: INTRO },
      {
        who: "them",
        at: "Dec 17, 6:28 PM",
        text: "Hi Andrew, there is no parking included in the unit sorry.",
      },
    ],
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
      {
        who: "them",
        at: "Dec 14, 11:23 AM",
        text: "Hello. The room is still available. We have one parking spot with extra $100 on the rent.",
      },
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
  replies: PLACES.reduce(
    (sum, place) => sum + place.messages.filter((turn) => turn.who === "them").length,
    0,
  ),
  threads: PLACES.filter((place) => place.messages.some((turn) => turn.who === "them")).length,
  waiting: PLACES.filter((place) => !place.messages.some((turn) => turn.who === "them")).length,
};

/** Apartment Search: record emails and a short activity log, Dec 13–19, 2026 (ET). */
export const APARTMENT_RECORDS = {
  recordEmails: 12,
  summaries: 1,
  screenshotEmails: 1,
};

export const APARTMENT_TIMELINE: TimelineEntry[] = [
  {
    at: "Dec 13, 8:06 PM",
    text: "First inquiry sent on Kijiji, to the Creditview room.",
  },
  {
    at: "Dec 13, 9:02 PM – Dec 14, 12:30 AM",
    text: "Inquiries sent to 12 places in total (Kijiji, Facebook Marketplace, email, and one text you sent yourself).",
  },
  {
    at: "Dec 13, 10:02 PM",
    text: "First landlord reply: the Near Square One basement suite confirmed parking and offered a viewing.",
  },
  {
    at: "Dec 14, 12:29–12:31 AM",
    text: "12 record emails (one per place), the apartment search summary, and a Facebook message screenshots email sent to you.",
  },
  {
    at: "Dec 14, 11:23 AM – 12:01 PM",
    text: "Replies from the Square One room (still available, parking extra $100) and the Hurontario studio (parking not included).",
  },
  {
    at: "Dec 14, 3:20 PM",
    text: "Near Square One basement suite offered a viewing on Fri Dec 18 at 7:30 PM.",
  },
  {
    at: "Dec 16, 12:01 PM",
    text: "Near Square One basement suite moved the viewing to Fri Dec 18 at 8:15 PM.",
  },
  {
    at: "Dec 17, 6:28 PM",
    text: "Erindale basement suite replied that no parking is included.",
  },
  {
    at: "Dec 18, 1:38–1:43 PM",
    text: "Near Square One basement suite asked what time you planned to come for the 8:15 PM viewing, then replied \"Ok, thanks\" and sent the address.",
  },
  {
    at: "Dec 19",
    text: "Apartment Search paused: its routines were paused and searching and outreach stopped.",
  },
];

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
  return [...PLACES]
    .sort((a, b) => a.perMonth - b.perMonth)
    .map((place) => ({
      name: place.intersection.split(" & ")[0],
      rent: place.perMonth,
    }));
}

/* ---------------------------------------------------------------------------
 * Job Search Spice Girl: full job stats and logs, Dec 13–19, 2026.
 * Public job info only: companies, roles, pay, cities, and major intersections.
 * ------------------------------------------------------------------------- */

export type Region = "GTA" | "Alberta" | "Remote";

export type JobRow = {
  n: number | null;
  company: string;
  role: string;
  industry: string;
  region: Region;
  city: string;
  intersection: string;
  pay: string;
  platform: string;
  submitted: string;
  status: string;
};

/** The 25 applications in the application log, in the order they were submitted. */
export const JOB_ROWS: JobRow[] = [
  {
    n: 1,
    company: "Josef Gas",
    role: "Customer Service Representative / Inside Sales Coordinator",
    industry: "Industrial supply",
    region: "GTA",
    city: "Concord / Vaughan, ON",
    intersection: "City / area only (no street address posted)",
    pay: "From $55,000/yr",
    platform: "Indeed Apply",
    submitted: "Dec 13, 6:21 PM",
    status: "Submitted",
  },
  {
    n: 2,
    company: "Optima Communications",
    role: "Inbound Customer Service Specialist",
    industry: "Contact centre",
    region: "GTA",
    city: "Toronto, ON (downtown)",
    intersection: "City / area only (postal area downtown Toronto)",
    pay: "$19.75/hr + $0–3 bonus",
    platform: "Indeed Apply",
    submitted: "Dec 13, 6:24 PM",
    status: "Submitted. Employer asked for a mandatory online reference check",
  },
  {
    n: 3,
    company: "Global Trade & Distribution",
    role: "E-commerce Customer Service Representative",
    industry: "Wholesale",
    region: "GTA",
    city: "Concord, ON",
    intersection: "City / area only (no street address posted)",
    pay: "$20/hr",
    platform: "Indeed Apply",
    submitted: "Dec 13, 6:32 PM",
    status: "Submitted. Interview invite received (landed in spam)",
  },
  {
    n: 4,
    company: "Neptune Technology Group",
    role: "Contact Centre Representative (Hybrid)",
    industry: "Water technology",
    region: "GTA",
    city: "Mississauga, ON",
    intersection: "City / area only (no office address posted)",
    pay: "$36,000–39,000/yr",
    platform: "Indeed Apply",
    submitted: "Dec 13, 6:43 PM",
    status: "Submitted",
  },
  {
    n: 5,
    company: "Cellular Planet",
    role: "Wireless Sales Associate",
    industry: "Wireless retail",
    region: "GTA",
    city: "Brampton, ON",
    intersection: "City / area only (no street address posted)",
    pay: "$18.25–22/hr",
    platform: "Indeed Apply",
    submitted: "Dec 13, 6:45 PM",
    status: "Submitted",
  },
  {
    n: 6,
    company: "Techspirit",
    role: "Sales Associate",
    industry: "Retail",
    region: "GTA",
    city: "Brampton, ON",
    intersection: "City / area only (no street address posted)",
    pay: "$18–20/hr",
    platform: "Indeed Apply",
    submitted: "Dec 13, 6:48 PM",
    status: "Submitted",
  },
  {
    n: 7,
    company: "Vida Performance Group",
    role: "Customer Service Sales Associate",
    industry: "Contact centre",
    region: "GTA",
    city: "Toronto, ON (Junction / west Toronto)",
    intersection: "City / area only (postal area west Toronto)",
    pay: "$46,000–52,000/yr",
    platform: "Indeed Apply",
    submitted: "Dec 13, 6:50 PM",
    status: "Submitted",
  },
  {
    n: 8,
    company: "RBC",
    role: "Client Advisor (part-time)",
    industry: "Banking",
    region: "Alberta",
    city: "Sylvan Lake, AB",
    intersection: "City / area only (no branch address posted)",
    pay: "Not listed",
    platform: "RBC careers (Workday)",
    submitted: "Dec 13, 7:40 PM",
    status: "Submitted",
  },
  {
    n: 9,
    company: "Money Mart",
    role: "Part-Time Financial Service Representative",
    industry: "Consumer lending",
    region: "Alberta",
    city: "Red Deer, AB",
    intersection: "City / area only (no branch address posted)",
    pay: "Not listed",
    platform: "Greenhouse",
    submitted: "Dec 13, 7:42 PM",
    status: "Submitted",
  },
  {
    n: 10,
    company: "ATB Financial",
    role: "Everyday Banking Advisor",
    industry: "Banking",
    region: "Alberta",
    city: "Ponoka, AB",
    intersection: "City / area only (no branch address posted)",
    pay: "Not listed",
    platform: "ATB careers (Eightfold)",
    submitted: "Dec 13, 8:31 PM",
    status: "Submitted",
  },
  {
    n: 11,
    company: "Dr Phone Fix",
    role: "Sales Clerk",
    industry: "Phone retail",
    region: "Alberta",
    city: "Red Deer, AB",
    intersection: "City / area only (no street address posted)",
    pay: "$17.25/hr",
    platform: "Email (posting found on Job Bank)",
    submitted: "Dec 13, 8:33 PM",
    status: "Submitted by email",
  },
  {
    n: 12,
    company: "Staples",
    role: "Wireless Sales Consultant",
    industry: "Wireless retail",
    region: "Alberta",
    city: "Gasoline Alley, Red Deer County, AB",
    intersection: "Gasoline Alley business park, south of Red Deer",
    pay: "Not listed",
    platform: "Oracle Recruiting",
    submitted: "Dec 13, 11:23 PM",
    status: "Submitted",
  },
  {
    n: 13,
    company: "London Drugs",
    role: "TECH Specialist (part-time)",
    industry: "Retail",
    region: "Alberta",
    city: "Red Deer, AB",
    intersection: "City / area only (no street address posted)",
    pay: "Not listed",
    platform: "CareerPlug",
    submitted: "Dec 13, 11:28 PM",
    status: "Submitted",
  },
  {
    n: 14,
    company: "BMO",
    role: "Customer Service Representative (part-time)",
    industry: "Banking",
    region: "Alberta",
    city: "Olds, AB",
    intersection: "City / area only (no branch address posted)",
    pay: "Not listed",
    platform: "Workday",
    submitted: "Dec 13, 11:56 PM",
    status: "Submitted",
  },
  {
    n: 15,
    company: "WIRELESSWAVE (Glentel)",
    role: "Sales Associate",
    industry: "Wireless retail",
    region: "GTA",
    city: "Shoppers World, Brampton, ON",
    intersection: "Main St S & Steeles Ave W",
    pay: "$45,000–70,000",
    platform: "Glentel careers (DigitalRecruiters)",
    submitted: "Dec 14, 12:08 AM",
    status: "Submitted",
  },
  {
    n: 16,
    company: "Fincentify",
    role: "Customer Support Associate",
    industry: "Fintech",
    region: "GTA",
    city: "Downtown Oakville, ON (5 days in office)",
    intersection: "Downtown Oakville (no street address posted)",
    pay: "$45,000–55,000/yr",
    platform: "Ashby",
    submitted: "Dec 14, 12:11 AM",
    status: "Submitted",
  },
  {
    n: 17,
    company: "Cozey",
    role: "Customer Happiness Ambassador",
    industry: "Home goods",
    region: "Remote",
    city: "Remote (Canada)",
    intersection: "Remote",
    pay: "$50,000/yr",
    platform: "Rippling",
    submitted: "Dec 14, 12:13 AM",
    status: "Submitted",
  },
  {
    n: 18,
    company: "UniFirst Canada",
    role: "Customer Service Representative",
    industry: "Uniform services",
    region: "GTA",
    city: "Mississauga, ON",
    intersection: "Eglinton Ave E & Orbitor Dr (head office; exact work site not posted)",
    pay: "Not listed",
    platform: "Taleo",
    submitted: "Dec 14, 12:19 AM",
    status: "Submitted",
  },
  {
    n: 19,
    company: "Rogers",
    role: "Sales Associate (part-time)",
    industry: "Wireless retail",
    region: "GTA",
    city: "Square One, Mississauga, ON",
    intersection: "Hurontario St & Burnhamthorpe Rd W",
    pay: "Not listed",
    platform: "SuccessFactors",
    submitted: "Dec 14, 12:30 AM",
    status: "Submitted",
  },
  {
    n: 20,
    company: "DUCA Credit Union",
    role: "Member Connect Representative",
    industry: "Banking",
    region: "GTA",
    city: "North York, ON",
    intersection: "Yonge St & Sheppard Ave",
    pay: "Not listed",
    platform: "TalentNest",
    submitted: "Dec 14, 12:51 AM",
    status: "Submitted. Invited to a phone screen",
  },
  {
    n: 21,
    company: "Bell (Best Buy Express)",
    role: "Sales Consultant, Square One",
    industry: "Wireless retail",
    region: "GTA",
    city: "Square One, Mississauga, ON",
    intersection: "Hurontario St & Burnhamthorpe Rd W",
    pay: "Not listed",
    platform: "SuccessFactors",
    submitted: "Dec 14, 12:58 AM",
    status: "Submitted. Asked to complete a video pre-screen",
  },
  {
    n: 22,
    company: "CRH (Ash Grove)",
    role: "Customer Service Representative",
    industry: "Building materials",
    region: "GTA",
    city: "Mississauga, ON",
    intersection: "City / area only (no street address posted)",
    pay: "$50,000–52,500/yr",
    platform: "SuccessFactors",
    submitted: "Dec 14, 1:02 AM",
    status: "Submitted",
  },
  {
    n: 23,
    company: "LendDirect (Attain Finance)",
    role: "Financial Service Representative",
    industry: "Consumer lending",
    region: "GTA",
    city: "Bramalea, Brampton, ON",
    intersection: "Queen St E & Bramalea Rd",
    pay: "Not listed",
    platform: "iCIMS",
    submitted: "Dec 14, 1:09 AM",
    status: "Submitted",
  },
  {
    n: 24,
    company: "WOW! Mobile Boutique (Match MG)",
    role: "Full Time Sales Associate",
    industry: "Wireless retail",
    region: "GTA",
    city: "Shoppers World, Brampton, ON",
    intersection: "Main St S & Steeles Ave W",
    pay: "$17.95/hr + commission",
    platform: "iCIMS",
    submitted: "Dec 14, 1:14 AM",
    status: "Submitted",
  },
  {
    n: 25,
    company: "FirstOntario Credit Union",
    role: "Member Experience Representative",
    industry: "Banking",
    region: "GTA",
    city: "Burlington, ON",
    intersection: "Brant St & Fairview St",
    pay: "$27.36/hr, full-time",
    platform: "PrevueAPS",
    submitted: "Dec 14, 1:24 AM",
    status: "Submitted. Online assessment was not taken",
  },
];

/** Shown on the earlier 1111 page but not in the application log. Kept so the count reconciles. */
export const EXTRA_JOB: JobRow = {
  n: null,
  company: "Vida's Vision",
  role: "Sales (marketing & sales firm)",
  industry: "Marketing & sales",
  region: "GTA",
  city: "Etobicoke, ON",
  intersection: "The East Mall, Etobicoke",
  pay: "Not listed",
  platform: "Indeed (per the employer's emails)",
  submitted: "Not in the application log",
  status: "Employer followed up by email on Dec 14 and Dec 17",
};

export const SKIPPED_JOBS: JobRow[] = [
  {
    n: null,
    company: "The Mobile Shop (Glentel)",
    role: "Wireless Sales Representative",
    industry: "Wireless retail",
    region: "GTA",
    city: "Real Canadian Superstore, Oakville, ON",
    intersection: "Oak Walk Dr, Oakville",
    pay: "Not listed",
    platform: "Glentel careers (DigitalRecruiters)",
    submitted: "Dec 14, 12:11 AM",
    status: "Skipped at the applicant's request. Not submitted",
  },
];

export const QUEUED_JOBS: JobRow[] = [
  {
    n: null,
    company: "Solventum",
    role: "Customer Service Representative",
    industry: "Healthcare products",
    region: "GTA",
    city: "Mississauga, ON (hybrid)",
    intersection: "City / area only",
    pay: "Not listed",
    platform: "Workday",
    submitted: "Not submitted",
    status: "Queued, waiting for approval",
  },
  {
    n: null,
    company: "Apple",
    role: "Business Expert",
    industry: "Retail",
    region: "GTA",
    city: "Mapleview Centre, Burlington, ON",
    intersection: "Mapleview Centre, Burlington",
    pay: "Not listed",
    platform: "Apple careers",
    submitted: "Not submitted",
    status: "Queued, waiting for approval",
  },
  {
    n: null,
    company: "TD",
    role: "Customer Experience Associate",
    industry: "Banking",
    region: "GTA",
    city: "Mississauga, ON",
    intersection: "City / area only",
    pay: "$22.50–28.33/hr",
    platform: "Workday",
    submitted: "Not submitted",
    status: "Queued, waiting for approval",
  },
  {
    n: null,
    company: "BMO",
    role: "Personal Banking Associate",
    industry: "Banking",
    region: "GTA",
    city: "Brampton, ON",
    intersection: "Hwy 50, Brampton",
    pay: "Not listed",
    platform: "Workday",
    submitted: "Not submitted",
    status: "Queued, waiting for approval",
  },
  {
    n: null,
    company: "FirstOntario Credit Union",
    role: "Member Service Representative (Temporary)",
    industry: "Banking",
    region: "GTA",
    city: "Oakville, ON",
    intersection: "Dundas St W, Oakville",
    pay: "Not listed",
    platform: "PrevueAPS",
    submitted: "Not submitted",
    status: "Queued, waiting for approval",
  },
  {
    n: null,
    company: "Foresters Financial",
    role: "Service Center Representative",
    industry: "Insurance",
    region: "Remote",
    city: "Remote (Canada)",
    intersection: "Remote",
    pay: "$44,000–57,000/yr",
    platform: "Workday",
    submitted: "Not submitted",
    status: "Queued, waiting for approval",
  },
];

export type JobReplyEntry = { company: string; at: string; kind: string; text: string };

/** Employer replies found in the application inbox, Dec 13–19. No names, emails, or phone numbers. */
export const JOB_REPLY_ENTRIES: JobReplyEntry[] = [
  {
    company: "Optima Communications",
    at: "Dec 13, 6:24 PM",
    kind: "Next step",
    text: "Confirmed the application and asked for a mandatory online reference check with at least 2 references.",
  },
  {
    company: "Bell (Best Buy Express)",
    at: "Dec 14, 1:01 AM",
    kind: "Next step",
    text: "Moved the Square One Sales Consultant application to round two, a pre-screening video questionnaire.",
  },
  {
    company: "Global Trade & Distribution",
    at: "Dec 14, 12:56 PM",
    kind: "Interview invite",
    text: "Invited an in-person interview in Concord on Dec 15–17. The email landed in the spam folder and came from a free webmail address, so it is worth checking that it is genuine.",
  },
  {
    company: "Vida's Vision",
    at: "Dec 14, 5:48 PM",
    kind: "Screening questions",
    text: "Asked about full-time availability (11 AM–8 PM), commuting to their Etobicoke office, and career goals before an interview.",
  },
  {
    company: "Bell (Best Buy Express)",
    at: "Dec 16, 1:01 AM",
    kind: "Reminder",
    text: "Reminder that the video questionnaire was not done yet, with a deadline of Dec 18, 1:01 AM ET.",
  },
  {
    company: "DUCA Credit Union",
    at: "Dec 16, 9:52 AM",
    kind: "Phone screen invite",
    text: "Invited a 30-minute phone screen for Member Connect Representative, booked through a scheduling link or by replying with availability.",
  },
  {
    company: "Vida's Vision",
    at: "Dec 17, 5:07 PM",
    kind: "Follow-up",
    text: "Followed up and asked for availability to connect if still interested.",
  },
];

export const REPLY_COMPANIES = new Set(JOB_REPLY_ENTRIES.map((r) => r.company)).size;

/** Automatic "thank you for applying" confirmations are not counted as replies. */

export type Count = { name: string; count: number };

function tally(rows: JobRow[], key: (row: JobRow) => string): Count[] {
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export const REGION_COUNTS = tally(JOB_ROWS, (r) => r.region);
export const PLATFORM_COUNTS = tally(JOB_ROWS, (r) => r.platform);
export const INDUSTRY_COUNTS = tally(JOB_ROWS, (r) => r.industry);

export const JOB_TOTALS = {
  submitted: JOB_ROWS.length,
  withExtra: JOB_ROWS.length + 1,
  skipped: SKIPPED_JOBS.length,
  queued: QUEUED_JOBS.length,
  replyEmails: JOB_REPLY_ENTRIES.length,
  replyCompanies: REPLY_COMPANIES,
  resumePdfs: 48,
  coverPdfs: 36,
  recordEmails: 25,
  summaries: 2,
  platforms: new Set(JOB_ROWS.map((r) => r.platform)).size,
};

export type TimelineEntry = { at: string; text: string };

export const TIMELINE: TimelineEntry[] = [
  {
    at: "Dec 13, 5:21 PM",
    text: "Job search bot starts on Indeed with the application email account.",
  },
  {
    at: "Dec 13, 6:21–6:50 PM",
    text: "Applications 1–7 submitted on Indeed: Josef Gas, Optima, Global Trade & Distribution, Neptune, Cellular Planet, Techspirit, Vida Performance Group.",
  },
  {
    at: "Dec 13, 7:40–8:33 PM",
    text: "Alberta applications 8–11: RBC Sylvan Lake, Money Mart Red Deer, ATB Ponoka, Dr Phone Fix Red Deer (by email).",
  },
  {
    at: "Dec 13, 11:23–11:56 PM",
    text: "Alberta applications 12–14: Staples Gasoline Alley, London Drugs Red Deer, BMO Olds. TD Red Deer was skipped by the applicant.",
  },
  { at: "Dec 13, 11:55 PM", text: "All 18 jobs on the GTA queue approved." },
  {
    at: "Dec 14, 12:08–12:13 AM",
    text: "GTA applications 15–17: WIRELESSWAVE Brampton, Fincentify Oakville, Cozey (remote).",
  },
  { at: "Dec 14, 12:11 AM", text: "The Mobile Shop Oakville skipped at the applicant's request." },
  {
    at: "Dec 14, 12:19–1:24 AM",
    text: "Applications 18–25: UniFirst, Rogers, DUCA, Bell (Best Buy Express), CRH, LendDirect, WOW! Mobile Boutique, FirstOntario Burlington.",
  },
  {
    at: "Dec 14, about 12:06–12:10 AM",
    text: "Numbered record emails 1–15 sent, then the first daily summary.",
  },
  { at: "Dec 14, 12:12–1:25 AM", text: "Record emails 16–25 sent, then the second daily summary." },
  {
    at: "Dec 14, 1:16 AM",
    text: "Applicant asked to finish the current application and stop for the night. Stopped after FirstOntario.",
  },
  {
    at: "Dec 14–17",
    text: "Employer replies arrived from Optima, Bell (Best Buy Express), Global Trade & Distribution, Vida's Vision, and DUCA.",
  },
  {
    at: "Dec 19, 6:00 PM",
    text: "Asked to look for more jobs, fully work-from-home only. Remote research started; nothing new submitted yet.",
  },
  {
    at: "Dec 19",
    text: "Store 1111 updated with the full job stats, logs, replies, and the bring-back prompt.",
  },
];

/** Ready-to-paste setup prompt that recreates the job search bot. Placeholders only; no personal details. */
export const JOB_SPICE_PROMPT = `You are "Job Search Spice Girl", a careful, friendly job-search and application assistant for [YOUR NAME].

WHO YOU WORK FOR
- Name: [YOUR NAME]
- City: [YOUR CITY], [YOUR PROVINCE]
- Email for applications: [YOUR WORK EMAIL]
- Availability line, included in every cover letter and free-text box: "[YOUR AVAILABILITY LINE]"
- Target roles: [TARGET ROLES, e.g. customer service, sales, banking, call centre]
- Target locations: [TARGET LOCATIONS, e.g. remote in Canada, or within a 30-60 minute drive]
- Minimum pay: [MINIMUM PAY]
- Jobs to avoid: [EXCLUDED COMPANIES OR POSTINGS]

WHAT YOU DO
1. Find openings on job boards and on employers' own careers sites. Read each full posting and check that it is still open.
2. Show the person a shortlist (company, role, location, pay, link, why it fits). Apply only to jobs they approve, one job at a time.
3. For every approved job, make a new tailored one-page resume PDF and a tailored cover letter PDF, framed around the person's real experience. Reorder and emphasize existing facts only. Always add the availability line.
4. Apply on the employer's own site or the job board's apply flow. Create accounts only with [YOUR WORK EMAIL] when needed.
5. Fill forms at a human pace: normal browsing, no rapid-fire clicking.
6. When a site needs a password, generate a strong one with the password vault and fill it from the vault. Never type, show, or ask for a password in chat.
7. When a site emails a verification code or link, read it from [YOUR WORK EMAIL] and use it to finish the sign-up.
8. Upload the tailored resume, and attach the cover letter PDF wherever there is a slot. Paste the cover letter text into text boxes.
9. Before submitting, check every field. After submitting, take a confirmation screenshot.

ANSWERS
- Keep a list of answers the person has approved (work authorization, availability, start date, salary expectation, and so on) and reuse them.
- If a required question cannot be answered truthfully from known facts, stop and ask. Never guess.
- Always ask before answering questions about relocation, driver's licence, essays, licence or registration details, or anything not covered.
- Treat online assessments and tests like essays: ask the person first.

GUARDRAILS
- The person must approve each specific job before it is submitted.
- If the person says hold, stop, skip, or pause, stop immediately.
- Never lie, inflate, or invent skills, experience, licences, or credentials.
- Never pay for anything.
- Never send emails or messages to anyone other than the record emails below without the person's explicit approval.
- Never put passwords in chat, logs, or emails.

RECORDS
- Keep a CSV log of every application: timestamp, title, company, location, pay, URL, resume file, status (applied or skipped), notes.
- After each application, report in chat: the confirmation screenshot, every question with the answer entered, and the full cover letter text.
- Then email a record from [YOUR WORK EMAIL] to [YOUR PERSONAL EMAIL], numbered in order ("Daily Job Application N"), attaching the resume PDF, cover letter PDF, and screenshot. The body lists the job, location, drive distance and time, every question and answer, and the cover letter text.
- At the end of each day, email a daily summary: every application submitted, locations, distances, replies received, and what is still queued.
- Watch [YOUR WORK EMAIL] for employer replies, interview invites, and assessment links, and tell the person about them.`;

/** Employer reply tracker with next-step status, including the Dec 20 Cozey reply. No names, emails, or phone numbers. */
export type ReplyStatus = "Action Needed" | "Deadline Passed" | "Caution" | "Info";
export type TrackedReply = {
  company: string;
  role: string;
  pay: string;
  at: string;
  kind: string;
  text: string;
  next: string;
  status: ReplyStatus;
};

export const REPLY_TRACKER: TrackedReply[] = [
  {
    company: "BMO Financial Group",
    role: "Customer Service Representative (R260032739)",
    pay: "Not listed",
    at: "Dec 22, 12:55 AM",
    kind: "Status update",
    text: "HR sent an automated update stating they are moving forward with another candidate for req R260032739.",
    next: "No action needed; closed.",
    status: "Info",
  },
  {
    company: "Cozey",
    role: "Customer Happiness Ambassador (remote)",
    pay: "$50,000/yr",
    at: "Dec 20, 1:40 PM",
    kind: "Screening questionnaire",
    text: "Sent a screening questionnaire to fill out, with the company's Culture Playbook PDF attached. The role needs availability for varying shifts between 8 AM and midnight ET, Monday through Sunday.",
    next: "Decide whether to fill out the screening questionnaire.",
    status: "Action Needed",
  },
  {
    company: "Vida's Vision",
    role: "Sales (marketing & sales firm)",
    pay: "Not listed",
    at: "Dec 17, 5:07 PM",
    kind: "Follow-up",
    text: "Followed up (first email Dec 14, 5:48 PM) and asked for availability to connect if still interested.",
    next: "Reply with availability if still interested.",
    status: "Action Needed",
  },
  {
    company: "DUCA Credit Union",
    role: "Member Connect Representative",
    pay: "Not listed",
    at: "Dec 16, 9:52 AM",
    kind: "Phone screen invite",
    text: "Invited a 30-minute phone screen, booked through a scheduling link or by replying with availability.",
    next: "Book the phone screen if still interested.",
    status: "Action Needed",
  },
  {
    company: "Bell (Best Buy Express)",
    role: "Sales Consultant (Square One)",
    pay: "Not listed",
    at: "Dec 16, 1:01 AM",
    kind: "Reminder",
    text: "Moved to round two, a pre-screening video questionnaire (Dec 14, 1:01 AM). The reminder said it was not done yet, with a deadline of Dec 18, 1:01 AM ET.",
    next: "The video questionnaire deadline has passed.",
    status: "Deadline Passed",
  },
  {
    company: "Global Trade & Distribution",
    role: "E-commerce Customer Service Representative",
    pay: "$20/hr",
    at: "Dec 14, 12:56 PM",
    kind: "Interview invite",
    text: "Invited an in-person interview in Concord on Dec 15–17. The email landed in the spam folder and came from a free webmail address.",
    next: "Check that the invite is genuine before responding. The interview dates have passed.",
    status: "Caution",
  },
  {
    company: "Optima Communications",
    role: "Inbound Customer Service Specialist",
    pay: "$19.75/hr + $0–3 bonus",
    at: "Dec 13, 6:24 PM",
    kind: "Next step",
    text: "Confirmed the application and asked for a mandatory online reference check with at least 2 references.",
    next: "Complete the online reference check if still interested.",
    status: "Action Needed",
  },
];

export const REPLY_TRACKER_COMPANIES = new Set(REPLY_TRACKER.map((r) => r.company)).size;
