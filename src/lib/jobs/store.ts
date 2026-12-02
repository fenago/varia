/** "Match a job to courses" state, kept in localStorage so a refresh doesn't lose work. */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_COLLEGE } from "./sample";
import type { College, Findings, JobMatchState } from "./types";

export const JOBS_STORE_KEY = "varia.jobs.v1";

export const EMPTY_JOB: JobMatchState = {
  step: "job",
  sourceKind: "job",
  colleges: [{ ...DEFAULT_COLLEGE }],
  activeCollege: DEFAULT_COLLEGE.domain,
  jobText: "",
  jobTitle: "",
  employer: "",
  skills: [],
  findings: [],
  draft: null,
};

/** v1 kept one college and one result; v2 keeps several. */
export function migrateJobs(old: unknown, version: number): JobMatchState {
  const o = (old ?? {}) as Record<string, unknown>;
  if (version >= 2) return { ...EMPTY_JOB, ...(o as Partial<JobMatchState>) };
  const college = (o.college as College | undefined) ?? { ...DEFAULT_COLLEGE };
  const f = o.findings as Findings | null | undefined;
  const { college: _c, ...rest } = o;
  return { ...EMPTY_JOB, ...(rest as Partial<JobMatchState>), sourceKind: "job", colleges: [college], activeCollege: college.domain, findings: f ? [f] : [] };
}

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
      reset: () => set({ ...EMPTY_JOB, colleges: EMPTY_JOB.colleges.map((c) => ({ ...c })) }),
    }),
    { name: JOBS_STORE_KEY, version: 2, migrate: migrateJobs as never, storage: safeStorage, partialize: ({ set: _s, reset: _r, ...rest }) => rest },
  ),
);
