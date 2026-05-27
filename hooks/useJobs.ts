"use client";

import { useQuery } from "@tanstack/react-query";
import type { JobWithScore } from "@/types/jobs";

interface JobsResponse {
  jobs: JobWithScore[];
  total: number;
  page: number;
}

interface JobsFilter {
  profileId?: string;
  minScore?: number;
  isRemote?: boolean | null;
  employmentType?: string;
  page?: number;
}

export function useJobs(filters: JobsFilter = {}) {
  const params = new URLSearchParams();
  if (filters.profileId) params.set("profile_id", filters.profileId);
  if (filters.minScore) params.set("min_score", String(filters.minScore));
  if (filters.isRemote === true) params.set("is_remote", "true");
  if (filters.employmentType) params.set("employment_type", filters.employmentType);
  if (filters.page) params.set("page", String(filters.page));

  return useQuery<JobsResponse>({
    queryKey: ["jobs", filters],
    queryFn: async () => {
      const res = await fetch(`/api/jobs?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch jobs");
      return res.json();
    },
  });
}

export function useJob(jobId: string | null) {
  return useQuery<{ job: JobWithScore }>({
    queryKey: ["job", jobId],
    queryFn: async () => {
      const res = await fetch(`/api/jobs/${jobId}`);
      if (!res.ok) throw new Error("Failed to fetch job");
      return res.json();
    },
    enabled: !!jobId,
  });
}
