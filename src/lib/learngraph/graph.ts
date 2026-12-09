/**
 * LearnGraph's skill-graph rules, ported for VARIA.
 *
 * Source: fenago/learngraph-app (LearnGemma), Apache 2.0, same author.
 *  - order, depth and cycle search: src/graph/order.ts
 *  - cycle repair (weakest link first): src/graph/repair.ts
 *  - name normalising and merging: src/prompts/pipeline/skill-map.ts (nameWords, nameOverlap)
 *  - name tidying and grounded descriptions: src/prompts/prompts/calls/skill-extract.ts
 *
 * Links point from the prerequisite to the skill that depends on it.
 * VARIA reads job postings, tests and problems instead of textbook chapters, so it cannot rely on
 * "a prerequisite is taught earlier in the material"; it relies on LearnGraph's cycle repair instead.
 */

export const BLOOM = ["remember", "understand", "apply", "analyze", "evaluate", "create"] as const;
export type Bloom = (typeof BLOOM)[number];
export const LEVELS = ["introductory", "core", "advanced"] as const;
export type Level = (typeof LEVELS)[number];
/** LearnGraph's 1 to 10 difficulty for each level word. */
export const LEVEL_DIFFICULTY: Record<Level, number> = { introductory: 2, core: 5, advanced: 8 };

export interface Passage {
  id: string;
  text: string;
  /** The heading the passage sits under, if any ("Requirements") */
  title?: string;
}

export interface LGSkill {
  id: string;
  name: string;
  /** The source's own sentence that names the skill: grounded by construction */
  description: string;
  bloom: Bloom;
  difficulty: number;
  depth: number;
  passageIds: string[];
  kind: "technical" | "professional" | "credential";
  required: boolean;
}

export interface LGLink {
  from: string;
  to: string;
  justification: string;
  confidence: number;
}

export interface LGRemoved {
  link: LGLink;
  reason: string;
}

export interface LGGraph {
  title: string;
  source: string;
  passages: Passage[];
  skills: LGSkill[];
  links: LGLink[];
  removed: LGRemoved[];
  builtAt: string;
}

/* ---------- passages ---------- */

const BULLET = /^\s*(?:[-*•●▪◦–]|\d+[.)])\s+/;

/**
 * Split a posting, test or problem into passages p1, p2, …: one per non-empty line (a bullet or a sentence group).
 * A short line ending in ":" (or a short line without a full stop followed by bullets) is a heading, not a passage.
 */
export function toPassages(text: string, max = 120): Passage[] {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  const out: Passage[] = [];
  let title: string | undefined;
  lines.forEach((raw, i) => {
    const line = raw.replace(BULLET, "").trim();
    const words = line.split(/\s+/).length;
    const next = lines[i + 1] ?? "";
    const isHeading = words <= 7 && (/:$/.test(line) || (!/[.!?]$/.test(line) && BULLET.test(next) && !BULLET.test(raw)));
    if (isHeading) {
      title = line.replace(/:$/, "");
      return;
    }
    if (words < 2) return;
    if (out.length < max) out.push({ id: `p${out.length + 1}`, text: line, ...(title ? { title } : {}) });
    else out[out.length - 1].text += ` ${line}`;
  });
  return out;
}

/* ---------- names ---------- */

const STOP = new Set(["a", "an", "the", "of", "and", "or", "to", "in", "on", "for", "with", "by", "its", "is", "as", "from", "at"]);

/** Lower case, "&" as "and", punctuation out, stop words out, plural "s" stripped. */
export function nameWords(name: string): string[] {
  const w = name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((x) => x && !STOP.has(x))
    .map((x) => (x.length > 3 && x.endsWith("s") && !/(ss|is|us)$/.test(x) ? x.slice(0, -1) : x));
  return [...new Set(w)];
}

/** Jaccard overlap of the two names' words (LearnGraph's merge measure). */
export function nameOverlap(a: string, b: string): number {
  const A = new Set(nameWords(a));
  const B = new Set(nameWords(b));
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const x of A) if (B.has(x)) n++;
  return n / (A.size + B.size - n);
}

const TRAILING_FILLER = /\s+(calculation|calculations|computation|definition|definitions|formula|formulas|concept|concepts|method|overview|purpose|basics|identification)$/i;
const LEADING_FILLER = /^(understanding|calculating|computing|defining|identifying|the)\s+/i;

/** Tidy a model-made name: trim filler words at the ends, collapse spaces, capitalise the first letter. */
export function cleanSkillName(name: string): string {
  let n = name.replace(/\s+/g, " ").trim().replace(/[.:;,]+$/, "");
  for (let i = 0; i < 3; i++) {
    const next = n.replace(TRAILING_FILLER, "").replace(LEADING_FILLER, "");
    if (next === n || !next.trim()) break;
    n = next;
  }
  return n.charAt(0).toUpperCase() + n.slice(1);
}

export function slug(name: string, taken: Set<string>): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "skill";
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  taken.add(id);
  return id;
}

const sentencesOf = (t: string) => t.split(/(?<=[.!?;])\s+/).map((s) => s.trim()).filter(Boolean);

/**
 * Description made from the source: the sentence of the cited passages that holds the most of the name's words
 * (ties: earliest), cut to 30 words. Grounded by construction; shown as a quotation.
 */
export function describeFromSource(name: string, passages: readonly Passage[]): string {
  const want = new Set(nameWords(name).filter((w) => w.length > 2));
  let best = "";
  let bestHits = -1;
  for (const p of passages)
    for (const s of sentencesOf(p.text)) {
      const words = new Set(nameWords(s));
      let hits = 0;
      for (const w of want) if (words.has(w)) hits++;
      if (hits > bestHits) {
        best = s;
        bestHits = hits;
      }
    }
  if (!best) best = passages[0]?.text ?? name;
  const words = best.split(/\s+/);
  return words.length > 30 ? `${words.slice(0, 30).join(" ")}…` : best;
}

/* ---------- order, depth, cycles ---------- */

type GraphLike = { skills: { id: string }[]; links: { from: string; to: string }[] };

function edges(graph: GraphLike, dir: "pre" | "dep"): Map<string, string[]> {
  const ids = new Set(graph.skills.map((s) => s.id));
  const m = new Map<string, string[]>(graph.skills.map((s) => [s.id, []]));
  for (const l of graph.links) {
    if (!ids.has(l.from) || !ids.has(l.to)) continue;
    const [k, v] = dir === "pre" ? [l.to, l.from] : [l.from, l.to];
    const list = m.get(k)!;
    if (!list.includes(v)) list.push(v);
  }
  return m;
}

/** One cycle as skill ids with the first repeated at the end, or null. Deterministic. */
export function findCycle(graph: GraphLike): string[] | null {
  const dep = edges(graph, "dep");
  const state = new Map<string, number>();
  const stack: string[] = [];
  const visit = (id: string): string[] | null => {
    state.set(id, 1);
    stack.push(id);
    for (const next of dep.get(id) ?? []) {
      const s = state.get(next) ?? 0;
      if (s === 1) return [...stack.slice(stack.indexOf(next)), next];
      if (s === 0) {
        const f = visit(next);
        if (f) return f;
      }
    }
    stack.pop();
    state.set(id, 2);
    return null;
  };
  for (const s of graph.skills) if (!state.get(s.id)) {
    const f = visit(s.id);
    if (f) return f;
  }
  return null;
}

/** Kahn's algorithm; ties keep the skills' order. Null when there is a cycle. */
export function topologicalOrder(graph: GraphLike): string[] | null {
  const pre = edges(graph, "pre");
  const dep = edges(graph, "dep");
  const remaining = new Map([...pre].map(([id, l]) => [id, l.length]));
  const order: string[] = [];
  const done = new Set<string>();
  while (order.length < graph.skills.length) {
    const next = graph.skills.find((s) => !done.has(s.id) && remaining.get(s.id) === 0);
    if (!next) return null;
    order.push(next.id);
    done.add(next.id);
    for (const d of dep.get(next.id) ?? []) remaining.set(d, (remaining.get(d) ?? 0) - 1);
  }
  return order;
}

/** 0 for a skill with no prerequisites, otherwise 1 + the deepest prerequisite. Null when there is a cycle. */
export function computeDepths(graph: GraphLike): Map<string, number> | null {
  const order = topologicalOrder(graph);
  if (!order) return null;
  const pre = edges(graph, "pre");
  const depth = new Map<string, number>();
  for (const id of order) {
    const ps = pre.get(id) ?? [];
    depth.set(id, ps.length ? 1 + Math.max(...ps.map((p) => depth.get(p)!)) : 0);
  }
  return depth;
}

/** Prerequisite ids of each skill. */
export function prerequisitesOf(graph: GraphLike): Map<string, string[]> {
  return edges(graph, "pre");
}

/**
 * LearnGraph's cycle repair: while there is a cycle, remove its weakest link — lowest confidence; then the link
 * from a harder skill to an easier one (largest drop); then the latest link. Self-links go first. Every removal is reported.
 */
export function repairCycles(skills: { id: string; difficulty: number }[], links: LGLink[]): { links: LGLink[]; removed: LGRemoved[] } {
  const difficulty = new Map(skills.map((s) => [s.id, s.difficulty]));
  const removed: LGRemoved[] = links.filter((l) => l.from === l.to).map((link) => ({ link, reason: "a skill can't be its own prerequisite" }));
  let kept = links.filter((l) => l.from !== l.to);
  for (let step = 0; step < 10_000; step++) {
    const cycle = findCycle({ skills, links: kept });
    if (!cycle) return { links: kept, removed };
    const on = cycle.slice(0, -1).map((from, i) => {
      const index = kept.findIndex((l) => l.from === from && l.to === cycle[i + 1]);
      return { link: kept[index], index };
    });
    const drop = (l: LGLink) => Math.max(0, (difficulty.get(l.from) ?? 0) - (difficulty.get(l.to) ?? 0));
    on.sort((a, b) => a.link.confidence - b.link.confidence || drop(b.link) - drop(a.link) || b.index - a.index);
    const weakest = on[0];
    const tied = on.filter((c) => c.link.confidence === weakest.link.confidence).length > 1;
    const reason = !tied
      ? `it made a loop, and it was the least certain link in the loop (${weakest.link.confidence.toFixed(2)})`
      : drop(weakest.link) > 0
        ? "it made a loop, and it pointed from a harder skill to an easier one"
        : "it made a loop; equally certain links, so the latest was removed";
    removed.push({ link: weakest.link, reason });
    kept = kept.filter((_, i) => i !== weakest.index);
  }
  throw new Error("Cycle repair did not finish.");
}

/** Skills grouped by depth: stage 0 needs nothing else on the map. */
export function stagesByDepth(skills: LGSkill[]): LGSkill[][] {
  const max = Math.max(0, ...skills.map((s) => s.depth));
  return Array.from({ length: max + 1 }, (_, d) => skills.filter((s) => s.depth === d));
}
