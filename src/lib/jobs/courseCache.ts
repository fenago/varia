/**
 * Saved course-search results, in this browser's IndexedDB.
 *
 * Results are saved per college AND per skill (not per job posting): "SQL queries at mdc.edu"
 * found once is reused by every later posting that asks for SQL. Skill names are matched with
 * LearnGraph's merge rule (word overlap >= 0.75), so "SQL" and "SQL queries" meet.
 * Each saved result records when it was found and expires after a term (catalogs change).
 *
 * Also keeps every finished run (a posting, its skills and what each college teaches) for the
 * reports on /axim/insights: gap report, equivalent courses across colleges, advising.
 *
 * Course catalogs are public; employer job text stays in this browser only.
 */
import { nameWords } from "@lib/learngraph/graph";
import type { College, Findings, FoundCourse, JobSkill, MatchLevel, SkillMatch, SourceKind } from "./types";

export const CACHE_DAYS = 120;
export const SAME_SKILL = 0.75;

/** One skill's result at one college. `matches` empty = searched, nothing teaches it (a gap). */
export interface SkillCacheEntry {
  key: string;
  domain: string;
  collegeName: string;
  skill: string;
  description: string;
  matches: { course: FoundCourse; level: MatchLevel; evidence: string; why: string }[];
  searchedAt: string;
}

/** A finished posting: kept for the reports. */
export interface SavedRun {
  id: string;
  savedAt: string;
  jobTitle: string;
  employer: string;
  sourceKind: SourceKind;
  skills: JobSkill[];
  findings: Findings[];
}

/** LearnGraph's name words, plus "-ies" plurals ("queries" -> "query"). */
export const skillWords = (name: string) => [...new Set(nameWords(name).map((w) => w.replace(/ie$/, "y")))];
/** Jaccard overlap of two skill names' words, as LearnGraph's merge measure. */
export function skillOverlap(a: string, b: string): number {
  const A = new Set(skillWords(a));
  const B = new Set(skillWords(b));
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const x of A) if (B.has(x)) n++;
  return n / (A.size + B.size - n);
}
export const normSkill = (name: string) => skillWords(name).sort().join(" ");
export const entryKey = (domain: string, skill: string) => `${domain.toLowerCase()}|${normSkill(skill)}`;

export function isFresh(e: { searchedAt: string }, now = Date.now(), days = CACHE_DAYS): boolean {
  const t = Date.parse(e.searchedAt);
  return Number.isFinite(t) && now - t < days * 86_400_000;
}

/** The saved entry for this skill, if any: the same normalized name, else the closest name with overlap >= 0.75. */
export function findEntry(skill: string, entries: SkillCacheEntry[]): SkillCacheEntry | null {
  const n = normSkill(skill);
  const exact = entries.find((e) => normSkill(e.skill) === n);
  if (exact) return exact;
  let best: SkillCacheEntry | null = null;
  let bestScore = 0;
  for (const e of entries) {
    const s = skillOverlap(skill, e.skill);
    if (s >= SAME_SKILL && s > bestScore) {
      best = e;
      bestScore = s;
    }
  }
  return best;
}

/** Split skills into those with a fresh saved result at this college and those still to search. */
export function splitCached(skills: JobSkill[], entries: SkillCacheEntry[], now = Date.now()): { hits: { skill: JobSkill; entry: SkillCacheEntry }[]; misses: JobSkill[] } {
  const fresh = entries.filter((e) => isFresh(e, now));
  const hits: { skill: JobSkill; entry: SkillCacheEntry }[] = [];
  const misses: JobSkill[] = [];
  for (const s of skills) {
    const e = findEntry(s.name, fresh);
    if (e) hits.push({ skill: s, entry: e });
    else misses.push(s);
  }
  return { hits, misses };
}

/** One entry per searched skill (gaps included), from a college's findings. */
export function entriesFromFindings(skills: JobSkill[], f: Findings): SkillCacheEntry[] {
  return skills.map((s) => ({
    key: entryKey(f.college.domain, s.name),
    domain: f.college.domain,
    collegeName: f.college.name,
    skill: s.name,
    description: s.description,
    matches: f.matches
      .filter((m) => m.skillId === s.id)
      .map((m) => ({ course: f.courses.find((c) => c.id === m.courseId)!, level: m.level, evidence: m.evidence, why: m.why }))
      .filter((m) => m.course),
    searchedAt: f.searchedAt,
  }));
}

const codeKey = (c: FoundCourse) => (c.code || c.title).toUpperCase().replace(/\s+/g, "");

/**
 * Findings for `college` built from saved entries plus (optionally) a fresh search of the rest.
 * Courses are merged by code; matches point at the merged courses and this posting's skill ids.
 */
export function combineFindings(college: College, hits: { skill: JobSkill; entry: SkillCacheEntry }[], fresh: Findings | null, now = new Date()): Findings {
  const courses: FoundCourse[] = [];
  const idOf = new Map<string, string>();
  const addCourse = (c: FoundCourse): string => {
    const k = codeKey(c);
    const have = idOf.get(k);
    if (have) {
      const cur = courses.find((x) => x.id === have)!;
      if (!cur.outcomesFound && c.outcomesFound) Object.assign(cur, { outcomes: c.outcomes, outcomesFound: true });
      for (const s of c.sources) if (!cur.sources.some((x) => x.url === s.url)) cur.sources.push(s);
      return have;
    }
    const id = `c${courses.length + 1}`;
    courses.push({ ...c, id, sources: [...c.sources], outcomes: [...c.outcomes] });
    idOf.set(k, id);
    return id;
  };
  const matches: SkillMatch[] = [];
  if (fresh) {
    const map = new Map(fresh.courses.map((c) => [c.id, addCourse(c)]));
    for (const m of fresh.matches) matches.push({ ...m, courseId: map.get(m.courseId)! });
  }
  for (const { skill, entry } of hits) {
    for (const m of entry.matches) {
      const courseId = addCourse(m.course);
      if (!matches.some((x) => x.skillId === skill.id && x.courseId === courseId)) matches.push({ skillId: skill.id, courseId, level: m.level, evidence: m.evidence, why: m.why });
    }
  }
  const oldest = hits.map((h) => h.entry.searchedAt).sort()[0];
  const reusedNote = hits.length ? `Reused saved results for ${hits.length} skill${hits.length === 1 ? "" : "s"} (searched ${new Date(oldest).toLocaleDateString()}).` : "";
  return {
    courses,
    matches,
    searches: fresh?.searches ?? [],
    dropped: fresh?.dropped ?? [],
    notCourses: fresh?.notCourses ?? [],
    notes: [fresh?.notes, reusedNote].filter(Boolean).join(" "),
    searchedAt: fresh?.searchedAt ?? now.toISOString(),
    college,
    reused: hits.length ? { skills: hits.map((h) => h.skill.name), oldest } : undefined,
  };
}

/** Stable id for a posting: the title plus its skill names, so a re-run replaces the earlier one. */
export function runId(jobTitle: string, skills: JobSkill[]): string {
  const s = `${jobTitle.toLowerCase().trim()}|${skills.map((k) => normSkill(k.name)).sort().join(",")}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return `run-${(h >>> 0).toString(36)}`;
}

/* ---------- IndexedDB (falls back to memory where it isn't available) ---------- */

const DB = "varia-courses";
const SKILLS = "skills";
const RUNS = "runs";
const mem = { [SKILLS]: new Map<string, unknown>(), [RUNS]: new Map<string, unknown>() };
let dbp: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  if (dbp) return dbp;
  dbp = new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SKILLS)) db.createObjectStore(SKILLS, { keyPath: "key" }).createIndex("domain", "domain");
        if (!db.objectStoreNames.contains(RUNS)) db.createObjectStore(RUNS, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbp;
}

function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

async function all<T>(store: typeof SKILLS | typeof RUNS): Promise<T[]> {
  const db = await open();
  if (!db) return [...mem[store].values()] as T[];
  return done(db.transaction(store).objectStore(store).getAll()) as Promise<T[]>;
}

async function put(store: typeof SKILLS | typeof RUNS, rows: unknown[]): Promise<void> {
  const db = await open();
  if (!db) {
    for (const r of rows) mem[store].set((r as { key?: string; id?: string }).key ?? (r as { id: string }).id, r);
    return;
  }
  const tx = db.transaction(store, "readwrite");
  for (const r of rows) tx.objectStore(store).put(r);
  await new Promise<void>((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

export async function savedFor(domain: string): Promise<SkillCacheEntry[]> {
  try {
    const db = await open();
    if (!db) return (await all<SkillCacheEntry>(SKILLS)).filter((e) => e.domain === domain);
    return (await done(db.transaction(SKILLS).objectStore(SKILLS).index("domain").getAll(domain))) as SkillCacheEntry[];
  } catch {
    return [];
  }
}

export async function saveEntries(entries: SkillCacheEntry[]): Promise<void> {
  try {
    await put(SKILLS, entries);
  } catch {
    /* saving is best-effort */
  }
}

export async function saveRun(run: SavedRun): Promise<void> {
  try {
    await put(RUNS, [run]);
  } catch {
    /* best-effort */
  }
}

export async function listRuns(): Promise<SavedRun[]> {
  try {
    return (await all<SavedRun>(RUNS)).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  } catch {
    return [];
  }
}

export async function deleteRun(id: string): Promise<void> {
  const db = await open();
  if (!db) return void mem[RUNS].delete(id);
  await done(db.transaction(RUNS, "readwrite").objectStore(RUNS).delete(id));
}

export async function cacheStats(): Promise<{ skills: number; colleges: string[]; runs: number; oldest: string | null }> {
  const [e, r] = await Promise.all([all<SkillCacheEntry>(SKILLS).catch(() => []), all<SavedRun>(RUNS).catch(() => [])]);
  return { skills: e.length, colleges: [...new Set(e.map((x) => x.collegeName))], runs: r.length, oldest: e.map((x) => x.searchedAt).sort()[0] ?? null };
}

export async function clearSaved(what: "skills" | "runs" | "all" = "all"): Promise<void> {
  const db = await open();
  const stores = what === "all" ? [SKILLS, RUNS] : [what];
  if (!db) return void stores.forEach((s) => mem[s as typeof SKILLS].clear());
  for (const s of stores) await done(db.transaction(s, "readwrite").objectStore(s).clear());
}
