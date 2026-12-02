/** "Match a job to courses" state, kept in localStorage so a refresh doesn't lose work. */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_COLLEGE } from "./sample";
import type { JobMatchState } from "./types";

export const JOBS_STORE_KEY = "varia.jobs.v1";

export const EMPTY_JOB: JobMatchState = {
  step: "job",
  college: { ...DEFAULT_COLLEGE },
  jobText: "",
  jobTitle: "",
  employer: "",
  skills: [],
  findings: null,
  draft: null,
};

interface JobStore extends JobMatchState {
  set: (patch: Partial<JobMatchState>) => void;
  reset: () => void;
}

const safeStorage = createJSONStorage(() => {
  try {
    const k = "__varia_jobs_probe";
    localStorage.setItem(k, "1");
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    const mem = new Map<string, string>();
    return { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  }
});

export const useJobs = create<JobStore>()(
  persist(
    (set) => ({
      ...EMPTY_JOB,
      set: (patch) => set(patch),
      reset: () => set({ ...EMPTY_JOB, college: { ...EMPTY_JOB.college } }),
    }),
    { name: JOBS_STORE_KEY, version: 1, storage: safeStorage, partialize: ({ set: _s, reset: _r, ...rest }) => rest },
  ),
);
