/**
 * The LearnGraph layer on extracted skills: Bloom level, prerequisites within the list,
 * threshold concepts, and the order to learn them in. Same model as LearnGraph's content
 * analysis (Anderson & Krathwohl 2001; Meyer & Land 2003), kept small for VARIA.
 */
import type { JobSkill } from "./types";

export const BLOOM = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"] as const;

export function bloomName(level: number | undefined): string {
  return level && level >= 1 && level <= 6 ? BLOOM[level - 1] : "";
}

export function clampBloom(n: unknown): number | undefined {
  const v = Math.round(Number(n));
  return Number.isFinite(v) && v >= 1 && v <= 6 ? v : undefined;
}

/** Map prerequisite names (as the model wrote them) to ids of other skills in the list. */
export function linkPrereqs(skills: JobSkill[], names: string[][]): JobSkill[] {
  const key = (s: string) => s.trim().toLowerCase();
  const byName = new Map(skills.map((s) => [key(s.name), s.id]));
  return skills.map((s, i) => {
    const ids = [...new Set((names[i] ?? []).map((n) => byName.get(key(n))).filter((id): id is string => !!id && id !== s.id))];
    return ids.length ? { ...s, prereqs: ids } : s;
  });
}

/**
 * Learning order in stages: stage 1 needs nothing else on the list, stage 2 builds only on stage 1, and so on.
 * Prerequisites that point at removed skills are ignored; a cycle is broken by putting what's left in a final stage.
 */
export function learningStages(skills: JobSkill[]): JobSkill[][] {
  const ids = new Set(skills.map((s) => s.id));
  const need = new Map(skills.map((s) => [s.id, new Set((s.prereqs ?? []).filter((p) => ids.has(p) && p !== s.id))]));
  const done = new Set<string>();
  const stages: JobSkill[][] = [];
  let left = [...skills];
  while (left.length) {
    const ready = left.filter((s) => [...need.get(s.id)!].every((p) => done.has(p)));
    const stage = ready.length ? ready : left;
    stages.push(stage.slice().sort((a, b) => (a.bloom ?? 9) - (b.bloom ?? 9)));
    stage.forEach((s) => done.add(s.id));
    left = left.filter((s) => !done.has(s.id));
  }
  return stages;
}

/** True when any skill carries the LearnGraph layer (older saved results don't). */
export function hasGraph(skills: JobSkill[]): boolean {
  return skills.some((s) => s.bloom || s.prereqs?.length || s.threshold || s.showIt);
}
