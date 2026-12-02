/** The instructor's exam workspace, saved in this browser as they go (nothing is lost on refresh). */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_PLAN, type Exam, type ExamQuestion, type VersionPlan } from "./types";
import { makeVersions, versionsOfQuestion, type RunProgress, type RunResult } from "./run";
import { checkVersions } from "./llm";

export type Step = 1 | 2 | 3 | 4;

interface ExamState {
  step: Step;
  exam: Exam | null;
  source: string;
  readNotes: string;
  plan: VersionPlan;
  /** The plan the current versions were made with. */
  runPlan: VersionPlan | null;
  result: RunResult | null;
  // not persisted
  busy: "" | "reading" | "making" | "redoing";
  progress: RunProgress | null;
  error: string;
  /** Showing the after-the-exam fairness check. */
  after: boolean;
  setAfter: (on: boolean) => void;
  setStep: (s: Step) => void;
  setExam: (exam: Exam, source: string, notes?: string) => void;
  updateQuestion: (id: string, patch: Partial<ExamQuestion>) => void;
  removeQuestion: (id: string) => void;
  updateExam: (patch: Partial<Omit<Exam, "questions">>) => void;
  setPlan: (patch: Partial<VersionPlan>) => void;
  setBusy: (b: ExamState["busy"], error?: string) => void;
  make: () => Promise<void>;
  redo: (qid: string) => Promise<void>;
  editCopy: (qid: string, k: number, q: ExamQuestion) => Promise<void>;
  cancel: () => void;
  startOver: () => void;
}

let controller: AbortController | null = null;

export const useExams = create<ExamState>()(
  persist(
    (set, get) => ({
      step: 1,
      exam: null,
      source: "",
      readNotes: "",
      plan: DEFAULT_PLAN,
      runPlan: null,
      result: null,
      busy: "",
      progress: null,
      error: "",
      after: false,
      setAfter: (after) => set({ after }),
      setStep: (step) => set({ step, error: "", after: false }),
      setExam: (exam, source, notes = "") => set({ exam, source, readNotes: notes, result: null, runPlan: null, step: 2, error: "" }),
      updateQuestion: (id, patch) => set((s) => (s.exam ? { exam: { ...s.exam, questions: s.exam.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) }, result: null } : {})),
      removeQuestion: (id) => set((s) => (s.exam ? { exam: { ...s.exam, questions: s.exam.questions.filter((q) => q.id !== id) }, result: null } : {})),
      updateExam: (patch) => set((s) => (s.exam ? { exam: { ...s.exam, ...patch } } : {})),
      setPlan: (patch) => set((s) => ({ plan: { ...s.plan, ...patch, change: { ...s.plan.change, ...(patch.change ?? {}) } } })),
      setBusy: (busy, error = "") => set({ busy, error }),
      async make() {
        const { exam, plan } = get();
        if (!exam) return;
        controller?.abort();
        controller = new AbortController();
        const signal = controller.signal;
        set({ busy: "making", error: "", progress: { done: 0, total: exam.questions.length, label: "Starting" }, step: 4, result: null });
        try {
          const result = await makeVersions(exam, plan, { signal, onProgress: (progress) => set({ progress }) });
          if (signal.aborted) return;
          const failed = Object.keys(result.errors).length;
          set({ result, runPlan: plan, busy: "", progress: null, error: failed ? `${failed} question${failed === 1 ? "" : "s"} couldn't be varied (shown unchanged). Use "Try again" on ${failed === 1 ? "it" : "them"}.` : "" });
        } catch (e) {
          if (!signal.aborted) set({ busy: "", progress: null, error: (e as Error).message });
        }
      },
      async redo(qid) {
        const { exam, runPlan, result } = get();
        const q = exam?.questions.find((x) => x.id === qid);
        if (!exam || !q || !runPlan || !result) return;
        controller = new AbortController();
        set({ busy: "redoing", error: "", progress: { done: 0, total: 1, label: `Rewriting question ${exam.questions.indexOf(q) + 1}` } });
        try {
          const r = await versionsOfQuestion(exam, q, runPlan, controller.signal);
          const errors = { ...result.errors };
          delete errors[qid];
          set({ result: { copies: { ...result.copies, [qid]: r.copies }, checks: { ...result.checks, [qid]: r.checks }, errors }, busy: "", progress: null });
        } catch (e) {
          set({ busy: "", progress: null, error: (e as Error).message });
        }
      },
      async editCopy(qid, k, edited) {
        const { exam, result } = get();
        const q = exam?.questions.find((x) => x.id === qid);
        if (!exam || !q || !result) return;
        const copies = result.copies[qid].slice();
        copies[k] = edited;
        const checks = result.checks[qid].slice();
        set({ result: { ...result, copies: { ...result.copies, [qid]: copies } }, busy: "redoing", progress: { done: 0, total: 1, label: "Checking your edit" } });
        try {
          checks[k] = edited === q ? undefined : (await checkVersions({ original: q, versions: [edited] }))[0];
        } catch {
          checks[k] = undefined;
        }
        const cur = get().result!;
        set({ result: { ...cur, checks: { ...cur.checks, [qid]: checks } }, busy: "", progress: null });
      },
      cancel() {
        controller?.abort();
        set({ busy: "", progress: null, error: "Stopped. Nothing was lost; you can make the versions again." });
      },
      startOver() {
        controller?.abort();
        set({ step: 1, exam: null, source: "", readNotes: "", result: null, runPlan: null, busy: "", progress: null, error: "", plan: DEFAULT_PLAN });
      },
    }),
    {
      name: "varia.exams",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ after: s.after, step: s.step, exam: s.exam, source: s.source, readNotes: s.readNotes, plan: s.plan, runPlan: s.runPlan, result: s.result }),
    },
  ),
);
