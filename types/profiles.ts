export type IngestionStatus = "pending" | "processing" | "completed" | "failed";
export type RemotePreference = "remote" | "hybrid" | "onsite";
export type SeniorityLevel = "entry" | "mid" | "senior" | "lead" | "executive";

export interface VoiceSample {
  avg_sentence_length: number;
  vocabulary_level: "basic" | "intermediate" | "advanced" | "technical";
  tone: "formal" | "conversational" | "technical" | "creative";
  leads_with: "results" | "process" | "context";
  characteristic_phrases: string[];
}

export interface ResumeProfile {
  id: string;
  user_id: string;
  name: string;
  career_track_id: string | null;
  raw_resume_url: string | null;
  raw_resume_text: string | null;
  ingestion_status: IngestionStatus;
  ingestion_error: string | null;
  headline: string | null;
  summary: string | null;
  target_roles: string[];
  target_locations: string[];
  remote_preference: RemotePreference;
  years_experience: number | null;
  is_default: boolean;
  voice_sample: VoiceSample | null;
  unique_differentiators: string[];
  created_at: string;
  updated_at: string;
}

export interface ExperienceBlock {
  id: string;
  profile_id: string;
  user_id: string;
  company: string;
  title: string;
  location: string | null;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
  bullets: string[];
  technologies: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Education {
  id: string;
  profile_id: string;
  user_id: string;
  institution: string;
  degree: string | null;
  field_of_study: string | null;
  start_date: string | null;
  end_date: string | null;
  gpa: number | null;
  honors: string[];
  sort_order: number;
  created_at: string;
}

export interface Certification {
  id: string;
  profile_id: string;
  user_id: string;
  name: string;
  issuer: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  credential_id: string | null;
  credential_url: string | null;
  created_at: string;
}

export interface Skill {
  id: string;
  profile_id: string;
  user_id: string;
  name: string;
  category: "language" | "framework" | "tool" | "soft" | "domain" | null;
  proficiency: "beginner" | "intermediate" | "advanced" | "expert" | null;
  years: number | null;
  created_at: string;
}

// Shape returned by GET /api/profiles/[profileId]
export interface ProfileResponse {
  profile: ResumeProfile;
  experience: ExperienceBlock[];
  education: Education[];
  certifications: Certification[];
  skills: Skill[];
}

export interface CareerTrack {
  id: string;
  name: string;
  display_name: string;
  description: string | null;
  icon: string | null;
  scrape_keywords: string[];
  created_at: string;
}
