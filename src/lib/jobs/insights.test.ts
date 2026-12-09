import { describe, expect, it } from "vitest";
import { combineFindings, entriesFromFindings, findEntry, isFresh, runId, saveEntries, savedFor, saveRun, listRuns, splitCached, type SavedRun } from "./courseCache";
import { advising, assessPlan, clusterNames, courseLevel, courseSequence, equivalents, gapReport, gapReportCsv, skillDepths, stableUuid, taskBrief, toCasePackage, toRsdCollection, RSD_CONTEXT } from "./insights";
import type { Findings, FoundCourse, JobSkill } from "./types";

const sk = (id: string, name: string, prereqs: string[] = [], required = true): JobSkill => ({ id, name, description: `${name} at work`, kind: "technical", required, quote: name, prereqs });
const course = (id: string, code: string, title = code): FoundCourse => ({ id, code, title, description: `${title} description`, outcomes: [], outcomesFound: false, sources: [{ url: `https://mdc.edu/${code.replace(/\s/g, "")}`, title }], codeSeenInSource: true, note: "" });
const MDC = { name: "Miami Dade College", domain: "mdc.edu" };
const RIO = { name: "Rio Salado College", domain: "riosalado.edu" };

const SKILLS = [sk("s1", "SQL queries"), sk("s2", "Spreadsheets"), sk("s3", "Dashboards", ["s1", "s2"]), sk("s4", "Data storytelling", ["s3"]), sk("s5", "Forecasting", ["s1"])];
const F: Findings = {
  courses: [course("c1", "CGS 1540C", "Databases"), course("c2", "CGS 1100", "Spreadsheets"), course("c3", "CAP 1788", "Intro analytics"), course("c4", "CAP 2761C", "Advanced analytics")],
  matches: [
    { skillId: "s1", courseId: "c4", level: "strong", evidence: "Write SQL", why: "" },
    { skillId: "s2", courseId: "c2", level: "strong", evidence: "Use spreadsheets", why: "" },
    { skillId: "s3", courseId: "c3", level: "strong", evidence: "Build dashboards", why: "" },
    { skillId: "s4", courseId: "c3", level: "partial", evidence: "Present data", why: "" },
  ],
  searches: [],
  dropped: [],
  notes: "",
  searchedAt: "2026-12-01T00:00:00Z",
  college: MDC,
};

describe("course cache", () => {
  it("matches the same skill under a slightly different name", () => {
    const entries = entriesFromFindings(SKILLS, F);
    expect(findEntry("SQL query", entries)?.skill).toBe("SQL queries");
    expect(findEntry("Machine learning", entries)).toBeNull();
  });
  it("splits hits and misses and expires old entries", () => {
    const entries = entriesFromFindings(SKILLS.slice(0, 2), F);
    const now = Date.parse("2026-12-09T00:00:00Z");
    const { hits, misses } = splitCached(SKILLS, entries, now);
    expect(hits.map((h) => h.skill.id)).toEqual(["s1", "s2"]);
    expect(misses.map((m) => m.id)).toEqual(["s3", "s4", "s5"]);
    expect(isFresh({ searchedAt: "2026-01-01T00:00:00Z" }, now)).toBe(false);
  });
  it("saves gaps too, so they aren't searched again", () => {
    const e = entriesFromFindings(SKILLS, F).find((x) => x.skill === "Forecasting")!;
    expect(e.matches).toEqual([]);
  });
  it("combines saved and new results, merging courses by code", () => {
    const entries = entriesFromFindings(SKILLS, F);
    const { hits } = splitCached([sk("a", "SQL queries"), sk("b", "Dashboards")], entries, Date.parse("2026-12-09"));
    const fresh: Findings = { ...F, courses: [course("x1", "CAP 2761C", "Advanced analytics")], matches: [{ skillId: "c", courseId: "x1", level: "partial", evidence: "e", why: "" }], notes: "New search." };
    const out = combineFindings(MDC, hits, fresh);
    expect(out.courses.map((c) => c.code)).toEqual(["CAP 2761C", "CAP 1788"]);
    expect(out.matches.find((m) => m.skillId === "a")?.courseId).toBe(out.matches.find((m) => m.skillId === "c")?.courseId);
    expect(out.reused?.skills).toEqual(["SQL queries", "Dashboards"]);
    expect(out.notes).toMatch(/New search\. Reused saved results for 2 skills/);
  });
  it("stores entries and runs (memory fallback without IndexedDB)", async () => {
    await saveEntries(entriesFromFindings(SKILLS, F));
    expect((await savedFor("mdc.edu")).length).toBe(5);
    expect(await savedFor("other.edu")).toEqual([]);
    const run: SavedRun = { id: runId("Analyst", SKILLS), savedAt: "2026-12-09", jobTitle: "Analyst", employer: "", sourceKind: "job", skills: SKILLS, findings: [F] };
    await saveRun(run);
    await saveRun({ ...run, savedAt: "2026-12-10" });
    expect((await listRuns()).length).toBe(1);
    expect(runId("analyst ", [...SKILLS].reverse())).toBe(run.id);
  });
});

describe("course order", () => {
  it("reads levels from Florida course codes", () => {
    expect(courseLevel("CAP 2761C")).toBe(2);
    expect(courseLevel("SPC2608")).toBe(2);
    expect(courseLevel("D427")).toBeNull();
  });
  it("computes skill depths", () => {
    expect(Object.fromEntries(skillDepths(SKILLS))).toEqual({ s1: 0, s2: 0, s3: 1, s4: 2, s5: 1 });
  });
  it("orders courses by prerequisites and flags a skill taught before its prerequisite", () => {
    const { steps, flags, untaught } = courseSequence(SKILLS, F);
    const order = steps.map((s) => s.course.code);
    expect(order.indexOf("CAP 2761C")).toBeLessThan(order.indexOf("CAP 1788"));
    expect(order.indexOf("CGS 1100")).toBeLessThan(order.indexOf("CAP 1788"));
    expect(flags.some((f) => f.kind === "order" && /CAP 1788.*Dashboards.*SQL queries.*CAP 2761C/.test(f.text))).toBe(true);
    expect(untaught.map((s) => s.name)).toEqual(["Forecasting"]);
  });
  it("flags a prerequisite nothing teaches", () => {
    const f2 = { ...F, matches: F.matches.filter((m) => m.skillId !== "s2") };
    expect(courseSequence(SKILLS, f2).flags.some((x) => x.kind === "missing" && /Spreadsheets/.test(x.text))).toBe(true);
  });
});

const run = (id: string, title: string, skills: JobSkill[], findings: Findings[]): SavedRun => ({ id, savedAt: "2026-12-09", jobTitle: title, employer: "", sourceKind: "job", skills, findings });

describe("reports across postings", () => {
  const r1 = run("r1", "Data analyst", SKILLS, [F]);
  const r2 = run("r2", "BI developer", [sk("t1", "SQL query writing"), sk("t2", "Forecasting", [], false), sk("t3", "Cloud warehouses")], [{ ...F, matches: [{ skillId: "t1", courseId: "c1", level: "strong", evidence: "SQL", why: "" }] }]);

  it("clusters skill names, labelled by the most common wording", () => {
    const { of, reps } = clusterNames(["SQL query", "SQL queries", "Forecasting", "SQL queries"]);
    expect(of[0]).toBe(of[1]);
    expect(of[2]).not.toBe(of[0]);
    expect(reps[of[0]]).toBe("SQL queries");
  });
  it("ranks gaps by how many postings ask for them", () => {
    const { rows, postings } = gapReport([r1, r2], "mdc.edu");
    expect(postings).toBe(2);
    expect(rows[0]).toMatchObject({ skill: "Forecasting", postings: 2, required: 1, coverage: "none" });
    const sql = rows.find((r) => r.skill === "SQL queries")!;
    expect(sql.postings).toBe(1);
    expect(gapReportCsv(rows, "MDC").split("\n")[1]).toMatch(/^Forecasting,,2,1,Not found \(gap\)/);
  });
  it("finds equivalent courses at different colleges", () => {
    const rio: Findings = { ...F, college: RIO, courses: [course("r1", "CIS 276DB", "SQL and dashboards")], matches: [{ skillId: "s1", courseId: "r1", level: "strong", evidence: "", why: "" }, { skillId: "s3", courseId: "r1", level: "strong", evidence: "", why: "" }] };
    const mdc: Findings = { ...F, matches: [{ skillId: "s1", courseId: "c4", level: "strong", evidence: "", why: "" }, { skillId: "s3", courseId: "c4", level: "partial", evidence: "", why: "" }] };
    const eq = equivalents([run("x", "Analyst", SKILLS, [mdc, rio])]);
    expect(eq).toHaveLength(1);
    expect(eq[0]).toMatchObject({ label: "Likely equivalent", overlap: 1 });
    expect(eq[0].shared.sort()).toEqual(["Dashboards", "SQL queries"]);
  });
  it("lists, per course, the skills and jobs it serves", () => {
    const a = advising([r1, r2], "mdc.edu");
    expect(a.find((x) => x.course.startsWith("CAP 1788"))?.skills).toEqual(["Dashboards", "Data storytelling"]);
    expect(a.find((x) => x.course.startsWith("CGS 1540C"))?.jobs).toEqual(["BI developer"]);
  });
});

describe("where to assess", () => {
  it("covers every fully taught skill with the fewest courses", () => {
    const f2 = { ...F, matches: [...F.matches, { skillId: "s2", courseId: "c4", level: "strong" as const, evidence: "Sheets", why: "" }] };
    const p = assessPlan(SKILLS, f2);
    expect(p.bundles[0].course.code).toBe("CAP 2761C");
    expect(p.bundles[0].skills.map((x) => x.skill.id).sort()).toEqual(["s1", "s2"]);
    expect(p.bundles.flatMap((b) => b.skills.map((x) => x.skill.id)).sort()).toEqual(["s1", "s2", "s3"]);
    expect(p.partialOnly.map((x) => x.skill.id)).toEqual(["s4"]);
    expect(p.gaps.map((x) => x.id)).toEqual(["s5"]);
    expect(taskBrief(p.bundles[0], "Analyst", "Acme", "MDC")).toMatch(/Authentic task for CAP 2761C Advanced analytics at MDC[\s\S]*- SQL queries/);
  });
});

describe("open-standard exports", () => {
  it("makes stable, UUID-shaped ids", () => {
    expect(stableUuid("a")).toBe(stableUuid("a"));
    expect(stableUuid("a")).not.toBe(stableUuid("b"));
    expect(stableUuid("a")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
  it("exports Rich Skill Descriptors with courses as alignments", () => {
    const c = toRsdCollection(SKILLS, [F], { jobTitle: "Analyst", employer: "Acme", creator: "Miami Dade College", now: new Date("2026-12-09") }) as { type: string; skills: Record<string, unknown>[] };
    expect(c.type).toBe("RichSkillCollection");
    expect(c.skills[0]).toMatchObject({ "@context": RSD_CONTEXT, type: "RichSkillDescriptor", skillName: "SQL queries", status: "draft" });
    expect(c.skills[0].alignments).toEqual([{ id: "https://mdc.edu/CAP2761C", skillName: "CAP 2761C Advanced analytics", isPartOf: { id: "https://mdc.edu", name: "Miami Dade College courses" } }]);
  });
  it("exports a CASE package with prerequisites and course links", () => {
    const p = toCasePackage(SKILLS, [F], { jobTitle: "Analyst", employer: "", creator: "MDC", now: new Date("2026-12-09") }) as { CFItems: { CFItemType: string }[]; CFAssociations: { associationType: string; originNodeURI: { title: string }; destinationNodeURI: { title: string } }[] };
    expect(p.CFItems.filter((i) => i.CFItemType === "Skill")).toHaveLength(5);
    expect(p.CFItems.filter((i) => i.CFItemType === "Course")).toHaveLength(3);
    const pre = p.CFAssociations.filter((a) => a.associationType === "precedes").map((a) => `${a.originNodeURI.title}>${a.destinationNodeURI.title}`);
    expect(pre).toContain("SQL queries>Dashboards");
    expect(p.CFAssociations.filter((a) => a.associationType === "isRelatedTo")).toHaveLength(3);
  });
});
