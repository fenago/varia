/** "Match a job to courses" state, kept in localStorage so a refresh doesn't lose work. */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_COLLEGE } from "./sample";
import { looksLikeCourse } from "./coverage";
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

/** v3: saved results lose programs listed as courses (e.g. "25073"), with their matches. */
export function withoutPrograms(f: Findings): Findings {
  const bad = f.courses.filter((c) => !looksLikeCourse(c.code));
  if (!bad.length) return f;
  const ids = new Set(bad.map((c) => c.id));
  return {
    ...f,
    courses: f.courses.filter((c) => !ids.has(c.id)),
    matches: f.matches.filter((m) => !ids.has(m.courseId)),
    notCourses: [...(f.notCourses ?? []), ...bad.map((c) => [c.code, c.title].filter(Boolean).join(" "))],
  };
}

/** v1 kept one college and one result; v2 keeps several; v3 drops programs listed as courses. */
export function migrateJobs(old: unknown, version: number): JobMatchState {
  const o = (old ?? {}) as Record<string, unknown>;
  let st: JobMatchState;
  if (version >= 2) st = { ...EMPTY_JOB, ...(o as Partial<JobMatchState>) };
  else {
    const college = (o.college as College | undefined) ?? { ...DEFAULT_COLLEGE };
    const f = o.findings as Findings | null | undefined;
    const { college: _c, ...rest } = o;
    st = { ...EMPTY_JOB, ...(rest as Partial<JobMatchState>), sourceKind: "job", colleges: [college], activeCollege: college.domain, findings: f ? [f] : [] };
  }
  return { ...st, findings: (st.findings ?? []).map(withoutPrograms) };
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
    { name: JOBS_STORE_KEY, version: 3, migrate: migrateJobs as never, storage: safeStorage, partialize: ({ set: _s, reset: _r, ...rest }) => rest },
  ),
);
