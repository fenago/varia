/** The flat question shape Claude reads and writes (every field present), and conversion to ExamQuestion. */
import { z } from "zod/v4";
import type { ExamQuestion, QuestionType } from "./types";

export const WireQuestion = z.object({
  type: z.enum(["multiple_choice", "multiple_answers", "true_false", "matching", "fill_blank", "numeric", "short_answer", "essay", "problem", "case"]),
  points: z.number(),
  skill: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  stem: z.string(),
  choices: z.array(z.object({ text: z.string(), correct: z.boolean() })),
  pairs: z.array(z.object({ left: z.string(), right: z.string() })),
  answers: z.array(z.string()),
  numericAnswer: z.number().nullable(),
  tolerance: z.number().nullable(),
  modelAnswer: z.string(),
});
export type WireQ = z.infer<typeof WireQuestion>;

export function fromWire(w: WireQ, id: string): ExamQuestion {
  const t = w.type as QuestionType;
  const q: ExamQuestion = { id, type: t, points: w.points > 0 ? w.points : 1, skill: w.skill.trim(), difficulty: w.difficulty, stem: w.stem.trim() };
  if (t === "multiple_choice" || t === "multiple_answers" || t === "true_false") {
    q.choices = w.choices.length ? w.choices : t === "true_false" ? [{ text: "True", correct: true }, { text: "False", correct: false }] : [];
  }
  if (t === "matching") q.pairs = w.pairs;
  if (t === "fill_blank") q.answers = w.answers.filter((a) => a.trim());
  if (t === "numeric") q.numeric = { answer: w.numericAnswer ?? 0, tolerance: Math.abs(w.tolerance ?? 0) };
  if (w.modelAnswer.trim()) q.modelAnswer = w.modelAnswer.trim();
  return q;
}

export function toWire(q: ExamQuestion): WireQ {
  return {
    type: q.type,
    points: q.points,
    skill: q.skill,
    difficulty: q.difficulty,
    stem: q.stem,
    choices: q.choices ?? [],
    pairs: q.pairs ?? [],
    answers: q.answers ?? [],
    numericAnswer: q.numeric?.answer ?? null,
    tolerance: q.numeric?.tolerance ?? null,
    modelAnswer: q.modelAnswer ?? "",
  };
}

/** Structural problems that make a question unusable (no LLM needed). */
export function structuralProblems(q: ExamQuestion, original?: ExamQuestion): string[] {
  const out: string[] = [];
  if (!q.stem.trim()) out.push("The question text is empty.");
  if (q.type === "multiple_choice" || q.type === "true_false") {
    const n = q.choices?.filter((c) => c.correct).length ?? 0;
    if (n !== 1) out.push(n === 0 ? "No answer is marked correct." : "More than one answer is marked correct.");
  }
  if (q.type === "multiple_answers" && !(q.choices ?? []).some((c) => c.correct)) out.push("No answers are marked correct.");
  if (q.type === "matching" && (q.pairs?.length ?? 0) < 2) out.push("A matching question needs at least two pairs.");
  if (q.type === "fill_blank" && !(q.answers?.length)) out.push("No accepted answer is given.");
  if (original) {
    if ((original.choices?.length ?? 0) !== (q.choices?.length ?? 0)) out.push(`Has ${q.choices?.length ?? 0} choices; the original has ${original.choices?.length ?? 0}.`);
    if ((original.pairs?.length ?? 0) !== (q.pairs?.length ?? 0)) out.push(`Has ${q.pairs?.length ?? 0} pairs; the original has ${original.pairs?.length ?? 0}.`);
  }
  return out;
}
