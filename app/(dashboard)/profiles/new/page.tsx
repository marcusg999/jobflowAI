"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ResumeUploader } from "@/components/profiles/ResumeUploader";
import { IngestionProgress } from "@/components/profiles/IngestionProgress";

type Step = "form" | "uploading" | "ingesting";

export default function NewProfilePage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("form");
  const [profileName, setProfileName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !profileName.trim()) return;

    setError(null);
    setStep("uploading");

    try {
      // Step 1: Upload the file and create the profile row.
      const formData = new FormData();
      formData.append("file", file);
      formData.append("profile_name", profileName.trim());

      const uploadRes = await fetch("/api/resumes/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) {
        setError(uploadData.error ?? "Upload failed");
        setStep("form");
        return;
      }

      const createdProfileId: string = uploadData.profile_id;
      setProfileId(createdProfileId);
      setStep("ingesting");

      // Step 2: Trigger Claude extraction (fire-and-forget; IngestionProgress polls).
      fetch(`/api/profiles/${createdProfileId}/ingest`, { method: "POST" }).catch(
        console.error
      );
    } catch {
      setError("Something went wrong. Please try again.");
      setStep("form");
    }
  }

  if (step === "ingesting" && profileId) {
    return (
      <div className="max-w-lg mx-auto">
        <h1 className="text-2xl font-semibold text-gray-900 mb-6">Building your profile</h1>
        <div className="bg-white border border-gray-200 rounded-xl p-8">
          <IngestionProgress profileId={profileId} />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-semibold text-gray-900 mb-1">Add resume profile</h1>
      <p className="text-sm text-gray-500 mb-6">
        Upload a resume and Claude will extract your career profile automatically.
      </p>

      <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-6 space-y-5">
        <div>
          <label htmlFor="profileName" className="block text-sm font-medium text-gray-700 mb-1">
            Profile name
          </label>
          <input
            id="profileName"
            type="text"
            required
            placeholder="e.g. Software Engineer, Art Handler"
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Resume file</label>
          <ResumeUploader
            onFileSelected={setFile}
            disabled={step === "uploading"}
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex-1 border border-gray-300 text-gray-700 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!file || !profileName.trim() || step === "uploading"}
            className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {step === "uploading" ? "Uploading…" : "Upload & extract"}
          </button>
        </div>
      </form>
    </div>
  );
}
