"use client";

import { useRouter } from "next/navigation";
import { useIngestionStatus } from "@/hooks/useIngestionStatus";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { useState } from "react";

interface IngestionProgressProps {
  profileId: string;
}

export function IngestionProgress({ profileId }: IngestionProgressProps) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  useIngestionStatus({
    profileId,
    onComplete: () => {
      setDone(true);
      setTimeout(() => router.push(`/profiles/${profileId}`), 1200);
    },
    onError: (msg) => setFailed(msg),
  });

  if (failed) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <AlertCircle className="w-10 h-10 text-red-500" />
        <p className="font-medium text-gray-900">Extraction failed</p>
        <p className="text-sm text-gray-500 max-w-sm">{failed}</p>
        <button
          onClick={() => router.push("/profiles/new")}
          className="text-sm text-blue-600 hover:text-blue-500 mt-2"
        >
          Try again
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <CheckCircle className="w-10 h-10 text-green-500" />
        <p className="font-medium text-gray-900">Profile extracted successfully</p>
        <p className="text-sm text-gray-500">Redirecting to your profile…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
      <p className="font-medium text-gray-900">Extracting your profile</p>
      <p className="text-sm text-gray-500">
        Claude is reading your resume and building your career profile.
        This takes about 15–30 seconds.
      </p>
    </div>
  );
}
