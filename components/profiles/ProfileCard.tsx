"use client";

import Link from "next/link";
import type { ResumeProfile } from "@/types/profiles";
import { FileText, CheckCircle, Clock, AlertCircle, Loader2 } from "lucide-react";

interface ProfileCardProps {
  profile: ResumeProfile;
  onDelete?: (id: string) => void;
}

const STATUS_CONFIG = {
  pending:    { icon: Clock,       color: "text-gray-400",  label: "Pending" },
  processing: { icon: Loader2,     color: "text-blue-500",  label: "Processing" },
  completed:  { icon: CheckCircle, color: "text-green-500", label: "Ready" },
  failed:     { icon: AlertCircle, color: "text-red-500",   label: "Failed" },
};

export function ProfileCard({ profile, onDelete }: ProfileCardProps) {
  const status = STATUS_CONFIG[profile.ingestion_status];
  const StatusIcon = status.icon;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-200 hover:shadow-sm transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5 text-blue-600" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-gray-900 truncate">{profile.name}</h3>
              {profile.is_default && (
                <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium flex-shrink-0">
                  Default
                </span>
              )}
            </div>
            {profile.headline && (
              <p className="text-sm text-gray-500 truncate mt-0.5">{profile.headline}</p>
            )}
            <div className={`flex items-center gap-1 mt-1.5 text-xs ${status.color}`}>
              <StatusIcon className={`w-3.5 h-3.5 ${profile.ingestion_status === "processing" ? "animate-spin" : ""}`} />
              {status.label}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {profile.ingestion_status === "completed" && (
            <Link
              href={`/profiles/${profile.id}`}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              View
            </Link>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(profile.id)}
              className="text-sm text-gray-400 hover:text-red-500 transition-colors"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
