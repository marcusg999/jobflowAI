import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ jobId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { jobId } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: job, error } = await supabase
    .from("job_listings")
    .select("*")
    .eq("id", jobId)
    .single();

  if (error || !job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  // Fetch the user's package for this job if it exists
  const { data: pkg } = await supabase
    .from("application_packages")
    .select("id, match_score, match_rationale, status")
    .eq("job_listing_id", jobId)
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({
    job: {
      ...job,
      match_score: pkg?.match_score ?? null,
      match_rationale: pkg?.match_rationale ?? null,
      package_id: pkg?.id ?? null,
      package_status: pkg?.status ?? null,
    },
  });
}
