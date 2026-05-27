import { z } from "zod";
import { parseJobListing } from "@/lib/anthropic/prompts/job-scoring";
import type { DescriptionStructured } from "@/types/jobs";

const JobStructureSchema = z.object({
  title: z.string(),
  company: z.string(),
  location: z.string().nullable().optional(),
  is_remote: z.boolean().optional().default(false),
  salary_min: z.number().nullable().optional(),
  salary_max: z.number().nullable().optional(),
  salary_currency: z.string().optional().default("USD"),
  employment_type: z.enum(["full-time", "part-time", "contract", "internship"]).nullable().optional(),
  experience_level: z.enum(["entry", "mid", "senior", "lead", "executive"]).nullable().optional(),
  requirements: z.array(z.string()).optional().default([]),
  nice_to_haves: z.array(z.string()).optional().default([]),
  technologies: z.array(z.string()).optional().default([]),
  posted_at: z.string().nullable().optional(),
});

function stripFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
}

export async function parseJobStructure(rawText: string, fallbackTitle: string, fallbackCompany: string): Promise<{
  structured: DescriptionStructured;
  updates: {
    title: string;
    company: string;
    location: string | null;
    is_remote: boolean;
    salary_min: number | null;
    salary_max: number | null;
    salary_currency: string;
    employment_type: string | null;
    experience_level: string | null;
    requirements: string[];
    nice_to_haves: string[];
    technologies: string[];
    posted_at: string | null;
  };
}> {
  const raw = await parseJobListing(rawText);
  const cleaned = stripFences(raw);

  let parsed: z.infer<typeof JobStructureSchema>;
  try {
    const json = JSON.parse(cleaned);
    const result = JobStructureSchema.safeParse(json);
    const fallback = { title: fallbackTitle, company: fallbackCompany, is_remote: false, salary_currency: "USD", requirements: [], nice_to_haves: [], technologies: [] };
    parsed = result.success ? result.data : fallback;
  } catch {
    parsed = { title: fallbackTitle, company: fallbackCompany, is_remote: false, salary_currency: "USD", requirements: [], nice_to_haves: [], technologies: [] };
  }

  const structured: DescriptionStructured = {
    title: parsed.title,
    company: parsed.company,
    location: parsed.location ?? null,
    is_remote: parsed.is_remote ?? false,
    salary_min: parsed.salary_min ?? null,
    salary_max: parsed.salary_max ?? null,
    salary_currency: parsed.salary_currency ?? "USD",
    employment_type: parsed.employment_type ?? null,
    experience_level: parsed.experience_level ?? null,
    requirements: parsed.requirements ?? [],
    nice_to_haves: parsed.nice_to_haves ?? [],
    technologies: parsed.technologies ?? [],
    posted_at: parsed.posted_at ?? null,
  };

  return {
    structured,
    updates: {
      title: structured.title,
      company: structured.company,
      location: structured.location,
      is_remote: structured.is_remote,
      salary_min: structured.salary_min,
      salary_max: structured.salary_max,
      salary_currency: structured.salary_currency,
      employment_type: structured.employment_type,
      experience_level: structured.experience_level,
      requirements: structured.requirements,
      nice_to_haves: structured.nice_to_haves,
      technologies: structured.technologies,
      posted_at: structured.posted_at,
    },
  };
}
