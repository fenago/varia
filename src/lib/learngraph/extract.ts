/**
 * LearnGraph's skill-map pipeline for a job posting, test or problem, run on Claude.
 * Adapted from fenago/learngraph-app src/prompts/pipeline/skill-map.ts (Apache 2.0, same author):
 *  (a) passages: code numbers each line of the source (p1, p2, …)
 *  (b) extract:  Claude names the skills, each citing passages from an enum of real ids (skill-extract.v4 rules)
 *  (c) merge:    code merges skills whose names overlap (≥ 0.75), orders them by first passage, and writes each
 *                description from the source's own sentence (grounded by construction)
 *  (d) link:     Claude picks each skill's direct prerequisites from the other skills (prereq-pick.v2 rules),
 *                with a reason and a confidence
 *  (e) check:    code drops unknown, duplicate and extra links, repairs any loop with LearnGraph's rule, and
 *                computes each skill's depth
 */
import { z } from "zod/v4";
import { structured } from "../jobs/claude";
import {
  BLOOM,
  LEVELS,
  LEVEL_DIFFICULTY,
  cleanSkillName,
  computeDepths,
  describeFromSource,
  nameOverlap,
  repairCycles,
  slug,
  toPassages,
  type LGGraph,
  type LGLink,
  type LGSkill,
  type Passage,
} from "./graph";

export type SourceKind = "job" | "exam" | "problem";
const NOUN: Record<SourceKind, string> = { job: "job posting", exam: "test", problem: "problem or assignment" };
const MERGE_AT = 0.75;
const MAX_PREREQS = 3;
/** LearnGraph on VARIA always runs on Claude Opus 5.5 (the owner's choice), whatever model the classic site has picked. */
export const LEARNGRAPH_MODEL = "claude-opus-5-5";
export const LEARNGRAPH_MODEL_LABEL = "Claude Opus 5.5";

export type Phase = "skills" | "links" | "done";

function extractSchema(ids: string[]) {
  return z.object({
    title: z.string().describe("The job title, or the test's / problem's title"),
    skills: z.array(
      z.object({
        name: z.string().describe("The skill as a short ability or term, 1 to 5 words"),
        passageIds: z.array(z.enum(ids as [string, ...string[]])).describe("1 to 3 passages that show this skill is needed"),
        level: z.enum(LEVELS).describe("How hard the skill is within this work"),
        bloom: z.enum(BLOOM).describe("Bloom's revised level the work demands: judge by the verb in the work"),
        kind: z.enum(["technical", "professional", "credential"]),
        required: z.boolean().describe("Job: required (true) or preferred (false). Test or problem: assessed directly (true) or supporting (false)"),
      }),
    ),
  });
}

function extractSystem(kind: SourceKind): string {
  return `You build a skill map (a domain model) from a ${NOUN[kind]}, for colleges that want to teach and assess what it really takes.
Name the distinct skills the ${NOUN[kind]} needs (its knowledge components).
Rules:
- A skill is an ability, method or piece of knowledge a teacher could teach and an employer could check.
- A relationship is a skill too: weighing a trade-off, choosing between methods, judging when to escalate.
- name: the source's own term where it has one, 1 to 5 words, like a glossary entry ("SQL joins", "Sepsis recognition", "SBAR handoff").
- Do not add words like "skills", "knowledge", "understanding", "ability" or "proficiency" to a name.
- A heading in a passage tag often names an area; prefer its words for the name.
- Each skill once. Split a passage that names two unrelated skills; merge near-duplicates.
- Skip company boilerplate, benefits, perks and equal-opportunity text: they teach nothing.
- Credentials (degrees, licenses, certifications) are kind "credential"; keep them, they matter to employers.
- passageIds: 1 to 3 passages that show the skill is needed. Only ids from the list.
- bloom: the level the work actually demands ("build a dashboard" = create, "interpret a report" = analyze, "follow a checklist" = apply), not how advanced the topic sounds.
- 6 to 16 skills, in the order the source first needs them.`;
}

function linkSchema(ids: string[]) {
  const id = z.enum(ids as [string, ...string[]]);
  return z.object({
    links: z.array(
      z.object({
        from: id.describe("The prerequisite: learned FIRST"),
        to: id.describe("The skill that builds on it"),
        justification: z.string().describe("One line: why the first must come before the second"),
        confidence: z.number().describe("0 to 1: how sure a teacher would be about this link"),
      }),
    ),
  });
}

const LINK_SYSTEM = `You decide the order to learn a set of skills: for each skill, which OTHER skills a learner must already have.
Rules:
- A prerequisite is a skill this skill uses or builds on: without it, the learner cannot do this skill.
- Pick only direct prerequisites. If A is needed for B and B for C, link A→B and B→C, not A→C.
- Do not link skills that are only related, or only mentioned together.
- At most ${MAX_PREREQS} prerequisites per skill. Many skills have none.
- A credential builds on what it certifies (a license builds on the clinical skills it licenses), not the other way round.
- Never make a loop. Use the skill ids only.
- confidence: 0.9 for a link any teacher would agree with, 0.5 for one some would dispute.`;

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5);

/** Build the skill map. `onPhase` reports progress; the skills arrive before the links (as in LearnGraph). */
export async function buildSkillMap(
  text: string,
  kind: SourceKind,
  onPhase: (phase: Phase, partial?: LGGraph) => void,
  signal?: AbortSignal,
): Promise<LGGraph> {
  const passages = toPassages(text);
  if (passages.length < 2) throw new Error("There isn't enough text to read. Paste the whole posting, test or problem.");
  const ids = passages.map((p) => p.id);
  const block = passages.map((p) => `<passage id="${p.id}"${p.title ? ` heading="${p.title.replace(/"/g, "'")}"` : ""}>${p.text}</passage>`).join("\n");

  onPhase("skills");
  const ex = await structured(extractSchema(ids), extractSystem(kind), `<${kind}>\n${block}\n</${kind}>`, { maxTokens: 8000, kind: "extract", signal, model: LEARNGRAPH_MODEL });

  // (c) merge and order, with descriptions from the source
  const byId = new Map(passages.map((p) => [p.id, p]));
  const merged: { name: string; passageIds: string[]; level: (typeof LEVELS)[number]; bloom: (typeof BLOOM)[number]; kind: LGSkill["kind"]; required: boolean }[] = [];
  for (const s of ex.skills) {
    const name = cleanSkillName(s.name);
    const cited = [...new Set(s.passageIds.filter((id) => byId.has(id)))].slice(0, 3);
    if (!name || !cited.length) continue;
    const same = merged.find((m) => nameOverlap(m.name, name) >= MERGE_AT);
    if (same) {
      same.passageIds = [...new Set([...same.passageIds, ...cited])];
      same.required ||= s.required;
      continue;
    }
    merged.push({ name, passageIds: cited, level: s.level, bloom: s.bloom, kind: s.kind, required: s.required });
  }
  const first = (pids: string[]) => Math.min(...pids.map((p) => Number(p.slice(1))));
  merged.sort((a, b) => first(a.passageIds) - first(b.passageIds));
  const taken = new Set<string>();
  let skills: LGSkill[] = merged.map((m) => ({
    id: slug(m.name, taken),
    name: m.name,
    description: describeFromSource(m.name, m.passageIds.map((p) => byId.get(p)!) as Passage[]),
    bloom: m.bloom,
    difficulty: LEVEL_DIFFICULTY[m.level],
    depth: 0,
    passageIds: m.passageIds,
    kind: m.kind,
    required: m.required,
  }));
  if (!skills.length) throw new Error("No skills came back. Try pasting more of the text.");
  const graph: LGGraph = { title: ex.title.trim(), source: text, passages, skills, links: [], removed: [], builtAt: new Date().toISOString() };
  onPhase("links", graph);

  // (d) links
  if (skills.length > 1) {
    const list = skills.map((s) => `- ${s.id}: ${s.name} (${s.bloom}, difficulty ${s.difficulty}/10). "${s.description}"`).join("\n");
    const out = await structured(linkSchema(skills.map((s) => s.id)), LINK_SYSTEM, `<skills from="${graph.title || NOUN[kind]}">\n${list}\n</skills>`, { maxTokens: 6000, kind: "extract", signal, model: LEARNGRAPH_MODEL });
    // (e) check: drop self, duplicate and extra links, then repair loops
    const seen = new Set<string>();
    const raw: LGLink[] = [];
    for (const l of out.links) {
      const key = `${l.from}>${l.to}`;
      if (seen.has(key)) continue;
      seen.add(key);
      raw.push({ from: l.from, to: l.to, justification: l.justification.trim(), confidence: clamp01(l.confidence) });
    }
    const capped: LGLink[] = [];
    for (const s of skills) capped.push(...raw.filter((l) => l.to === s.id).sort((a, b) => b.confidence - a.confidence).slice(0, MAX_PREREQS));
    const { links, removed } = repairCycles(skills, capped);
    const depth = computeDepths({ skills, links })!;
    skills = skills.map((s) => ({ ...s, depth: depth.get(s.id) ?? 0 }));
    Object.assign(graph, { skills, links, removed });
  }
  onPhase("done", graph);
  return graph;
}
