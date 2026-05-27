export type ScrapeStatus = "pending" | "scraped" | "failed";
export type EmploymentType = "full-time" | "part-time" | "contract" | "internship";
export type ExperienceLevel = "entry" | "mid" | "senior" | "lead" | "executive";
export type PackageStatus =
  | "scored"
  | "generating"
  | "generated"
  | "approved"
  | "applied"
  | "rejected"
  | "archived";

export interface DescriptionStructured {
  title: string;
  company: string;
  location: string | null;
  is_remote: boolean;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  employment_type: EmploymentType | null;
  experience_level: ExperienceLevel | null;
  requirements: string[];
  nice_to_haves: string[];
  technologies: string[];
  posted_at: string | null;
}

export interface JobListing {
  id: string;
  source_url: string;
  title: string;
  company: string;
  location: string | null;
  is_remote: boolean;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  description_raw: string | null;
  description_structured: DescriptionStructured | null;
  requirements: string[];
  nice_to_haves: string[];
  technologies: string[];
  employment_type: EmploymentType | null;
  experience_level: ExperienceLevel | null;
  scrape_status: ScrapeStatus;
  scrape_error: string | null;
  scraped_at: string | null;
  scraped_by_user_id: string | null;
  posted_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationPackage {
  id: string;
  user_id: string;
  profile_id: string;
  job_listing_id: string;
  match_score: number | null;
  match_rationale: string | null;
  status: PackageStatus;
  generation_started_at: string | null;
  generation_completed_at: string | null;
  drive_folder_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobWithScore extends JobListing {
  match_score: number | null;
  match_rationale: string | null;
  package_id: string | null;
  package_status: PackageStatus | null;
}

export interface ScrapeRequest {
  urls: string[];
  profile_id: string;
  auto_score: boolean;
}

export interface ScrapeResponse {
  job_ids: string[];
  queued: number;
  skipped: number;
}

export interface JobScore {
  match_score: number;
  match_rationale: string;
  strengths: string[];
  gaps: string[];
}
