import Link from "next/link";
import { MapPin, Building2, Clock } from "lucide-react";
import { JobScoreBadge } from "./JobScoreBadge";
import type { JobWithScore } from "@/types/jobs";

interface JobCardProps {
  job: JobWithScore;
}

export function JobCard({ job }: JobCardProps) {
  return (
    <Link
      href={`/jobs/${job.id}`}
      className="block bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-300 hover:shadow-sm transition-all"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate">{job.title}</p>
          <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" />
              {job.company}
            </span>
            {job.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {job.location}
              </span>
            )}
            {job.is_remote && (
              <span className="text-blue-600 text-xs font-medium">Remote</span>
            )}
          </div>
        </div>
        <JobScoreBadge score={job.match_score} size="sm" />
      </div>

      <div className="flex items-center gap-2 mt-3">
        {job.employment_type && (
          <span className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">
            <Clock className="w-3 h-3" />
            {job.employment_type}
          </span>
        )}
        {job.technologies.slice(0, 3).map((t) => (
          <span key={t} className="text-xs bg-blue-50 text-blue-700 rounded-full px-2 py-0.5">
            {t}
          </span>
        ))}
        {job.technologies.length > 3 && (
          <span className="text-xs text-gray-400">+{job.technologies.length - 3}</span>
        )}
      </div>
    </Link>
  );
}
