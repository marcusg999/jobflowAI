import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const profileId = searchParams.get("profile_id");
  const minScore = searchParams.get("min_score");
  const status = searchParams.get("status");
  const isRemote = searchParams.get("is_remote");
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") ?? "20")));
  const offset = (page - 1) * limit;

  // Build job listings query joined with the user's application_packages for scores
  let query = supabase
    .from("job_listings")
    .select(`
      *,
      application_packages!left (
        id,
        match_score,
        match_rationale,
        status,
        profile_id
      )
    `, { count: "exact" })
    .eq("scrape_status", "scraped")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (isRemote === "true") {
    query = query.eq("is_remote", true);
  }

  const { data, count, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let jobs = (data ?? []).map((row: any) => {
    const pkg = Array.isArray(row.application_packages)
      ? row.application_packages.find((p: { profile_id: string }) => p.profile_id === profileId) ?? row.application_packages[0]
      : row.application_packages;

    return {
      ...row,
      application_packages: undefined,
      match_score: pkg?.match_score ?? null,
      match_rationale: pkg?.match_rationale ?? null,
      package_id: pkg?.id ?? null,
      package_status: pkg?.status ?? null,
    };
  });

  if (minScore) {
    const min = parseFloat(minScore);
    jobs = jobs.filter((j: { match_score: number | null }) => j.match_score !== null && j.match_score >= min);
  }

  if (status) {
    jobs = jobs.filter((j: { package_status: string | null }) => j.package_status === status);
  }

  return NextResponse.json({
    jobs,
    total: count ?? 0,
    page,
  });
}
