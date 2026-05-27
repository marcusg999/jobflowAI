"use client";

import { JobCard } from "./JobCard";
import { Loader2 } from "lucide-react";
import type { JobWithScore } from "@/types/jobs";

interface JobListProps {
  jobs: JobWithScore[];
  isLoading: boolean;
  error: Error | null;
}

export function JobList({ jobs, isLoading, error }: JobListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-red-600">Failed to load jobs: {error.message}</p>;
  }

  if (!jobs.length) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p className="text-sm">No jobs yet. Add some URLs above to get started.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {jobs.map((job) => (
        <JobCard key={job.id} job={job} />
      ))}
    </div>
  );
}
