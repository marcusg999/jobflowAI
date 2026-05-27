import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parsePdf } from "@/lib/documents/pdf-parser";
import { parseDocx } from "@/lib/documents/docx-parser";
import { extractResumeProfile } from "@/lib/anthropic/prompts/resume-extraction";
import { parseExtraction } from "@/lib/anthropic/parsers/extraction-parser";

// Node runtime required for pdf-parse and mammoth.
export const runtime = "nodejs";

type Params = { params: Promise<{ profileId: string }> };

export async function POST(_request: NextRequest, { params }: Params) {
  const { profileId } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile, error: fetchError } = await supabase
    .from("resume_profiles")
    .select("id, raw_resume_url, ingestion_status")
    .eq("id", profileId)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }
  if (profile.ingestion_status === "processing") {
    return NextResponse.json({ error: "Ingestion already in progress" }, { status: 409 });
  }
  if (!profile.raw_resume_url) {
    return NextResponse.json({ error: "No resume file attached to this profile" }, { status: 400 });
  }

  // Mark as processing immediately.
  await admin
    .from("resume_profiles")
    .update({ ingestion_status: "processing", ingestion_error: null })
    .eq("id", profileId);

  // Run the full ingestion pipeline.
  try {
    // 1. Fetch the file bytes from Supabase Storage.
    const url = new URL(profile.raw_resume_url);
    const pathParts = url.pathname.split("/storage/v1/object/public/resumes/");
    const storagePath = pathParts[1];
    if (!storagePath) throw new Error("Could not parse storage path from URL");

    const { data: fileData, error: downloadError } = await supabase.storage
      .from("resumes")
      .download(storagePath);
    if (downloadError || !fileData) throw new Error("Failed to download resume file");

    const buffer = Buffer.from(await fileData.arrayBuffer());

    // 2. Extract raw text based on file type.
    const isPdf = storagePath.endsWith(".pdf");
    const rawText = isPdf ? await parsePdf(buffer) : await parseDocx(buffer);

    if (rawText.length < 100) {
      throw new Error(
        "Extracted text is too short — the file may be image-based or have copy protection. " +
        "Try pasting your resume text manually."
      );
    }

    // 3. Store raw text for re-extraction without re-upload.
    await admin
      .from("resume_profiles")
      .update({ raw_resume_text: rawText })
      .eq("id", profileId);

    // 4. Send to Claude for structured extraction.
    const rawJson = await extractResumeProfile(rawText);
    const extracted = parseExtraction(rawJson);

    // 5. Bulk insert child records in a single transaction via admin client.
    // Delete existing child records first (safe re-ingestion).
    await Promise.all([
      admin.from("experience_blocks").delete().eq("profile_id", profileId),
      admin.from("education").delete().eq("profile_id", profileId),
      admin.from("certifications").delete().eq("profile_id", profileId),
      admin.from("skills").delete().eq("profile_id", profileId),
    ]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const insertPromises: PromiseLike<any>[] = [];

    if (extracted.experience_blocks.length > 0) {
      insertPromises.push(
        admin.from("experience_blocks").insert(
          extracted.experience_blocks.map((exp, i) => ({
            profile_id: profileId,
            user_id: user.id,
            company: exp.company,
            title: exp.title,
            location: exp.location,
            start_date: exp.start_date,
            end_date: exp.end_date,
            is_current: exp.is_current,
            bullets: exp.bullets,
            technologies: exp.technologies,
            sort_order: i,
          }))
        )
      );
    }

    if (extracted.education.length > 0) {
      insertPromises.push(
        admin.from("education").insert(
          extracted.education.map((edu, i) => ({
            profile_id: profileId,
            user_id: user.id,
            institution: edu.institution,
            degree: edu.degree,
            field_of_study: edu.field_of_study,
            start_date: edu.start_date,
            end_date: edu.end_date,
            gpa: edu.gpa,
            honors: edu.honors,
            sort_order: i,
          }))
        )
      );
    }

    if (extracted.certifications.length > 0) {
      insertPromises.push(
        admin.from("certifications").insert(
          extracted.certifications.map((cert) => ({
            profile_id: profileId,
            user_id: user.id,
            name: cert.name,
            issuer: cert.issuer,
            issue_date: cert.issue_date,
            expiry_date: cert.expiry_date,
            credential_id: cert.credential_id,
            credential_url: cert.credential_url,
          }))
        )
      );
    }

    // Flatten skills from all three categories.
    const allSkills = [
      ...extracted.skills.technical.map((s) => ({ name: s, category: "language" as const })),
      ...extracted.skills.tools.map((s) => ({ name: s, category: "tool" as const })),
      ...extracted.skills.soft.map((s) => ({ name: s, category: "soft" as const })),
    ];
    if (allSkills.length > 0) {
      insertPromises.push(
        admin.from("skills").insert(
          allSkills.map((s) => ({
            profile_id: profileId,
            user_id: user.id,
            name: s.name,
            category: s.category,
          }))
        )
      );
    }

    await Promise.all(insertPromises);

    // 6. Update profile with extracted top-level fields.
    await admin
      .from("resume_profiles")
      .update({
        headline: extracted.headline,
        summary: extracted.summary,
        years_experience: extracted.years_experience,
        unique_differentiators: extracted.unique_differentiators,
        voice_sample: extracted.voice_sample,
        ingestion_status: "completed",
        ingestion_error: null,
      })
      .eq("id", profileId);

    return NextResponse.json({ profile_id: profileId, ingestion_status: "completed" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error during ingestion";
    console.error(`Ingestion failed for profile ${profileId}:`, message);

    await admin
      .from("resume_profiles")
      .update({ ingestion_status: "failed", ingestion_error: message })
      .eq("id", profileId);

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
