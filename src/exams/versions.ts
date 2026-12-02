/** Pure logic: version labels, deterministic shuffles, assembling versions, the fairness lights, the assignment sheet. */
import { fleschReadingEase } from "@lib/metrics/flesch";
import { isAutoGraded, type ExamQuestion, type ExamVersion, type QuestionCheck, type QuestionStatus, type VersionPlan } from "./types";
import { structuralProblems } from "./wire";

/** Same-skill bar, as in the paper (τeq = 0.90). */
export const SAME_SKILL_BAR = 0.9;
/** Reading-ease points a version may differ from the original before we ask for a look. */
export const READING_BAND = 15;

export function versionLabel(i: number): string {
  const A = 65;
  if (i < 26) return String.fromCharCode(A + i);
  return String.fromCharCode(A + Math.floor(i / 26) - 1) + String.fromCharCode(A + (i % 26));
}

export function versionCount(plan: VersionPlan): number {
  return Math.max(1, Math.min(40, plan.mode === "per-student" ? Math.max(plan.students, plan.roster.length) : plan.versions));
}

/** Does anything in the content change (so Claude has to write new versions)? */
export const contentChanges = (plan: VersionPlan) => plan.change.numbers || plan.change.context || plan.change.wording;

// ---------- seeded shuffle (mulberry32 over a string hash), so exports are reproducible
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(xs: T[], seed: string): T[] {
  const out = xs.slice();
  const r = rng(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const PINNED = /^(all|none|both|neither) (of the above|a and b|of these)/i;

/** Shuffle choices, keeping "All/None of the above"-style choices where they were. True/false is never shuffled. */
export function shuffleChoices(q: ExamQuestion, seed: string): ExamQuestion {
  if (!q.choices || q.type === "true_false" || q.choices.length < 3) return q;
  const movable = q.choices.map((c, i) => ({ c, i })).filter((x) => !PINNED.test(x.c.text.trim()));
  const order = shuffle(movable, seed);
  const out = q.choices.slice();
  movable.forEach((slot, k) => (out[slot.i] = order[k].c));
  return { ...q, choices: out };
}

/**
 * Put the versions together. `copies[qid][k]` is the k-th copy of question qid (k = 0 … n−1);
 * copy 0 is the original when the plan keeps it as version A.
 */
export function assemble(original: ExamQuestion[], copies: Record<string, ExamQuestion[]>, checks: Record<string, (QuestionCheck | undefined)[]>, plan: VersionPlan): ExamVersion[] {
  const n = versionCount(plan);
  const versions: ExamVersion[] = [];
  for (let k = 0; k < n; k++) {
    const label = versionLabel(k);
    const untouched = k === 0 && plan.keepOriginalAsA;
    let qs = original.map((q) => {
      const copy = copies[q.id]?.[k] ?? q;
      return untouched || !plan.change.choiceOrder ? copy : shuffleChoices(copy, `${label}:${q.id}`);
    });
    if (!untouched && plan.change.questionOrder) qs = shuffle(qs, `order:${label}`);
    const vc: Record<string, QuestionCheck> = {};
    for (const q of original) {
      const c = checks[q.id]?.[k];
      if (c) vc[q.id] = c;
    }
    versions.push({ label, questions: qs, checks: vc });
  }
  return versions;
}

/** The key a neighbour could copy: the letter for choice questions, the value otherwise. */
export function answerKey(q: ExamQuestion): string {
  switch (q.type) {
    case "multiple_choice":
    case "multiple_answers":
      return (q.choices ?? []).map((c, i) => (c.correct ? String.fromCharCode(65 + i) : "")).join("");
    case "true_false":
      return (q.choices ?? []).find((c) => c.correct)?.text ?? "";
    case "numeric":
      return String(q.numeric?.answer ?? "");
    case "fill_blank":
      return (q.answers?.[0] ?? "").toLowerCase().trim();
    case "matching":
      return (q.pairs ?? []).map((p) => p.right).join("|");
    default:
      return "";
  }
}

/**
 * Share of auto-graded questions (true/false excluded: only two answers) where two
 * versions in a row have DIFFERENT keys, i.e. copying a neighbour's answer doesn't work.
 */
export function neighbourProof(versions: ExamVersion[]): { share: number; compared: number } | null {
  if (versions.length < 2) return null;
  let diff = 0;
  let total = 0;
  for (let k = 1; k < versions.length; k++) {
    const a = new Map(versions[k - 1].questions.map((q, i) => [q.id, { q, i }]));
    versions[k].questions.forEach((q, i) => {
      if (!isAutoGraded(q.type) || q.type === "true_false" || q.type === "matching") return;
      const prev = a.get(q.id);
      if (!prev) return;
      total += 1;
      // Different position in the paper also defeats copying.
      if (prev.i !== i || answerKey(prev.q) !== answerKey(q)) diff += 1;
    });
  }
  return total ? { share: diff / total, compared: total } : null;
}

function plain(q: ExamQuestion): string {
  return [q.stem, ...(q.choices ?? []).map((c) => c.text)].join(" ");
}

/** The light for one original question across all its versions. */
export function questionStatus(original: ExamQuestion, versions: ExamVersion[]): QuestionStatus {
  const reasons = new Set<string>();
  const base = fleschReadingEase(plain(original));
  for (const v of versions) {
    const q = v.questions.find((x) => x.id === original.id);
    if (!q) continue;
    for (const p of structuralProblems(q, original)) reasons.add(`Version ${v.label}: ${p}`);
    const c = v.checks[original.id];
    if (c) {
      if (!c.answerCorrect) reasons.add(`Version ${v.label}: the answer key looks wrong${c.issue ? ` (${c.issue})` : ""}.`);
      else if (c.sameSkill < SAME_SKILL_BAR) reasons.add(`Version ${v.label}: may not test quite the same skill${c.issue ? ` (${c.issue})` : ""}.`);
      if (c.difficulty !== "same") reasons.add(`Version ${v.label}: looks ${c.difficulty} than the original${c.issue && c.answerCorrect && c.sameSkill >= SAME_SKILL_BAR ? ` (${c.issue})` : ""}.`);
    }
    if (q !== original && plain(q).split(/\s+/).length >= 12) {
      const d = fleschReadingEase(plain(q)) - base;
      if (Math.abs(d) > READING_BAND) reasons.add(`Version ${v.label}: reads ${d > 0 ? "easier" : "harder"} than the original.`);
    }
  }
  return { id: original.id, light: reasons.size ? "look" : "ok", reasons: [...reasons] };
}

/** Who gets which version: rows A, B, C, D, A, B… so neighbours differ. */
export function assignmentSheet(plan: VersionPlan, versions: ExamVersion[]): { student: string; version: string }[] {
  const names = plan.roster.length ? plan.roster : Array.from({ length: plan.students },(_, i) => `Student ${i + 1}`);
  return names.map((student, i) => ({ student, version: versions[i % versions.length].label }));
}

export function parseRoster(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.split(/[,\t]/)[0].trim())
    .filter((l) => l && !/^(name|student|students)$/i.test(l));
}
