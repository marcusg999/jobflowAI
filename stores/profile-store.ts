import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ProfileStore {
  activeProfileId: string | null;
  setActiveProfileId: (id: string | null) => void;
}

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set) => ({
      activeProfileId: null,
      setActiveProfileId: (id) => set({ activeProfileId: id }),
    }),
    { name: "jobflowai-active-profile" }
  )
);
