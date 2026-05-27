import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ profileId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { profileId } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [profileRes, experienceRes, educationRes, certificationsRes, skillsRes] =
    await Promise.all([
      supabase.from("resume_profiles").select("*").eq("id", profileId).eq("user_id", user.id).single(),
      supabase.from("experience_blocks").select("*").eq("profile_id", profileId).order("sort_order"),
      supabase.from("education").select("*").eq("profile_id", profileId).order("sort_order"),
      supabase.from("certifications").select("*").eq("profile_id", profileId).order("created_at"),
      supabase.from("skills").select("*").eq("profile_id", profileId).order("created_at"),
    ]);

  if (profileRes.error || !profileRes.data) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  return NextResponse.json({
    profile: profileRes.data,
    experience: experienceRes.data ?? [],
    education: educationRes.data ?? [],
    certifications: certificationsRes.data ?? [],
    skills: skillsRes.data ?? [],
  });
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { profileId } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    name, headline, summary, target_roles, target_locations,
    remote_preference, career_track_id, is_default,
  } = body;

  // If setting as default, clear the flag on all other profiles first.
  if (is_default === true) {
    await supabase
      .from("resume_profiles")
      .update({ is_default: false })
      .eq("user_id", user.id)
      .neq("id", profileId);
  }

  const { data: profile, error } = await supabase
    .from("resume_profiles")
    .update({
      ...(name !== undefined && { name }),
      ...(headline !== undefined && { headline }),
      ...(summary !== undefined && { summary }),
      ...(target_roles !== undefined && { target_roles }),
      ...(target_locations !== undefined && { target_locations }),
      ...(remote_preference !== undefined && { remote_preference }),
      ...(career_track_id !== undefined && { career_track_id }),
      ...(is_default !== undefined && { is_default }),
    })
    .eq("id", profileId)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  return NextResponse.json({ profile });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { profileId } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Fetch the raw_resume_url before deleting so we can remove the file.
  const { data: profile } = await supabase
    .from("resume_profiles")
    .select("raw_resume_url")
    .eq("id", profileId)
    .eq("user_id", user.id)
    .single();

  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const { error } = await supabase
    .from("resume_profiles")
    .delete()
    .eq("id", profileId)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Delete the file from storage (best-effort — don't fail if already gone).
  if (profile.raw_resume_url) {
    const url = new URL(profile.raw_resume_url);
    const pathParts = url.pathname.split("/storage/v1/object/public/resumes/");
    if (pathParts[1]) {
      await supabase.storage.from("resumes").remove([pathParts[1]]);
    }
  }

  // Clear active_profile_id on users table if this was the active profile.
  await supabase
    .from("users")
    .update({ active_profile_id: null })
    .eq("id", user.id)
    .eq("active_profile_id", profileId);

  return NextResponse.json({ success: true });
}
