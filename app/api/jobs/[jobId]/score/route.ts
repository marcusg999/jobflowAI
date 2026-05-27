import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { scoreJobMatch } from "@/lib/anthropic/prompts/job-scoring";
import { parseJobScore } from "@/lib/anthropic/parsers/scoring-parser";

export const runtime = "nodejs";

type Params = { params: Promise<{ jobId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { jobId } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { profile_id: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { profile_id } = body;
  if (!profile_id) {
    return NextResponse.json({ error: "profile_id is required" }, { status: 400 });
  }

  // Check for existing package
  const { data: existing } = await supabase
    .from("application_packages")
    .select("id, match_score, match_rationale, status")
    .eq("job_listing_id", jobId)
    .eq("profile_id", profile_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing?.match_score !== null && existing?.match_score !== undefined) {
    return NextResponse.json({
      package_id: existing.id,
      match_score: existing.match_score,
      match_rationale: existing.match_rationale,
    });
  }

  // Fetch job and profile data in parallel (child tables fetched separately to avoid PostgREST join typing)
  const [jobResult, profileResult, experienceResult, educationResult, skillsResult] = await Promise.all([
    supabase.from("job_listings").select("*").eq("id", jobId).single(),
    supabase.from("resume_profiles").select("*").eq("id", profile_id).eq("user_id", user.id).single(),
    supabase.from("experience_blocks").select("*").eq("profile_id", profile_id).order("sort_order"),
    supabase.from("education").select("*").eq("profile_id", profile_id).order("sort_order"),
    supabase.from("skills").select("*").eq("profile_id", profile_id),
  ]);

  if (jobResult.error || !jobResult.data) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (profileResult.error || !profileResult.data) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const job = jobResult.data;
  const profile = {
    ...profileResult.data,
    experience_blocks: experienceResult.data ?? [],
    education: educationResult.data ?? [],
    skills: skillsResult.data ?? [],
  };

  const profileContext = buildProfileContext(profile);
  const jobContext = buildJobContext(job);

  let rawScore: string;
  try {
    rawScore = await scoreJobMatch(profileContext, jobContext);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Claude API error";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const score = parseJobScore(rawScore);

  const { data: pkg, error: upsertError } = await admin
    .from("application_packages")
    .upsert(
      {
        user_id: user.id,
        profile_id,
        job_listing_id: jobId,
        match_score: score.match_score,
        match_rationale: score.match_rationale,
        status: "scored",
      },
      { onConflict: "profile_id,job_listing_id" }
    )
    .select("id")
    .single();

  if (upsertError || !pkg) {
    return NextResponse.json({ error: "Failed to save score" }, { status: 500 });
  }

  return NextResponse.json({
    package_id: pkg.id,
    match_score: score.match_score,
    match_rationale: score.match_rationale,
    strengths: score.strengths,
    gaps: score.gaps,
  });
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
