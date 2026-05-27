"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useJob } from "@/hooks/useJobs";
import { JobDetail } from "@/components/jobs/JobDetail";
import { useProfileStore } from "@/stores/profile-store";

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = use(params);
  const activeProfileId = useProfileStore((s) => s.activeProfileId);
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useJob(jobId);

  function handleScored(result: { match_score: number; match_rationale: string; package_id: string }) {
    queryClient.invalidateQueries({ queryKey: ["job", jobId] });
    queryClient.invalidateQueries({ queryKey: ["jobs"] });
    console.log("Scored:", result);
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return <p className="text-sm text-red-600">Job not found.</p>;
  }

  return (
    <div className="max-w-2xl space-y-4">
      <Link href="/jobs" className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-gray-600">
        <ArrowLeft className="w-4 h-4" />
        Back to jobs
      </Link>

      <JobDetail
        job={data.job}
        profileId={activeProfileId ?? ""}
        onScored={handleScored}
      />
    </div>
  );
}
