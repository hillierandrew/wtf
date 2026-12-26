import data from "@/data/sarah-jobs.json";

export type SarahJob = {
  rank: number;
  best_overall_rank: number;
  orig_num: string;
  company: string;
  title: string;
  pay_display: string;
  pay_source: string;
  est_annual_cad: number;
  est_hourly_cad: number;
  rating: number | null;
  rating_source: string | null;
  review_count: number | null;
  stars_emoji: string;
  rating_display: string;
  rating_note: string;
  rating_url: string;
  review_pros: string;
  review_cons: string;
  flags: string[];
  best_overall_score: number;
  fit_score: number;
  permanent_full_time: boolean;
  employment_type: string;
  region: string;
  location_restriction: string;
  source: string;
  apply_url: string;
  education_note: string;
  fit_note: string;
  new_today: boolean;
};

export type SarahTopPick = {
  top_rank: number;
  rank: number;
  orig_num: string;
  company: string;
  title: string;
  pay_display: string;
  est_annual_cad: number;
  est_hourly_cad: number;
  rating: number | null;
  rating_source: string | null;
  review_count: number | null;
  stars_emoji: string;
  rating_display: string;
  flags: string[];
  best_overall_score: number;
  fit_score: number;
  apply_url: string;
  why_top_10: string;
};

export type SarahClosed = {
  orig_num: string;
  company: string;
  title: string;
  apply_url: string;
  reason: string;
};

type SarahData = {
  generated_at: string;
  total_count: number;
  merged_input_count: number;
  pruned_closed_count: number;
  pruned_closed: SarahClosed[];
  unique_companies: number;
  rated_companies: number;
  unrated_companies: number;
  rated_count: number;
  unrated_count: number;
  rating_notes: string;
  scoring: { best_overall_score: string; fit_score: string };
  top_10: SarahTopPick[];
  jobs: SarahJob[];
};

export const SARAH = data as unknown as SarahData;
export const SARAH_JOBS: SarahJob[] = SARAH.jobs;

export const SARAH_STATS = {
  active: SARAH.total_count,
  merged: SARAH.merged_input_count,
  pruned: SARAH.pruned_closed_count,
  companies: SARAH.unique_companies,
  ratedCompanies: SARAH.rated_companies,
  newToday: SARAH_JOBS.filter((j) => j.new_today).length,
  posted: SARAH_JOBS.filter((j) => j.pay_source === "Posted").length,
  permanentFt: SARAH_JOBS.filter((j) => j.permanent_full_time).length,
  flagged: SARAH_JOBS.filter((j) => j.flags.length > 0).length,
  /** Tailored résumé + cover letter PDFs prepared for Sarah B. (16 of each). */
  resumePdfs: 16,
  coverPdfs: 16,
};

export type Milestone = { at: string; text: string };

export const SARAH_MILESTONES: Milestone[] = [
  {
    at: "Earlier in December",
    text: "206 verified open remote Canadian jobs were found, checked, and emailed to Sarah B. in three batches (#1–23, #24–106, #107–206).",
  },
  {
    at: "Dec 20, morning",
    text: "The full list was redone, sorted high to low by estimated pay with the pay in each entry's title, then narrowed to 189 jobs where college or university is optional. Sent to Sarah B. at 10:28 AM ET.",
  },
  {
    at: "Dec 20, 12:08 PM",
    text: "The daily noon search found 8 new remote picks (#207–#214) and emailed them to Sarah B.",
  },
  {
    at: "Dec 20, afternoon",
    text: "A tailored résumé, cover letter, company history, reviews, and 15 interview questions with sample answers were prepared for Cohere's Data Annotation Specialist, Safety role and emailed to Sarah B.",
  },
  {
    at: "Dec 20, evening",
    text: "The 189-job list and the 8 noon picks were merged (197), 7 closed postings were removed, and Glassdoor/Indeed star ratings and red-flag badges were added. 190 active jobs remain.",
  },
  {
    at: "Dec 26, morning",
    text: "Added 10 new verified remote Canadian openings (#215–#224), bringing the active list to 200 jobs on Store 1111.",
  },
];

export const SARAH_RULES = [
  "Fully remote jobs only, anywhere in Canada, English-only. No hybrid.",
  "In-person jobs only if within 1 km of home in the Niagara / St. Catharines area (none found yet).",
  "College or university optional: jobs that strictly require a diploma or degree are left out.",
  "Only her real experience is used: dispatcher, hardware store clerk, and retail customer service / assistant manager.",
];
