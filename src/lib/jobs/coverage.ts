/**
 * Pure logic for "Match a job to courses": collect what the web search actually returned, keep only
 * courses backed by those results, work out coverage per skill, the summary sentence, and the CSV.
 * No SDK, no DOM: unit-tested in coverage.test.ts.
 */
import type { College, CoverageLevel, Findings, FoundCourse, JobSkill, MatchLevel, SkillMatch } from "./types";

/* ---------- what the search returned ---------- */

export interface SourceIndex {
  /** normalized URL → the URL and page title as returned */
  pages: Map<string, { url: string; title: string }>;
  /** Text we really received from pages: result titles, cited passages, fetched page text */
  corpus: string;
  /** Search queries and fetched URLs, in order */
  searches: string[];
  /** Claude's research notes, with [source: url] after each cited passage */
  notes: string;
}

/** Lower-case scheme and host, drop "www.", fragment, and a trailing slash. */
export function normalizeUrl(u: string): string {
  try {
    const x = new URL(u.trim());
    const host = x.hostname.toLowerCase().replace(/^www\./, "");
    const path = x.pathname.replace(/\/+$/, "");
    return `${host}${path}${x.search}`;
  } catch {
    return u.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/#.*$/, "").replace(/\/+$/, "");
  }
}

type Block = Record<string, unknown> & { type?: string };

/** Read the assistant content blocks of every research response (search results, fetches, citations, text). */
export function indexSources(contents: unknown[][]): SourceIndex {
  const pages = new Map<string, { url: string; title: string }>();
  const corpus: string[] = [];
  const searches: string[] = [];
  const notes: string[] = [];
  const add = (url: unknown, title: unknown) => {
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return;
    const key = normalizeUrl(url);
    const t = typeof title === "string" ? title : "";
    if (!pages.has(key) || (!pages.get(key)!.title && t)) pages.set(key, { url, title: t });
    if (t) corpus.push(t);
  };
  for (const content of contents) {
    for (const raw of content) {
      const b = (raw ?? {}) as Block;
      if (b.type === "server_tool_use") {
        const input = (b.input ?? {}) as Record<string, unknown>;
        if (b.name === "web_search" && typeof input.query === "string") searches.push(input.query);
        if (b.name === "web_fetch" && typeof input.url === "string") searches.push(`Read ${input.url}`);
      } else if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
        for (const r of b.content as Block[]) if (r?.type === "web_search_result") add(r.url, r.title);
      } else if (b.type === "web_fetch_tool_result" && b.content && (b.content as Block).type === "web_fetch_result") {
        const f = b.content as Block;
        const doc = (f.content ?? {}) as Block;
        add(f.url, doc.title);
        const src = (doc.source ?? {}) as Block;
        if (src.type === "text" && typeof src.data === "string") corpus.push(src.data);
      } else if (b.type === "text" && typeof b.text === "string") {
        let t = b.text;
        const cites = Array.isArray(b.citations) ? (b.citations as Block[]) : [];
        const urls = new Set<string>();
        for (const c of cites) {
          if (typeof c.url === "string") {
            add(c.url, c.title);
            urls.add(c.url);
          }
          if (typeof c.cited_text === "string") corpus.push(c.cited_text);
        }
        if (urls.size) t += ` [source: ${[...urls].join(", ")}]`;
        notes.push(t);
      }
    }
  }
  return { pages, corpus: corpus.join("\n"), searches, notes: notes.join("").trim() };
}

/* ---------- keep only what the sources back ---------- */

export interface RawCourse {
  code: string;
  title: string;
  description: string;
  outcomes: string[];
  outcomesFound: boolean;
  sourceUrls: string[];
  note: string;
}
export interface RawMatch {
  skill: string;
  courseCode: string;
  level: MatchLevel;
  evidence: string;
  why: string;
}
export interface RawFindings {
  courses: RawCourse[];
  matches: RawMatch[];
  notes: string;
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** "CTS 2437", "CTS2437", "cts-2437" all count as the same code. */
export function sameCode(a: string, b: string): boolean {
  return !!squash(a) && squash(a) === squash(b);
}

/**
 * A course code has a letter prefix and a number ("MAC 1105", "CGS1540C", "NUR 2420L", WGU's "D427").
 * All-digit codes ("25073", "1102000000") are program or CIP codes, and an entry with no code
 * (e.g. "A.S. in Data Analytics") is a program; neither is a course.
 */
export function looksLikeCourse(code: string): boolean {
  const c = code.trim();
  return /^[A-Za-z]/.test(c) && /\d{3,}/.test(c);
}

export function codeInText(code: string, text: string): boolean {
  const c = squash(code);
  return c.length >= 3 && squash(text).includes(c);
}

/**
 * Turn the structuring call's answer into Findings, enforcing the hard rule: a course stays only when
 * at least one of its URLs came back from the search or fetch results. Outcomes are kept only when
 * the course says they were found. Matches must name a real skill and a kept course.
 */
export function sanitizeFindings(raw: RawFindings, idx: SourceIndex, skills: JobSkill[], college: College, now = new Date()): Findings {
  const courses: FoundCourse[] = [];
  const dropped: string[] = [];
  const notCourses: string[] = [];
  for (const c of raw.courses) {
    const code = c.code.trim();
    const title = c.title.trim();
    if (!code && !title) continue;
    if (!looksLikeCourse(code)) {
      notCourses.push([code, title].filter(Boolean).join(" "));
      continue;
    }
    const sources = c.sourceUrls
      .map((u) => idx.pages.get(normalizeUrl(u)))
      .filter((p): p is { url: string; title: string } => !!p)
      .filter((p, i, arr) => arr.findIndex((q) => q.url === p.url) === i);
    if (!sources.length) {
      dropped.push([code, title].filter(Boolean).join(" "));
      continue;
    }
    if (courses.some((k) => code && sameCode(k.code, code))) continue;
    const outcomes = c.outcomesFound ? c.outcomes.map((t) => t.trim()).filter(Boolean) : [];
    courses.push({
      id: `c${courses.length + 1}`,
      code,
      title,
      description: c.description.trim(),
      outcomes: outcomes.map((text, i) => ({ id: `c${courses.length + 1}-o${i + 1}`, text })),
      outcomesFound: outcomes.length > 0,
      sources,
      codeSeenInSource: codeInText(code, idx.corpus),
      note: c.note.trim(),
    });
  }
  const byName = (n: string) => skills.find((s) => s.name.trim().toLowerCase() === n.trim().toLowerCase());
  const matches: SkillMatch[] = [];
  for (const m of raw.matches) {
    const skill = byName(m.skill);
    const course = courses.find((c) => sameCode(c.code, m.courseCode) || (!c.code && c.title.toLowerCase() === m.courseCode.trim().toLowerCase()));
    if (!skill || !course || (m.level !== "strong" && m.level !== "partial")) continue;
    const existing = matches.find((x) => x.skillId === skill.id && x.courseId === course.id);
    if (existing) {
      if (existing.level === "partial" && m.level === "strong") Object.assign(existing, { level: "strong", evidence: m.evidence, why: m.why });
      continue;
    }
    matches.push({ skillId: skill.id, courseId: course.id, level: m.level, evidence: m.evidence.trim(), why: m.why.trim() });
  }
  return { courses, matches, searches: idx.searches, dropped, notCourses, notes: raw.notes.trim(), searchedAt: now.toISOString(), college };
}

/* ---------- coverage ---------- */

export function cellLevel(f: Findings | null, skillId: string, courseId: string): CoverageLevel {
  return f?.matches.find((m) => m.skillId === skillId && m.courseId === courseId)?.level ?? "none";
}

export function skillCoverage(f: Findings | null, skillId: string): { level: CoverageLevel; matches: SkillMatch[] } {
  const matches = (f?.matches ?? []).filter((m) => m.skillId === skillId).sort((a, b) => (a.level === b.level ? 0 : a.level === "strong" ? -1 : 1));
  const level: CoverageLevel = matches.some((m) => m.level === "strong") ? "strong" : matches.length ? "partial" : "none";
  return { level, matches };
}

export interface CoverageSummary {
  total: number;
  covered: number;
  strong: number;
  partial: number;
  gaps: JobSkill[];
  /** Courses that cover at least one skill */
  courseCount: number;
  sentence: string;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function summarize(skills: JobSkill[], f: Findings | null): CoverageSummary {
  let strong = 0;
  let partial = 0;
  const gaps: JobSkill[] = [];
  for (const s of skills) {
    const lv = skillCoverage(f, s.id).level;
    if (lv === "strong") strong++;
    else if (lv === "partial") partial++;
    else gaps.push(s);
  }
  const skillIds = new Set(skills.map((s) => s.id));
  const courseCount = new Set((f?.matches ?? []).filter((m) => skillIds.has(m.skillId)).map((m) => m.courseId)).size;
  const covered = strong + partial;
  const total = skills.length;
  let sentence: string;
  if (!total) sentence = "No skills to match yet.";
  else if (!covered) sentence = `None of the ${plural(total, "skill")} is covered by the courses found.`;
  else {
    sentence = `${covered} of ${plural(total, "skill")} ${covered === 1 ? "is" : "are"} covered by ${plural(courseCount, "course")}`;
    if (partial) sentence += ` (${strong} fully, ${partial} partly)`;
    sentence += gaps.length ? `; ${plural(gaps.length, "gap")}.` : "; no gaps.";
  }
  return { total, covered, strong, partial, gaps, courseCount, sentence };
}

/** Courses in the order the matrix shows them: most skills covered first, then unmatched ones. */
export function orderedCourses(f: Findings | null): FoundCourse[] {
  if (!f) return [];
  const n = (c: FoundCourse) => f.matches.filter((m) => m.courseId === c.id).reduce((a, m) => a + (m.level === "strong" ? 2 : 1), 0);
  return [...f.courses].sort((a, b) => n(b) - n(a));
}

/* ---------- CSV ---------- */

export function csvCell(v: string | number | boolean): string {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const KIND_LABEL = { technical: "Technical", professional: "Professional", credential: "Credential or license" } as const;
const LEVEL_LABEL: Record<CoverageLevel, string> = { strong: "Strong", partial: "Partial", none: "" };

export function courseLabel(c: FoundCourse): string {
  return [c.code, c.title].filter(Boolean).join(" ");
}

/** Skills × courses as CSV. Last rows: each course's source page and whether outcomes were found. */
export function matrixCsv(skills: JobSkill[], f: Findings | null): string {
  const courses = orderedCourses(f);
  const rows: string[][] = [];
  rows.push(["Skill", "Kind", "Required or preferred", ...courses.map(courseLabel), "Coverage", "Covered by"]);
  for (const s of skills) {
    const cov = skillCoverage(f, s.id);
    const by = cov.matches.map((m) => courses.find((c) => c.id === m.courseId)).filter(Boolean).map((c) => c!.code || c!.title);
    rows.push([
      s.name,
      KIND_LABEL[s.kind],
      s.required ? "Required" : "Preferred",
      ...courses.map((c) => LEVEL_LABEL[cellLevel(f, s.id, c.id)]),
      cov.level === "none" ? "Gap" : LEVEL_LABEL[cov.level],
      by.join("; "),
    ]);
  }
  if (courses.length) {
    rows.push(["Source page", "", "", ...courses.map((c) => c.sources[0]?.url ?? ""), "", ""]);
    rows.push(["Learning outcomes found", "", "", ...courses.map((c) => (c.outcomesFound ? "Yes" : "No")), "", ""]);
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function fileStem(jobTitle: string, college: College | College[]): string {
  const cs = Array.isArray(college) ? college : [college];
  const where = cs.length === 1 ? cs[0].domain.split(".")[0] : `${cs.length} colleges`;
  const base = `${jobTitle || "skills"} ${where} courses`;
  return base.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase().slice(0, 60) || "job-courses";
}

/* ---------- across colleges ---------- */

/** For one skill at one college: the courses that cover it, strong first, as "CODE Title". */
export function coursesFor(f: Findings | null, skillId: string): { label: string; code: string; courseId: string; level: MatchLevel }[] {
  if (!f) return [];
  return skillCoverage(f, skillId).matches.map((m) => {
    const c = f.courses.find((x) => x.id === m.courseId)!;
    return { label: courseLabel(c), code: c.code || c.title, courseId: c.id, level: m.level };
  });
}

/** Skills covered at no searched college. */
export function gapsEverywhere(skills: JobSkill[], all: Findings[]): JobSkill[] {
  return skills.filter((s) => all.every((f) => skillCoverage(f, s.id).level === "none"));
}

/** One sentence for the whole search: "9 of 12 skills are taught at at least one of 3 colleges; 3 gaps." */
export function acrossSentence(skills: JobSkill[], all: Findings[]): string {
  if (all.length <= 1) return summarize(skills, all[0] ?? null).sentence;
  const gaps = gapsEverywhere(skills, all).length;
  const covered = skills.length - gaps;
  return `${covered} of ${plural(skills.length, "skill")} ${covered === 1 ? "is" : "are"} taught at one or more of the ${all.length} colleges; ${gaps ? plural(gaps, "gap") + " everywhere" : "no gaps"}.`;
}

/** Skills × colleges as CSV: each cell lists the matching courses with their level. Then each college's detailed matrix (with source pages). */
export function collegesCsv(skills: JobSkill[], all: Findings[]): string {
  const rows: string[][] = [["Skill", "Kind", "Required or supporting", ...all.map((f) => f.college.name)]];
  for (const s of skills) {
    rows.push([s.name, KIND_LABEL[s.kind], s.required ? "Required" : "Preferred / supporting", ...all.map((f) => coursesFor(f, s.id).map((c) => `${c.label} (${LEVEL_LABEL[c.level]})`).join("; ") || "Gap")]);
  }
  let out = rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
  for (const f of all) out += `\r\n${csvCell(f.college.name)}\r\n` + matrixCsv(skills, f);
  return out;
}
