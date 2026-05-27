import { z } from "zod";
import type { JobScore } from "@/types/jobs";

const JobScoreSchema = z.object({
  match_score: z.number().min(0).max(100),
  match_rationale: z.string(),
  strengths: z.array(z.string()).default([]),
  gaps: z.array(z.string()).default([]),
});

function stripFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
}

export function parseJobScore(raw: string): JobScore {
  const cleaned = stripFences(raw);

  try {
    const json = JSON.parse(cleaned);
    const result = JobScoreSchema.safeParse(json);

    if (result.success) {
      return result.data as JobScore;
    }

    // Lenient fallback — pull out what we can
    const score = typeof json?.match_score === "number" ? Math.min(100, Math.max(0, json.match_score)) : 50;
    return {
      match_score: score,
      match_rationale: typeof json?.match_rationale === "string" ? json.match_rationale : "Score computed but rationale unavailable.",
      strengths: Array.isArray(json?.strengths) ? json.strengths : [],
      gaps: Array.isArray(json?.gaps) ? json.gaps : [],
    };
  } catch {
    return {
      match_score: 50,
      match_rationale: "Could not parse score response.",
      strengths: [],
      gaps: [],
    };
  }
}
