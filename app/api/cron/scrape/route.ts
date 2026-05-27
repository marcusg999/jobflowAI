import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { scrapeJobUrl } from "@/lib/firecrawl/scraper";
import { parseJobStructure } from "@/lib/firecrawl/parser";
import { scrapeQueue } from "@/lib/queue/job-scrape-queue";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const cronSecret = request.headers.get("x-cron-secret");
  if (cronSecret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  // Fetch active users with digest enabled (max 10 per invocation)
  const { data: users, error: usersError } = await admin
    .from("users")
    .select("id, active_profile_id")
    .eq("email_digest_enabled", true)
    .not("active_profile_id", "is", null)
    .limit(10);

  if (usersError || !users?.length) {
    return NextResponse.json({ users_processed: 0, jobs_queued: 0 });
  }

  const profileIds = users.map((u) => u.active_profile_id).filter(Boolean) as string[];

  // Fetch career tracks for these profiles
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: profilesRaw } = await admin
    .from("resume_profiles")
    .select("id, user_id, career_track_id")
    .in("id", profileIds);

  // Fetch career tracks separately to avoid PostgREST join typing issues
  const trackIds = (profilesRaw ?? []).map((p) => p.career_track_id).filter(Boolean) as string[];
  const { data: tracks } = trackIds.length
    ? await admin.from("career_tracks").select("id, scrape_keywords").in("id", trackIds)
    : { data: [] };

  const trackMap = new Map((tracks ?? []).map((t) => [t.id, t.scrape_keywords as string[]]));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const profiles: any[] = (profilesRaw ?? []).map((p) => ({
    ...p,
    scrape_keywords: p.career_track_id ? (trackMap.get(p.career_track_id) ?? []) : [],
  }));

  let jobsQueued = 0;

  for (const profile of profiles) {
    const keywords: string[] = profile.scrape_keywords ?? [];
    if (!keywords.length) continue;

    // Use keywords to build search URLs (simplified: Google Jobs search)
    const searchUrls = keywords.slice(0, 3).map(
      (kw) => `https://www.google.com/search?q=${encodeURIComponent(kw + " jobs")}+site:greenhouse.io+OR+site:lever.co+OR+site:workday.com`
    );

    for (const url of searchUrls) {
      // Deduplicate
      const { data: existing } = await admin
        .from("job_listings")
        .select("id")
        .eq("source_url", url)
        .maybeSingle();

      if (existing) continue;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const user = users.find((u: any) => u.active_profile_id === profile.id);
      if (!user) continue;

      const { data: newJob } = await admin
        .from("job_listings")
        .insert({
          source_url: url,
          title: "Pending",
          company: "Pending",
          scrape_status: "pending",
          scraped_by_user_id: user.id,
        })
        .select("id")
        .single();

      if (!newJob) continue;
      jobsQueued++;

      scrapeQueue.add(async () => {
        try {
          const rawText = await scrapeJobUrl(url);
          const { structured, updates } = await parseJobStructure(rawText, url, url);
          await admin
            .from("job_listings")
            .update({
              ...updates,
              description_raw: rawText,
              description_structured: structured as unknown as import("@/types/database").Json,
              scrape_status: "scraped",
              scraped_at: new Date().toISOString(),
            })
            .eq("id", newJob.id);
        } catch (err) {
          const message = err instanceof Error ? err.message : "scrape_failed";
          await admin
            .from("job_listings")
            .update({ scrape_status: "failed", scrape_error: message })
            .eq("id", newJob.id);
        }
      });
    }
  }

  return NextResponse.json({ users_processed: users.length, jobs_queued: jobsQueued });
}
