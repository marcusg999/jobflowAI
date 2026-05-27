"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ResumeProfile } from "@/types/profiles";

interface ProfilesResponse {
  profiles: ResumeProfile[];
  total: number;
  plan_limit: number;
}

export function useProfiles() {
  return useQuery<ProfilesResponse>({
    queryKey: ["profiles"],
    queryFn: async () => {
      const res = await fetch("/api/profiles");
      if (!res.ok) throw new Error("Failed to fetch profiles");
      return res.json();
    },
  });
}

export function useDeleteProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profileId: string) => {
      const res = await fetch(`/api/profiles/${profileId}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Failed to delete profile");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
    },
  });
}
