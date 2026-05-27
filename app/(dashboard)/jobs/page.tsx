"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useJobs } from "@/hooks/useJobs";
import { JobList } from "@/components/jobs/JobList";
import { JobFilters } from "@/components/jobs/JobFilters";
import { ScrapeForm } from "@/components/jobs/ScrapeForm";
import { useProfileStore } from "@/stores/profile-store";
import type { ScrapeResponse } from "@/types/jobs";

interface FilterState {
  minScore: number;
  isRemote: boolean | null;
  employmentType: string;
}

export default function JobsPage() {
  const activeProfileId = useProfileStore((s) => s.activeProfileId);
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<FilterState>({
    minScore: 0,
    isRemote: null,
    employmentType: "",
  });

  const { data, isLoading, error } = useJobs({
    profileId: activeProfileId ?? undefined,
    minScore: filters.minScore || undefined,
    isRemote: filters.isRemote,
    employmentType: filters.employmentType || undefined,
  });

  function handleScrapeComplete(result: ScrapeResponse) {
    queryClient.invalidateQueries({ queryKey: ["jobs"] });
    console.log(`Scraped: ${result.queued} new, ${result.skipped} skipped`);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Jobs</h1>
        {data && (
          <p className="text-sm text-gray-500">{data.total} listing{data.total !== 1 ? "s" : ""}</p>
        )}
      </div>

      {activeProfileId ? (
        <ScrapeForm profileId={activeProfileId} onComplete={handleScrapeComplete} />
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          Select a profile to start scraping jobs.
        </div>
      )}

      <div className="flex gap-6 items-start">
        <aside className="w-56 shrink-0">
          <JobFilters filters={filters} onChange={setFilters} />
        </aside>
        <div className="flex-1 min-w-0">
          <JobList
            jobs={data?.jobs ?? []}
            isLoading={isLoading}
            error={error}
          />
        </div>
      </div>
    </div>
  );
}
