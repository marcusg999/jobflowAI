import { z } from "zod";

// Zod schema mirrors the Claude extraction prompt's expected shape.
const ExtractionSchema = z.object({
  personal_info: z.object({
    name: z.string(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    location: z.string().nullable(),
    websites: z.array(z.string()).default([]),
  }),
  headline: z.string(),
  summary: z.string(),
  experience_blocks: z.array(
    z.object({
      title: z.string(),
      company: z.string(),
      start_date: z.string(),
      end_date: z.string().nullable(),
      is_current: z.boolean().default(false),
      location: z.string().nullable(),
      bullets: z.array(z.string()).default([]),
      technologies: z.array(z.string()).default([]),
    })
  ).default([]),
  education: z.array(
    z.object({
      degree: z.string().nullable(),
      institution: z.string(),
      field_of_study: z.string().nullable(),
      start_date: z.string().nullable(),
      end_date: z.string().nullable(),
      gpa: z.number().nullable(),
      honors: z.array(z.string()).default([]),
    })
  ).default([]),
  certifications: z.array(
    z.object({
      name: z.string(),
      issuer: z.string().nullable(),
      issue_date: z.string().nullable(),
      expiry_date: z.string().nullable(),
      credential_id: z.string().nullable(),
      credential_url: z.string().nullable(),
    })
  ).default([]),
  skills: z.object({
    technical: z.array(z.string()).default([]),
    soft: z.array(z.string()).default([]),
    tools: z.array(z.string()).default([]),
  }),
  career_tracks: z.array(z.string()).default([]),
  seniority_level: z.enum(["entry", "mid", "senior", "lead", "executive"]).default("mid"),
  years_experience: z.number().default(0),
  unique_differentiators: z.array(z.string()).default([]),
  voice_sample: z.object({
    avg_sentence_length: z.number(),
    vocabulary_level: z.enum(["basic", "intermediate", "advanced", "technical"]),
    tone: z.enum(["formal", "conversational", "technical", "creative"]),
    leads_with: z.enum(["results", "process", "context"]),
    characteristic_phrases: z.array(z.string()).default([]),
  }).nullable().default(null),
});

export type ParsedExtraction = z.infer<typeof ExtractionSchema>;

export function parseExtraction(rawJson: string): ParsedExtraction {
  let parsed: unknown;

  // Strip markdown code fences if Claude wrapped the output despite instructions.
  const cleaned = rawJson
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();

  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`Claude returned invalid JSON: ${cleaned.slice(0, 200)}`);
  }

  const result = ExtractionSchema.safeParse(parsed);

  if (!result.success) {
    // Log the issues but return partial data where possible — don't fail the whole ingestion.
    console.error("Extraction schema validation issues:", result.error.issues);
    // Attempt a lenient parse with .parse() won't work, so return best-effort.
    // Strip invalid fields and return what we have.
    const lenient = ExtractionSchema.partial().safeParse(parsed);
    if (lenient.success) {
      return ExtractionSchema.parse({
        ...lenient.data,
        personal_info: lenient.data.personal_info ?? {
          name: "", email: null, phone: null, location: null, websites: [],
        },
        headline: lenient.data.headline ?? "",
        summary: lenient.data.summary ?? "",
        skills: lenient.data.skills ?? { technical: [], soft: [], tools: [] },
      });
    }
    throw new Error(`Could not parse Claude extraction response: ${result.error.message}`);
  }

  return result.data;
}
