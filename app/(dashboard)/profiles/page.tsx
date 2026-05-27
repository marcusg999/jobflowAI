"use client";

import Link from "next/link";
import { useProfiles, useDeleteProfile } from "@/hooks/useProfiles";
import { ProfileCard } from "@/components/profiles/ProfileCard";
import { Plus, Loader2 } from "lucide-react";

export default function ProfilesPage() {
  const { data, isLoading, error } = useProfiles();
  const deleteProfile = useDeleteProfile();

  const atLimit =
    data?.plan_limit !== -1 &&
    (data?.total ?? 0) >= (data?.plan_limit ?? 1);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <p className="text-sm text-red-600">Failed to load profiles. Please refresh.</p>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Resume Profiles</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {data?.total ?? 0} of {data?.plan_limit === -1 ? "unlimited" : data?.plan_limit} profiles used
          </p>
        </div>
        <Link
          href={atLimit ? "/settings/billing" : "/profiles/new"}
          className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg transition-colors ${
            atLimit
              ? "bg-gray-100 text-gray-500 cursor-not-allowed"
              : "bg-blue-600 text-white hover:bg-blue-700"
          }`}
        >
          <Plus className="w-4 h-4" />
          {atLimit ? "Upgrade to add more" : "Add profile"}
        </Link>
      </div>

      {data?.profiles.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-gray-300 rounded-xl">
          <p className="text-gray-500 text-sm mb-3">No profiles yet.</p>
          <Link
            href="/profiles/new"
            className="text-sm text-blue-600 hover:text-blue-500 font-medium"
          >
            Upload your first resume →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {data?.profiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              onDelete={(id) => deleteProfile.mutate(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
