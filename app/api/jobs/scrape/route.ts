import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { scrapeJobUrl } from "@/lib/firecrawl/scraper";
import { parseJobStructure } from "@/lib/firecrawl/parser";
import { scoreJobMatch } from "@/lib/anthropic/prompts/job-scoring";
import { parseJobScore } from "@/lib/anthropic/parsers/scoring-parser";
import { scrapeQueue } from "@/lib/queue/job-scrape-queue";

export const runtime = "nodejs";

type ScrapeBody = {
  urls: string[];
  profile_id: string;
  auto_score: boolean;
};

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: ScrapeBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { urls, profile_id, auto_score } = body;

  if (!urls || !Array.isArray(urls) || urls.length === 0) {
    return NextResponse.json({ error: "At least one URL is required" }, { status: 400 });
  }
  if (urls.length > 10) {
    return NextResponse.json({ error: "Maximum 10 URLs per request" }, { status: 400 });
  }
  if (!profile_id) {
    return NextResponse.json({ error: "profile_id is required" }, { status: 400 });
  }

  // Validate URLs
  const validUrls: string[] = [];
  for (const url of urls) {
    try {
      new URL(url);
      validUrls.push(url);
    } catch {
      // skip invalid URLs
    }
  }
  if (validUrls.length === 0) {
    return NextResponse.json({ error: "No valid URLs provided" }, { status: 400 });
  }

  // Deduplicate against existing job_listings
  const { data: existing } = await supabase
    .from("job_listings")
    .select("id, source_url")
    .in("source_url", validUrls);

  const existingUrls = new Set((existing ?? []).map((r) => r.source_url));
  const newUrls = validUrls.filter((u) => !existingUrls.has(u));
  const skipped = validUrls.length - newUrls.length;

  // Create pending rows for new URLs
  const newRows = newUrls.map((url) => ({
    source_url: url,
    title: new URL(url).hostname,
    company: new URL(url).hostname,
    scrape_status: "pending" as const,
    scraped_by_user_id: user.id,
  }));

  const insertedIds: string[] = [];

  if (newRows.length > 0) {
    const { data: inserted, error: insertError } = await admin
      .from("job_listings")
      .insert(newRows)
      .select("id, source_url");

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    insertedIds.push(...(inserted ?? []).map((r) => r.id));

    // Process each URL through the scrape queue (synchronous within this request)
    await Promise.all(
      (inserted ?? []).map((row) =>
        scrapeQueue.add(async () => {
          try {
            const rawText = await scrapeJobUrl(row.source_url);

            const { structured, updates } = await parseJobStructure(
              rawText,
              row.source_url,
              new URL(row.source_url).hostname
            );

            await admin
              .from("job_listings")
              .update({
                ...updates,
                description_raw: rawText,
                description_structured: structured as unknown as import("@/types/database").Json,
                scrape_status: "scraped",
                scraped_at: new Date().toISOString(),
              })
              .eq("id", row.id);

            // Auto-score against the provided profile
            if (auto_score) {
              await scoreJob(row.id, profile_id, user.id, admin, supabase);
            }
          } catch (err) {
            const message = err instanceof Error ? err.message : "scrape_failed";
            await admin
              .from("job_listings")
              .update({ scrape_status: "failed", scrape_error: message })
              .eq("id", row.id);
          }
        })
      )
    );
  }

  // Return all relevant job IDs (existing + newly scraped)
  const existingIds = (existing ?? []).map((r) => r.id);
  const allJobIds = [...existingIds, ...insertedIds];

  return NextResponse.json({
    job_ids: allJobIds,
    queued: newRows.length,
    skipped,
  });
}

async function scoreJob(
  jobId: string,
  profileId: string,
  userId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any
) {
  const [jobResult, profileResult, experienceResult, educationResult, skillsResult] = await Promise.all([
    supabase.from("job_listings").select("*").eq("id", jobId).single(),
    supabase.from("resume_profiles").select("*").eq("id", profileId).single(),
    supabase.from("experience_blocks").select("*").eq("profile_id", profileId).order("sort_order"),
    supabase.from("education").select("*").eq("profile_id", profileId).order("sort_order"),
    supabase.from("skills").select("*").eq("profile_id", profileId),
  ]);

  if (jobResult.error || !jobResult.data || profileResult.error || !profileResult.data) return;

  const job = jobResult.data;
  const profile = {
    ...profileResult.data,
    experience_blocks: experienceResult.data ?? [],
    education: educationResult.data ?? [],
    skills: skillsResult.data ?? [],
  };

  const profileContext = buildProfileContext(profile);
  const jobContext = buildJobContext(job);

  const rawScore = await scoreJobMatch(profileContext, jobContext);
  const score = parseJobScore(rawScore);

  await admin.from("application_packages").upsert(
    {
      user_id: userId,
      profile_id: profileId,
      job_listing_id: jobId,
      match_score: score.match_score,
      match_rationale: score.match_rationale,
      status: "scored",
    },
    { onConflict: "profile_id,job_listing_id" }
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildProfileContext(profile: any): string {
  const lines: string[] = [
    `Name: ${profile.name}`,
    profile.headline ? `Headline: ${profile.headline}` : "",
    profile.summary ? `Summary: ${profile.summary}` : "",
    profile.years_experience ? `Years of experience: ${profile.years_experience}` : "",
  ];

  if (profile.experience_blocks?.length) {
    lines.push("\nEXPERIENCE:");
    for (const exp of profile.experience_blocks) {
      lines.push(`- ${exp.title} at ${exp.company} (${exp.start_date} – ${exp.end_date ?? "present"})`);
      if (exp.bullets?.length) {
        lines.push(...exp.bullets.slice(0, 3).map((b: string) => `  • ${b}`));
      }
      if (exp.technologies?.length) {
        lines.push(`  Technologies: ${exp.technologies.join(", ")}`);
      }
    }
  }

  if (profile.education?.length) {
    lines.push("\nEDUCATION:");
    for (const edu of profile.education) {
      lines.push(`- ${edu.degree ?? ""} ${edu.field_of_study ?? ""} at ${edu.institution}`);
    }
  }

  if (profile.skills?.length) {
    const byCategory: Record<string, string[]> = {};
    for (const s of profile.skills) {
      const cat = s.category ?? "other";
      if (!byCategory[cat]) byCategory[cat] = [];
      byCategory[cat].push(s.name);
    }
    lines.push("\nSKILLS:");
    for (const [cat, names] of Object.entries(byCategory)) {
      lines.push(`  ${cat}: ${names.join(", ")}`);
    }
  }

  if (profile.unique_differentiators?.length) {
    lines.push(`\nUnique differentiators: ${profile.unique_differentiators.join("; ")}`);
  }

  return lines.filter(Boolean).join("\n");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildJobContext(job: any): string {
  const lines: string[] = [
    `Title: ${job.title}`,
    `Company: ${job.company}`,
    job.location ? `Location: ${job.location}` : "",
    job.is_remote ? "Remote: yes" : "",
    job.experience_level ? `Experience level: ${job.experience_level}` : "",
    job.employment_type ? `Employment type: ${job.employment_type}` : "",
  ];

  if (job.requirements?.length) {
    lines.push(`\nRequirements:\n${job.requirements.map((r: string) => `- ${r}`).join("\n")}`);
  }
  if (job.nice_to_haves?.length) {
    lines.push(`\nNice to have:\n${job.nice_to_haves.map((r: string) => `- ${r}`).join("\n")}`);
  }
  if (job.technologies?.length) {
    lines.push(`\nTechnologies: ${job.technologies.join(", ")}`);
  }

  return lines.filter(Boolean).join("\n");
}
