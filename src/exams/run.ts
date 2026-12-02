/**
 * Make the versions: for every question, write the new copies (in batches), check them
 * independently, and redo any copy the check flagged once, feeding back what was wrong.
 */
import pLimit from "p-limit";
import type { Exam, ExamQuestion, QuestionCheck, VersionPlan } from "./types";
import { checkVersions, writeVersions } from "./llm";
import { contentChanges, SAME_SKILL_BAR, versionCount } from "./versions";
import { structuralProblems } from "./wire";

export interface RunResult {
  copies: Record<string, ExamQuestion[]>;
  checks: Record<string, (QuestionCheck | undefined)[]>;
  errors: Record<string, string>;
}

export interface RunProgress {
  done: number;
  total: number;
  label: string;
}

const BATCH = 6;
const CHECK_BATCH = 10;

export function badCheck(c: QuestionCheck | undefined, q?: ExamQuestion, original?: ExamQuestion): boolean {
  if (q && original && structuralProblems(q, original).length) return true;
  return !!c && (!c.answerCorrect || c.sameSkill < SAME_SKILL_BAR || c.difficulty !== "same");
}

async function writeMany(exam: Exam, q: ExamQuestion, count: number, plan: VersionPlan, avoid: string[], signal?: AbortSignal, fixNotes?: string[]): Promise<ExamQuestion[]> {
  const out: ExamQuestion[] = [];
  while (out.length < count) {
    const n = Math.min(BATCH, count - out.length);
    const got = await writeVersions({ exam, question: q, count: n, change: plan.change, avoid: [...avoid, ...out.map((x) => x.stem)], fixNotes, signal });
    if (!got.length) throw new Error("No versions came back.");
    out.push(...got);
  }
  return out.slice(0, count);
}

async function checkMany(original: ExamQuestion, vs: ExamQuestion[], signal?: AbortSignal): Promise<QuestionCheck[]> {
  const out: QuestionCheck[] = [];
  for (let i = 0; i < vs.length; i += CHECK_BATCH) out.push(...(await checkVersions({ original, versions: vs.slice(i, i + CHECK_BATCH), signal })));
  return out;
}

/** Write, check, and redo flagged copies of one question. Returns n copies (copy 0 = original when kept). */
export async function versionsOfQuestion(exam: Exam, q: ExamQuestion, plan: VersionPlan, signal?: AbortSignal, onStep?: (s: string) => void): Promise<{ copies: ExamQuestion[]; checks: (QuestionCheck | undefined)[] }> {
  const n = versionCount(plan);
  if (!contentChanges(plan)) return { copies: Array.from({ length: n }, () => q), checks: Array.from({ length: n }, () => undefined) };
  const keep = plan.keepOriginalAsA ? 1 : 0;
  onStep?.("writing");
  const fresh = await writeMany(exam, q, n - keep, plan, [q.stem], signal);
  onStep?.("checking");
  const checks = await checkMany(q, fresh, signal);
  // One automatic fix round for anything flagged.
  const bad = fresh.map((v, i) => (badCheck(checks[i], v, q) ? i : -1)).filter((i) => i >= 0);
  if (bad.length) {
    onStep?.("fixing");
    const notes = [...new Set(bad.map((i) => checks[i]?.issue || structuralProblems(fresh[i], q)[0] || "").filter(Boolean))];
    const redo = await writeMany(exam, q, bad.length, plan, [q.stem, ...fresh.map((v) => v.stem)], signal, notes);
    const reChecks = await checkMany(q, redo, signal);
    bad.forEach((idx, k) => {
      const better = !badCheck(reChecks[k], redo[k], q) || (reChecks[k]?.sameSkill ?? 0) > (checks[idx]?.sameSkill ?? 0);
      if (better) {
        fresh[idx] = redo[k];
        checks[idx] = reChecks[k];
      }
    });
  }
  return { copies: keep ? [q, ...fresh] : fresh, checks: keep ? [undefined, ...checks] : checks };
}

export async function makeVersions(exam: Exam, plan: VersionPlan, opts: { signal?: AbortSignal; onProgress?: (p: RunProgress) => void; concurrency?: number } = {}): Promise<RunResult> {
  const result: RunResult = { copies: {}, checks: {}, errors: {} };
  const total = exam.questions.length;
  let done = 0;
  const limit = pLimit(opts.concurrency ?? 4);
  opts.onProgress?.({ done, total, label: "Starting" });
  await Promise.all(
    exam.questions.map((q, i) =>
      limit(async () => {
        if (opts.signal?.aborted) return;
        try {
          const r = await versionsOfQuestion(exam, q, plan, opts.signal, (s) => opts.onProgress?.({ done, total, label: `Question ${i + 1}: ${s}` }));
          result.copies[q.id] = r.copies;
          result.checks[q.id] = r.checks;
        } catch (e) {
          if (opts.signal?.aborted) return;
          result.errors[q.id] = (e as Error).message;
          const n = versionCount(plan);
          result.copies[q.id] = Array.from({ length: n }, () => q);
          result.checks[q.id] = Array.from({ length: n }, () => undefined);
        } finally {
          done += 1;
          opts.onProgress?.({ done, total, label: `${done} of ${total} questions done` });
        }
      }),
    ),
  );
  return result;
}
