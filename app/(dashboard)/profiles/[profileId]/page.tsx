"use client";

import { use } from "react";
import Link from "next/link";
import { useProfile } from "@/hooks/useProfile";
import { ExperienceEditor } from "@/components/profiles/ExperienceEditor";
import { EducationEditor } from "@/components/profiles/EducationEditor";
import { SkillsEditor } from "@/components/profiles/SkillsEditor";
import { Loader2, Pencil, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import type { ExperienceBlock } from "@/types/profiles";

export default function ProfileDetailPage({
  params,
}: {
  params: Promise<{ profileId: string }>;
}) {
  const { profileId } = use(params);
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useProfile(profileId);

  async function handleExperienceUpdate(update: Partial<ExperienceBlock> & { id: string }) {
    const supabase = createClient();
    await supabase.from("experience_blocks").update(update).eq("id", update.id);
    queryClient.invalidateQueries({ queryKey: ["profile", profileId] });
  }

  async function handleExperienceDelete(id: string) {
    const supabase = createClient();
    await supabase.from("experience_blocks").delete().eq("id", id);
    queryClient.invalidateQueries({ queryKey: ["profile", profileId] });
  }

  async function handleEducationDelete(id: string) {
    const supabase = createClient();
    await supabase.from("education").delete().eq("id", id);
    queryClient.invalidateQueries({ queryKey: ["profile", profileId] });
  }

  async function handleSkillDelete(id: string) {
    const supabase = createClient();
    await supabase.from("skills").delete().eq("id", id);
    queryClient.invalidateQueries({ queryKey: ["profile", profileId] });
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return <p className="text-sm text-red-600">Profile not found.</p>;
  }

  const { profile, experience, education, certifications, skills } = data;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-2 mb-6">
        <Link href="/profiles" className="text-gray-400 hover:text-gray-600">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-semibold text-gray-900 flex-1">{profile.name}</h1>
        <Link
          href={`/profiles/${profileId}/edit`}
          className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-blue-600 border border-gray-300 rounded-lg px-3 py-1.5 transition-colors"
        >
          <Pencil className="w-4 h-4" /> Edit
        </Link>
      </div>

      {profile.headline && (
        <p className="text-base text-gray-700 font-medium mb-1">{profile.headline}</p>
      )}
      {profile.summary && (
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">{profile.summary}</p>
      )}

      <div className="space-y-8">
        <ExperienceEditor
          experience={experience}
          onUpdate={handleExperienceUpdate}
          onDelete={handleExperienceDelete}
        />
        <EducationEditor
          education={education}
          onDelete={handleEducationDelete}
        />
        <SkillsEditor
          skills={skills}
          onDelete={handleSkillDelete}
        />

        {certifications.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Certifications</h3>
            {certifications.map((cert) => (
              <div key={cert.id} className="text-sm text-gray-700 border border-gray-200 rounded-lg px-4 py-3">
                <span className="font-medium">{cert.name}</span>
                {cert.issuer && <span className="text-gray-500"> · {cert.issuer}</span>}
                {cert.issue_date && <span className="text-gray-400 ml-2">{cert.issue_date}</span>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
