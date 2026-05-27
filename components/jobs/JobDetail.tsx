"use client";

import { useState } from "react";
import { ExternalLink, MapPin, Building2, Loader2 } from "lucide-react";
import { JobScoreBadge } from "./JobScoreBadge";
import type { JobWithScore } from "@/types/jobs";

interface JobDetailProps {
  job: JobWithScore;
  profileId: string;
  onScored: (score: { match_score: number; match_rationale: string; package_id: string }) => void;
}

export function JobDetail({ job, profileId, onScored }: JobDetailProps) {
  const [isScoring, setIsScoring] = useState(false);
  const [scoreError, setScoreError] = useState<string | null>(null);

  async function handleScore() {
    setIsScoring(true);
    setScoreError(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile_id: profileId }),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Scoring failed");
      }
      const result = await res.json();
      onScored(result);
    } catch (err) {
      setScoreError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setIsScoring(false);
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">{job.title}</h2>
          <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
            <span className="flex items-center gap-1"><Building2 className="w-4 h-4" />{job.company}</span>
            {job.location && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{job.location}</span>}
            {job.is_remote && <span className="text-blue-600 font-medium">Remote</span>}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <JobScoreBadge score={job.match_score} />
          <a
            href={job.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-gray-600"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {job.match_rationale && (
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-sm font-medium text-blue-800 mb-1">Match analysis</p>
          <p className="text-sm text-blue-700">{job.match_rationale}</p>
        </div>
      )}

      {!job.match_score && (
        <div>
          <button
            onClick={handleScore}
            disabled={isScoring}
            className="inline-flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {isScoring && <Loader2 className="w-4 h-4 animate-spin" />}
            {isScoring ? "Scoring…" : "Score against my profile"}
          </button>
          {scoreError && <p className="text-xs text-red-600 mt-2">{scoreError}</p>}
        </div>
      )}

      {job.requirements.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Requirements</h3>
          <ul className="space-y-1">
            {job.requirements.map((req, i) => (
              <li key={i} className="flex gap-2 text-sm text-gray-600">
                <span className="text-gray-300 shrink-0">•</span>
                {req}
              </li>
            ))}
          </ul>
        </div>
      )}

      {job.nice_to_haves.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Nice to have</h3>
          <ul className="space-y-1">
            {job.nice_to_haves.map((req, i) => (
              <li key={i} className="flex gap-2 text-sm text-gray-600">
                <span className="text-gray-300 shrink-0">◦</span>
                {req}
              </li>
            ))}
          </ul>
        </div>
      )}

      {job.technologies.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Technologies</h3>
          <div className="flex flex-wrap gap-2">
            {job.technologies.map((t) => (
              <span key={t} className="text-xs bg-blue-50 text-blue-700 rounded-full px-2.5 py-1">
                {t}
              </span>
            ))}
          </div>
        </div>
      )}

      {job.salary_min && (
        <div className="text-sm text-gray-600">
          <span className="font-medium">Salary: </span>
          {job.salary_min.toLocaleString()} – {job.salary_max?.toLocaleString() ?? "?"} {job.salary_currency ?? "USD"}
        </div>
      )}
    </div>
  );
}
