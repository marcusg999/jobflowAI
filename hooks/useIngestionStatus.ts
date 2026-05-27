"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { IngestionStatus } from "@/types/profiles";

interface UseIngestionStatusOptions {
  profileId: string;
  onComplete?: () => void;
  onError?: (message: string) => void;
}

// Polls GET /api/profiles/:id every 2s until ingestion_status is terminal.
// Exponential back-off: 2s → 4s → 8s, capped at 8s.
export function useIngestionStatus({ profileId, onComplete, onError }: UseIngestionStatusOptions) {
  const queryClient = useQueryClient();
  const intervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptsRef = useRef(0);
  const isActiveRef = useRef(true);

  useEffect(() => {
    isActiveRef.current = true;
    attemptsRef.current = 0;

    async function poll() {
      if (!isActiveRef.current) return;

      try {
        const res = await fetch(`/api/profiles/${profileId}`);
        if (!res.ok) throw new Error("Polling request failed");
        const data = await res.json();
        const status: IngestionStatus = data.profile?.ingestion_status;

        if (status === "completed") {
          queryClient.invalidateQueries({ queryKey: ["profile", profileId] });
          queryClient.invalidateQueries({ queryKey: ["profiles"] });
          onComplete?.();
          return;
        }

        if (status === "failed") {
          onError?.(data.profile?.ingestion_error ?? "Ingestion failed");
          return;
        }

        // Still pending/processing — schedule next poll with back-off.
        attemptsRef.current += 1;
        const delay = Math.min(2000 * Math.pow(2, Math.min(attemptsRef.current - 1, 2)), 8000);
        intervalRef.current = setTimeout(poll, delay);
      } catch (err) {
        if (!isActiveRef.current) return;
        attemptsRef.current += 1;
        const delay = Math.min(2000 * Math.pow(2, Math.min(attemptsRef.current - 1, 2)), 8000);
        intervalRef.current = setTimeout(poll, delay);
      }
    }

    // Start first poll immediately.
    poll();

    return () => {
      isActiveRef.current = false;
      if (intervalRef.current) clearTimeout(intervalRef.current);
    };
  }, [profileId, queryClient, onComplete, onError]);
}
