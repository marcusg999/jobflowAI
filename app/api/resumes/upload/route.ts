import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  const profileName = formData.get("profile_name") as string | null;
  const careerTrackId = formData.get("career_track_id") as string | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (!profileName?.trim()) {
    return NextResponse.json({ error: "profile_name is required" }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json(
      { error: "Invalid file type. Only PDF and DOCX are accepted." },
      { status: 400 }
    );
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File too large. Maximum size is 10 MB." },
      { status: 400 }
    );
  }

  const ext = file.type === "application/pdf" ? "pdf" : "docx";
  const storageKey = `${user.id}/${crypto.randomUUID()}.${ext}`;

  const bytes = await file.arrayBuffer();
  const { error: storageError } = await supabase.storage
    .from("resumes")
    .upload(storageKey, bytes, { contentType: file.type });

  if (storageError) {
    console.error("Storage upload error:", storageError);
    return NextResponse.json({ error: "File upload failed" }, { status: 500 });
  }

  const { data: { publicUrl } } = supabase.storage
    .from("resumes")
    .getPublicUrl(storageKey);

  // Use admin client for the insert so the plan-limit trigger can run under
  // security definer without needing a service-role bypass.
  const admin = createAdminClient();
  const { data: profile, error: dbError } = await admin
    .from("resume_profiles")
    .insert({
      user_id: user.id,
      name: profileName.trim(),
      career_track_id: careerTrackId ?? null,
      raw_resume_url: publicUrl,
      ingestion_status: "pending",
    })
    .select()
    .single();

  if (dbError) {
    // Clean up the uploaded file on DB failure.
    await supabase.storage.from("resumes").remove([storageKey]);

    if (dbError.code === "P0001" && dbError.message?.includes("profile_limit_reached")) {
      return NextResponse.json(
        { error: "Profile limit reached. Upgrade your plan to add more profiles." },
        { status: 403 }
      );
    }
    console.error("Profile insert error:", dbError);
    return NextResponse.json({ error: "Failed to create profile" }, { status: 500 });
  }

  return NextResponse.json({
    profile_id: profile.id,
    raw_resume_url: publicUrl,
    status: "pending",
  });
}
