// Which project this browser is working on. Kept in localStorage so a reload reopens it.
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SessionState {
  projectId: string | null;
  setProject: (projectId: string | null) => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      projectId: null,
      setProject(projectId) {
        set({ projectId: projectId });
      },
    }),
    { name: "mesora-session" },
  ),
);
