import data from "@/data/andrew-jobs.json";

export type AndrewJobOption = {
  number: number;
  title: string;
  company: string;
  location: string;
  region_group: "Remote" | "GTA / Southern ON" | "Alberta";
  work_mode: "Remote" | "Hybrid" | "On-site";
  drive_distance: string;
  drive_minutes: number;
  pay_display: string;
  pay_source: string;
  estimated_annual_cad: number;
  estimated_hourly_cad: number;
  rating_value: number | null;
  rating_source: string | null;
  review_count: number | null;
  stars_emoji: string;
  rating_display: string;
  rating_url: string;
  red_flags: string[];
  posted_date: string;
  freshness: string;
  fit_reason: string;
  source: string;
  url: string;
  overall_score: number;
};

type AndrewJobsDataset = {
  generated_at: string;
  mode: string;
  total_count: number;
  unique_companies: number;
  rated_companies: number;
  rated_jobs: number;
  unrated_jobs: number;
  by_region: Record<string, number>;
  by_work_mode: Record<string, number>;
  clean_count: number;
  flagged_count: number;
  top_10_numbers: number[];
  jobs: AndrewJobOption[];
};

export const ANDREW_DATASET = data as unknown as AndrewJobsDataset;
export const ANDREW_JOB_OPTIONS: AndrewJobOption[] = ANDREW_DATASET.jobs;

export const ANDREW_TOP_10: AndrewJobOption[] = ANDREW_DATASET.top_10_numbers
  .map((n) => ANDREW_JOB_OPTIONS.find((j) => j.number === n))
  .filter((j): j is AndrewJobOption => Boolean(j));

export const ANDREW_OPTIONS_STATS = {
  total: ANDREW_DATASET.total_count,
  uniqueCompanies: ANDREW_DATASET.unique_companies,
  ratedCompanies: ANDREW_DATASET.rated_companies,
  ratedJobs: ANDREW_DATASET.rated_jobs,
  remote: ANDREW_DATASET.by_region["Remote"] ?? 0,
  gta: ANDREW_DATASET.by_region["GTA / Southern ON"] ?? 0,
  alberta: ANDREW_DATASET.by_region["Alberta"] ?? 0,
  clean: ANDREW_DATASET.clean_count,
  flagged: ANDREW_DATASET.flagged_count,
};
