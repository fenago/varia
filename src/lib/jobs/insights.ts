/**
 * What the skill-to-course mapping tells you (/axim/insights). Plain functions, no model calls:
 *  1. courseSequence  course order from the skill map's prerequisites, with order checks
 *  2. gapReport       across many postings: what employers ask for that a college doesn't teach
 *  3. equivalents     courses at different colleges that teach the same skills
 *  4. assessPlan      the fewest courses in which to assess every skill, with a task brief
 *  5. advising        "this course builds these skills, for these jobs"
 *  6. toRsdCollection / toCasePackage  open-standard exports (Open Skills RSD JSON-LD, 1EdTech CASE)
 */
import { courseLabel, skillCoverage } from "./coverage";
import { normSkill, SAME_SKILL, skillOverlap, type SavedRun } from "./courseCache";
import type { CoverageLevel, Findings, FoundCourse, JobSkill } from "./types";

/* ---------- helpers ---------- */

/** Course level from a Florida-style code ("CAP 2761C" -> 2, "SPC2608" -> 2); null when the code has no level digit (e.g. WGU "D427"). */
export function courseLevel(code: string): number | null {
  const m = /^[A-Za-z]{2,4}\s*-?\s*(\d)\d{3}/.exec(code.trim());
  return m ? Number(m[1]) : null;
}

/** Each skill's depth: 0 when it builds on nothing, else 1 + its deepest prerequisite (loops ignored). */
export function skillDepths(skills: JobSkill[]): Map<string, number> {
  const byId = new Map(skills.map((s) => [s.id, s]));
  const memo = new Map<string, number>();
  const visit = (id: string, seen: Set<string>): number => {
    if (memo.has(id)) return memo.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const pre = (byId.get(id)?.prereqs ?? []).filter((p) => byId.has(p));
    const d = pre.length ? 1 + Math.max(...pre.map((p) => visit(p, seen))) : 0;
    seen.delete(id);
    memo.set(id, d);
    return d;
  };
  for (const s of skills) visit(s.id, new Set());
  return memo;
}

const taughtBy = (f: Findings, skillId: string) => f.matches.filter((m) => m.skillId === skillId);

/* ---------- 1. course order ---------- */

export interface SeqStep {
  course: FoundCourse;
  level: number | null;
  skills: { skill: JobSkill; level: "strong" | "partial" }[];
  /** Earlier courses this one builds on, and why */
  after: { course: FoundCourse; prereq: JobSkill; skill: JobSkill }[];
}
export interface SeqFlag {
  kind: "order" | "missing";
  text: string;
}

export function courseSequence(skills: JobSkill[], f: Findings | null): { steps: SeqStep[]; flags: SeqFlag[]; untaught: JobSkill[] } {
  if (!f) return { steps: [], flags: [], untaught: skills };
  const byId = new Map(skills.map((s) => [s.id, s]));
  const depth = skillDepths(skills);
  const used = f.courses.filter((c) => f.matches.some((m) => m.courseId === c.id && byId.has(m.skillId)));
  const teaches = (c: FoundCourse) => f.matches.filter((m) => m.courseId === c.id && byId.has(m.skillId));
  const teachesSkill = (c: FoundCourse, id: string) => teaches(c).some((m) => m.skillId === id);

  // Course A comes before course B when A teaches a prerequisite of a skill B teaches (and B doesn't teach it itself).
  const after = new Map<string, SeqStep["after"]>(used.map((c) => [c.id, []]));
  for (const b of used)
    for (const m of teaches(b)) {
      const skill = byId.get(m.skillId)!;
      for (const p of skill.prereqs ?? []) {
        const prereq = byId.get(p);
        if (!prereq || teachesSkill(b, p)) continue;
        for (const a of used) if (a.id !== b.id && teachesSkill(a, p) && !after.get(b.id)!.some((x) => x.course.id === a.id && x.prereq.id === p)) after.get(b.id)!.push({ course: a, prereq, skill });
      }
    }

  // Kahn's order; ties by catalog level, then the shallowest skill taught, then code.
  const minDepth = (c: FoundCourse) => Math.min(...teaches(c).map((m) => depth.get(m.skillId) ?? 0));
  const key = (c: FoundCourse) => [courseLevel(c.code) ?? 9, minDepth(c), c.code] as const;
  const cmp = (x: FoundCourse, y: FoundCourse) => {
    const a = key(x);
    const b = key(y);
    return a[0] - b[0] || a[1] - b[1] || a[2].localeCompare(b[2]);
  };
  const indeg = new Map(used.map((c) => [c.id, new Set(after.get(c.id)!.map((x) => x.course.id)).size]));
  const order: FoundCourse[] = [];
  let ready = used.filter((c) => indeg.get(c.id) === 0).sort(cmp);
  const placed = new Set<string>();
  while (ready.length) {
    const c = ready.shift()!;
    order.push(c);
    placed.add(c.id);
    for (const b of used)
      if (!placed.has(b.id) && after.get(b.id)!.some((x) => x.course.id === c.id)) {
        indeg.set(b.id, new Set(after.get(b.id)!.map((x) => x.course.id).filter((id) => !placed.has(id))).size);
        if (indeg.get(b.id) === 0 && !ready.includes(b)) ready.push(b);
      }
    ready = ready.sort(cmp);
  }
  order.push(...used.filter((c) => !placed.has(c.id)).sort(cmp)); // courses that depend on each other: kept by level

  const steps: SeqStep[] = order.map((c) => ({
    course: c,
    level: courseLevel(c.code),
    skills: teaches(c).map((m) => ({ skill: byId.get(m.skillId)!, level: m.level })),
    after: after.get(c.id)!,
  }));

  const flags: SeqFlag[] = [];
  for (const st of steps) {
    if (st.level === null) continue;
    const seen = new Set<string>();
    for (const a of st.after) {
      const lvA = courseLevel(a.course.code);
      if (lvA === null || lvA <= st.level || seen.has(a.prereq.id)) continue;
      const earlierToo = used.some((c) => c.id !== st.course.id && teachesSkill(c, a.prereq.id) && (courseLevel(c.code) ?? 9) <= st.level!);
      if (earlierToo) continue;
      seen.add(a.prereq.id);
      flags.push({ kind: "order", text: `${courseLabel(st.course)} (${st.level}000-level) teaches ${a.skill.name}, but its prerequisite ${a.prereq.name} is only taught in ${courseLabel(a.course)} (${lvA}000-level).` });
    }
  }
  for (const s of skills) {
    if (!taughtBy(f, s.id).length) continue;
    for (const p of s.prereqs ?? []) {
      const pre = byId.get(p);
      if (pre && !taughtBy(f, p).length) flags.push({ kind: "missing", text: `${s.name} is taught, but nothing found teaches ${pre.name}, which it builds on.` });
    }
  }
  const untaught = skills.filter((s) => !taughtBy(f, s.id).length);
  return { steps, flags, untaught };
}

/* ---------- skill clusters across postings ---------- */

/** Group skill names that mean the same thing (LearnGraph's merge rule). Returns cluster index per name. */
export function clusterNames(names: string[]): { of: number[]; reps: string[] } {
  const reps: string[] = [];
  const of = names.map((n) => {
    const k = normSkill(n);
    let best = -1;
    let score = 0;
    reps.forEach((r, i) => {
      const s = normSkill(r) === k ? 1 : skillOverlap(n, r);
      if (s >= SAME_SKILL && s > score) {
        best = i;
        score = s;
      }
    });
    if (best >= 0) return best;
    reps.push(n);
    return reps.length - 1;
  });
  // Label each group with its most common wording (first seen wins a tie).
  const labels = reps.map((r, i) => {
    const count = new Map<string, number>();
    names.forEach((n, j) => of[j] === i && count.set(n, (count.get(n) ?? 0) + 1));
    return [...count.entries()].reduce((a, b) => (b[1] > a[1] ? b : a), [r, 0] as [string, number])[0];
  });
  return { of, reps: labels };
}

/* ---------- 2. gap report across postings ---------- */

export interface GapRow {
  skill: string;
  names: string[];
  postings: number;
  required: number;
  jobs: string[];
  coverage: CoverageLevel;
  courses: string[];
}

const RANK: Record<CoverageLevel, number> = { strong: 2, partial: 1, none: 0 };

export function gapReport(runs: SavedRun[], domain: string): { rows: GapRow[]; postings: number } {
  const items: { name: string; run: SavedRun; skill: JobSkill; f: Findings }[] = [];
  for (const r of runs) {
    const f = r.findings.find((x) => x.college.domain === domain);
    if (f) for (const s of r.skills) items.push({ name: s.name, run: r, skill: s, f });
  }
  const { of, reps } = clusterNames(items.map((i) => i.name));
  const rows: GapRow[] = reps.map((skill) => ({ skill, names: [], postings: 0, required: 0, jobs: [], coverage: "none", courses: [] }));
  const counted = reps.map(() => new Set<string>());
  items.forEach((it, i) => {
    const row = rows[of[i]];
    if (!row.names.includes(it.name)) row.names.push(it.name);
    if (!counted[of[i]].has(it.run.id)) {
      counted[of[i]].add(it.run.id);
      row.postings++;
      if (it.skill.required) row.required++;
      if (it.run.jobTitle && !row.jobs.includes(it.run.jobTitle)) row.jobs.push(it.run.jobTitle);
    }
    const cov = skillCoverage(it.f, it.skill.id);
    if (RANK[cov.level] > RANK[row.coverage]) row.coverage = cov.level;
    for (const m of cov.matches) {
      const c = it.f.courses.find((x) => x.id === m.courseId);
      if (c && !row.courses.includes(courseLabel(c))) row.courses.push(courseLabel(c));
    }
  });
  rows.sort((a, b) => RANK[a.coverage] - RANK[b.coverage] || b.postings - a.postings || b.required - a.required || a.skill.localeCompare(b.skill));
  return { rows, postings: new Set(items.map((i) => i.run.id)).size };
}

export function gapReportCsv(rows: GapRow[], collegeName: string): string {
  const q = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const head = ["Skill", "Also called", "Postings asking for it", "Of those, required", `Taught at ${collegeName}`, "Courses", "Jobs"];
  const lv = { strong: "Yes", partial: "Partly", none: "Not found (gap)" } as const;
  return [head, ...rows.map((r) => [r.skill, r.names.filter((n) => n !== r.skill).join("; "), r.postings, r.required, lv[r.coverage], r.courses.join("; "), r.jobs.join("; ")])].map((r) => r.map(q).join(",")).join("\n");
}

/* ---------- 3. equivalent courses across colleges ---------- */

export interface Equivalent {
  a: { college: string; course: string };
  b: { college: string; course: string };
  shared: string[];
  onlyA: string[];
  onlyB: string[];
  overlap: number;
  label: "Likely equivalent" | "Overlapping";
}

export function equivalents(runs: SavedRun[]): Equivalent[] {
  const items: { college: string; domain: string; course: string; skill: string }[] = [];
  for (const r of runs)
    for (const f of r.findings)
      for (const m of f.matches) {
        const c = f.courses.find((x) => x.id === m.courseId);
        const s = r.skills.find((x) => x.id === m.skillId);
        if (c && s) items.push({ college: f.college.name, domain: f.college.domain, course: courseLabel(c), skill: s.name });
      }
  const { of, reps } = clusterNames(items.map((i) => i.skill));
  const courses = new Map<string, { college: string; domain: string; course: string; skills: Set<number> }>();
  items.forEach((it, i) => {
    const k = `${it.domain}|${it.course.toUpperCase()}`;
    if (!courses.has(k)) courses.set(k, { college: it.college, domain: it.domain, course: it.course, skills: new Set() });
    courses.get(k)!.skills.add(of[i]);
  });
  const list = [...courses.values()];
  const out: Equivalent[] = [];
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const A = list[i];
      const B = list[j];
      if (A.domain === B.domain) continue;
      const shared = [...A.skills].filter((x) => B.skills.has(x));
      if (!shared.length) continue;
      const overlap = shared.length / (A.skills.size + B.skills.size - shared.length);
      if (shared.length < 2 && overlap < 0.5) continue;
      out.push({
        a: { college: A.college, course: A.course },
        b: { college: B.college, course: B.course },
        shared: shared.map((x) => reps[x]),
        onlyA: [...A.skills].filter((x) => !B.skills.has(x)).map((x) => reps[x]),
        onlyB: [...B.skills].filter((x) => !A.skills.has(x)).map((x) => reps[x]),
        overlap,
        label: overlap >= 0.6 && shared.length >= 2 ? "Likely equivalent" : "Overlapping",
      });
    }
  return out.sort((x, y) => y.overlap - x.overlap || y.shared.length - x.shared.length);
}

/* ---------- 4. where to assess ---------- */

export interface AssessBundle {
  course: FoundCourse;
  skills: { skill: JobSkill; evidence: string }[];
}

/** The fewest courses that fully teach every skill that some course fully teaches (greedy set cover). */
export function assessPlan(skills: JobSkill[], f: Findings | null): { bundles: AssessBundle[]; partialOnly: { skill: JobSkill; courses: FoundCourse[] }[]; gaps: JobSkill[] } {
  if (!f) return { bundles: [], partialOnly: [], gaps: skills };
  const strong = (s: JobSkill) => f.matches.filter((m) => m.skillId === s.id && m.level === "strong");
  const left = new Set(skills.filter((s) => strong(s).length).map((s) => s.id));
  const bundles: AssessBundle[] = [];
  while (left.size) {
    let best: AssessBundle | null = null;
    for (const c of f.courses) {
      const got = skills.filter((s) => left.has(s.id)).flatMap((s) => strong(s).filter((m) => m.courseId === c.id).map((m) => ({ skill: s, evidence: m.evidence })));
      if (got.length && (!best || got.length > best.skills.length || (got.length === best.skills.length && (courseLevel(c.code) ?? 0) > (courseLevel(best.course.code) ?? 0)))) best = { course: c, skills: got };
    }
    if (!best) break;
    bundles.push(best);
    for (const x of best.skills) left.delete(x.skill.id);
  }
  bundles.sort((a, b) => b.skills.length - a.skills.length || (courseLevel(a.course.code) ?? 9) - (courseLevel(b.course.code) ?? 9));
  const partialOnly = skills
    .filter((s) => !strong(s).length && f.matches.some((m) => m.skillId === s.id))
    .map((s) => ({ skill: s, courses: f.matches.filter((m) => m.skillId === s.id).map((m) => f.courses.find((c) => c.id === m.courseId)!).filter(Boolean) }));
  const gaps = skills.filter((s) => !f.matches.some((m) => m.skillId === s.id));
  return { bundles, partialOnly, gaps };
}

/** A brief to paste into VARIA's task builder (/import): the employer context, the skills and the course outcomes. */
export function taskBrief(b: AssessBundle, jobTitle: string, employer: string, college: string): string {
  return [
    `Authentic task for ${courseLabel(b.course)} at ${college}`,
    `Built from: ${jobTitle || "an employer posting"}${employer ? ` (${employer})` : ""}`,
    "",
    "Skills the task must assess:",
    ...b.skills.map((x) => `- ${x.skill.name}: ${x.skill.description}${x.skill.quote ? ` (the employer says: "${x.skill.quote}")` : ""}`),
    "",
    "Course outcomes that teach them:",
    ...b.skills.map((x) => `- ${x.evidence}`),
    "",
    "Task idea: one realistic work problem from this employer's setting in which students use all of the skills above and produce something a hiring manager would recognize.",
    ...b.skills.filter((x) => x.skill.showIt).map((x) => `- For ${x.skill.name}: ${x.skill.showIt}`),
  ].join("\n");
}

/* ---------- 5. advising ---------- */

export interface AdviseCourse {
  course: string;
  description: string;
  url: string;
  skills: string[];
  jobs: string[];
}

export function advising(runs: SavedRun[], domain: string): AdviseCourse[] {
  const map = new Map<string, AdviseCourse>();
  for (const r of runs) {
    const f = r.findings.find((x) => x.college.domain === domain);
    if (!f) continue;
    for (const m of f.matches) {
      const c = f.courses.find((x) => x.id === m.courseId);
      const s = r.skills.find((x) => x.id === m.skillId);
      if (!c || !s) continue;
      const k = courseLabel(c).toUpperCase();
      if (!map.has(k)) map.set(k, { course: courseLabel(c), description: c.description, url: c.sources[0]?.url ?? "", skills: [], jobs: [] });
      const a = map.get(k)!;
      if (!a.skills.some((x) => x === s.name || skillOverlap(x, s.name) >= SAME_SKILL)) a.skills.push(s.name);
      if (r.jobTitle && !a.jobs.includes(r.jobTitle)) a.jobs.push(r.jobTitle);
    }
  }
  return [...map.values()].sort((a, b) => b.jobs.length - a.jobs.length || b.skills.length - a.skills.length || a.course.localeCompare(b.course));
}

/* ---------- 6. open-standard exports ---------- */

/** A stable UUID-shaped id from a string (so the same skill exports with the same id). */
export function stableUuid(s: string): string {
  let hex = "";
  for (let seed = 0; hex.length < 32; seed++) {
    let h = 2166136261 ^ seed;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    hex += (h >>> 0).toString(16).padStart(8, "0");
  }
  const v = hex.slice(0, 32).split("");
  v[12] = "5";
  v[16] = ((parseInt(v[16], 16) & 0x3) | 0x8).toString(16);
  const x = v.join("");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

export const RSD_CONTEXT = "https://rsd.openskillsnetwork.org/context-v1.json";
const BLOOM_NAMES = ["", "Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"];

interface ExportMeta {
  jobTitle: string;
  employer: string;
  creator: string;
  now?: Date;
}

/** Courses that fully teach a skill, across the colleges searched. */
function strongCourses(s: JobSkill, findings: Findings[]) {
  return findings.flatMap((f) =>
    f.matches
      .filter((m) => m.skillId === s.id && m.level === "strong")
      .map((m) => ({ f, c: f.courses.find((c) => c.id === m.courseId)! }))
      .filter((x) => x.c),
  );
}

/** Open Skills Network Rich Skill Descriptors, as a RichSkillCollection in OSMT's JSON-LD shape (status "draft"). */
export function toRsdCollection(skills: JobSkill[], findings: Findings[], meta: ExportMeta): object {
  const now = (meta.now ?? new Date()).toISOString();
  const name = `Skills for ${meta.jobTitle || "a job posting"}`;
  const cuuid = stableUuid(`collection|${name}`);
  const rsd = skills.map((s) => {
    const uuid = stableUuid(`skill|${normSkill(s.name)}`);
    return {
      "@context": RSD_CONTEXT,
      type: "RichSkillDescriptor",
      id: `urn:uuid:${uuid}`,
      uuid,
      creator: meta.creator,
      authors: ["VARIA skill extraction (LearnGraph method)"],
      status: "draft",
      creationDate: now,
      updateDate: now,
      publishDate: null,
      archiveDate: null,
      skillName: s.name,
      skillStatement: s.description,
      keywords: [s.required ? "required" : "preferred", ...(s.bloom ? [`Bloom: ${BLOOM_NAMES[s.bloom]}`] : [])],
      categories: [s.kind],
      certifications: s.kind === "credential" ? [{ name: s.name }] : [],
      standards: [],
      alignments: strongCourses(s, findings).map(({ f, c }) => ({ id: c.sources[0]?.url ?? `https://${f.college.domain}`, skillName: courseLabel(c), isPartOf: { id: `https://${f.college.domain}`, name: `${f.college.name} courses` } })),
      occupations: [],
      employers: meta.employer ? [{ name: meta.employer }] : [],
      collections: [{ uuid: cuuid, name }],
    };
  });
  return {
    "@context": RSD_CONTEXT,
    type: "RichSkillCollection",
    id: `urn:uuid:${cuuid}`,
    uuid: cuuid,
    name,
    description: `Skills extracted from ${meta.jobTitle || "a job posting"}${meta.employer ? ` (${meta.employer})` : ""}, with the courses that teach them. Draft for faculty review.`,
    creator: meta.creator,
    author: "VARIA",
    status: "draft",
    creationDate: now,
    updateDate: now,
    publishDate: null,
    archiveDate: null,
    skills: rsd,
  };
}

/** 1EdTech CASE 1.0 CFPackage: skills and courses as CFItems; "precedes" for prerequisites, "isRelatedTo" for courses that fully teach a skill. */
export function toCasePackage(skills: JobSkill[], findings: Findings[], meta: ExportMeta): object {
  const now = (meta.now ?? new Date()).toISOString();
  const title = `Skills for ${meta.jobTitle || "a job posting"}`;
  const docId = stableUuid(`case-doc|${title}`);
  const docUri = { title, identifier: docId, uri: `urn:uuid:${docId}` };
  const node = (identifier: string, t: string) => ({ title: t, identifier, uri: `urn:uuid:${identifier}` });
  const skillId = new Map(skills.map((s) => [s.id, stableUuid(`skill|${normSkill(s.name)}`)]));
  const items: object[] = [];
  const assoc: object[] = [];
  const link = (type: string, from: { title: string; identifier: string; uri: string }, to: { title: string; identifier: string; uri: string }) => {
    const identifier = stableUuid(`assoc|${type}|${from.identifier}|${to.identifier}`);
    assoc.push({ identifier, uri: `urn:uuid:${identifier}`, associationType: type, originNodeURI: from, destinationNodeURI: to, CFDocumentURI: docUri, lastChangeDateTime: now });
  };
  for (const s of skills) {
    const id = skillId.get(s.id)!;
    items.push({ identifier: id, uri: `urn:uuid:${id}`, fullStatement: s.description || s.name, abbreviatedStatement: s.name, CFItemType: "Skill", notes: s.quote ? `Source: "${s.quote}"` : undefined, CFDocumentURI: docUri, lastChangeDateTime: now });
    link("isChildOf", node(id, s.name), docUri);
  }
  const courseIds = new Map<string, string>();
  for (const s of skills) {
    for (const p of s.prereqs ?? []) {
      const pre = skills.find((x) => x.id === p);
      if (pre) link("precedes", node(skillId.get(p)!, pre.name), node(skillId.get(s.id)!, s.name));
    }
    for (const { f, c } of strongCourses(s, findings)) {
      const label = `${courseLabel(c)} (${f.college.name})`;
      if (!courseIds.has(label)) {
        const cid = stableUuid(`course|${f.college.domain}|${courseLabel(c)}`);
        courseIds.set(label, cid);
        items.push({ identifier: cid, uri: `urn:uuid:${cid}`, fullStatement: c.description || c.title, abbreviatedStatement: c.title, humanCodingScheme: c.code, CFItemType: "Course", notes: `${f.college.name}${c.sources[0] ? `. Source: ${c.sources[0].url}` : ""}`, CFDocumentURI: docUri, lastChangeDateTime: now });
        link("isChildOf", node(cid, label), docUri);
      }
      link("isRelatedTo", node(skillId.get(s.id)!, s.name), node(courseIds.get(label)!, label));
    }
  }
  return {
    CFDocument: { identifier: docId, uri: docUri.uri, creator: meta.creator, title, lastChangeDateTime: now, description: `Skills from ${meta.jobTitle || "a job posting"}${meta.employer ? ` (${meta.employer})` : ""} with prerequisites and the courses that teach them. Draft for faculty review.`, language: "en", adoptionStatus: "Draft", CFPackageURI: docUri },
    CFItems: items,
    CFAssociations: assoc,
  };
}
