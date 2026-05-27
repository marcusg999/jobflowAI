import { anthropic, GENERATION_MODEL } from "@/lib/anthropic/client";

const JOB_PARSE_SYSTEM = `You are a job description parser. Given raw scraped text from a job posting, extract structured information and return valid JSON. Be precise — only extract what is explicitly stated.`;

const JOB_SCORE_SYSTEM = `You are an expert technical recruiter and career coach. Given a candidate's full profile and a job description, assess how well the candidate matches the role. Be honest about both strengths and gaps. Return valid JSON.`;

export async function parseJobListing(rawText: string): Promise<string> {
  const response = await anthropic.messages.create({
    model: GENERATION_MODEL,
    max_tokens: 1024,
    system: [
      {
        type: "text",
        text: JOB_PARSE_SYSTEM,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Parse this job posting and return JSON with exactly these fields:

{
  "title": "string",
  "company": "string",
  "location": "string | null",
  "is_remote": boolean,
  "salary_min": number | null,
  "salary_max": number | null,
  "salary_currency": "string",
  "employment_type": "full-time" | "part-time" | "contract" | "internship" | null,
  "experience_level": "entry" | "mid" | "senior" | "lead" | "executive" | null,
  "requirements": ["string"],
  "nice_to_haves": ["string"],
  "technologies": ["string"],
  "posted_at": "ISO date string | null"
}

Job posting:
${rawText.slice(0, 8000)}`,
      },
    ],
  });

  const block = response.content[0];
  return block.type === "text" ? block.text : "";
}

export async function scoreJobMatch(
  profileContext: string,
  jobContext: string
): Promise<string> {
  const response = await anthropic.messages.create({
    model: GENERATION_MODEL,
    max_tokens: 1024,
    system: [
      {
        type: "text",
        text: JOB_SCORE_SYSTEM,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Score how well this candidate matches the job. Return JSON with exactly these fields:

{
  "match_score": number (0-100),
  "match_rationale": "2-3 sentence overall assessment",
  "strengths": ["string — specific matching qualities"],
  "gaps": ["string — specific missing requirements"]
}

CANDIDATE PROFILE:
${profileContext}

JOB REQUIREMENTS:
${jobContext}`,
      },
    ],
  });

  const block = response.content[0];
  return block.type === "text" ? block.text : "";
}
