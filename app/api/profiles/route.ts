import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profiles, error } = await supabase
    .from("resume_profiles")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Fetch the user's plan limit.
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("plan_tiers(max_profiles)")
    .eq("user_id", user.id)
    .in("status", ["active", "trialing"])
    .maybeSingle();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const planLimit: number = ((sub as any)?.plan_tiers)?.max_profiles ?? 1;

  return NextResponse.json({
    profiles: profiles ?? [],
    total: profiles?.length ?? 0,
    plan_limit: planLimit,
  });
}
