import { anthropic, GENERATION_MODEL } from "@/lib/anthropic/client";

const SYSTEM_PROMPT = `You are a career intelligence extraction system. From the resume text provided, extract and return a structured JSON object. Return only valid JSON. No preamble, no markdown, no code fences.

The JSON must match this exact shape:
{
  "personal_info": {
    "name": string,
    "email": string | null,
    "phone": string | null,
    "location": string | null,
    "websites": string[]
  },
  "headline": string,
  "summary": string,
  "experience_blocks": [
    {
      "title": string,
      "company": string,
      "start_date": string,
      "end_date": string | null,
      "is_current": boolean,
      "location": string | null,
      "bullets": string[],
      "technologies": string[]
    }
  ],
  "education": [
    {
      "degree": string | null,
      "institution": string,
      "field_of_study": string | null,
      "start_date": string | null,
      "end_date": string | null,
      "gpa": number | null,
      "honors": string[]
    }
  ],
  "certifications": [
    {
      "name": string,
      "issuer": string | null,
      "issue_date": string | null,
      "expiry_date": string | null,
      "credential_id": string | null,
      "credential_url": string | null
    }
  ],
  "skills": {
    "technical": string[],
    "soft": string[],
    "tools": string[]
  },
  "career_tracks": string[],
  "seniority_level": "entry" | "mid" | "senior" | "lead" | "executive",
  "years_experience": number,
  "unique_differentiators": string[],
  "voice_sample": {
    "avg_sentence_length": number,
    "vocabulary_level": "basic" | "intermediate" | "advanced" | "technical",
    "tone": "formal" | "conversational" | "technical" | "creative",
    "leads_with": "results" | "process" | "context",
    "characteristic_phrases": string[]
  }
}

Rules:
- Dates must be ISO format (YYYY-MM-DD) or YYYY-MM when day is unknown, or null.
- If sections are unclear or merged, infer the best possible structure.
- Do not hallucinate information not present in the text.
- For voice_sample, analyze the actual writing style in the resume bullets and summary.
- characteristic_phrases: 3-5 phrases that are representative of how this person writes.`;

export async function extractResumeProfile(rawText: string) {
  const response = await anthropic.messages.create({
    model: GENERATION_MODEL,
    max_tokens: 4096,
    system: [
      {
        type: "text",
        text: SYSTEM_PROMPT,
        // Prompt caching: static system prompt cached across calls — ~80% input token cost reduction
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Extract structured career data from this resume:\n\n${rawText}`,
      },
    ],
  });

  const content = response.content[0];
  if (content.type !== "text") {
    throw new Error("Unexpected response type from Claude");
  }

  return content.text;
}
