import { acrossSentence, collegesCsv, gapsEverywhere, codeInText, indexSources, matrixCsv, normalizeUrl, sameCode, sanitizeFindings,
  looksLikeCourse, skillCoverage, summarize, csvCell, type RawFindings } from "./coverage";
import { normalizeDomain, researchTools } from "./tools";
import { migrateJobs, withoutPrograms } from "./store";
import type { Findings, JobSkill } from "./types";

const college = { name: "Miami Dade College", domain: "mdc.edu" };
const sk = (id: string, name: string, required = true): JobSkill => ({ id, name, description: `${name} at work`, kind: "technical", required, quote: name });
const skills = [sk("s1", "SQL queries"), sk("s2", "Excel pivot tables"), sk("s3", "Power BI dashboards", false), sk("s4", "Spanish")];

// What a research response looks like: a search, its results, a fetch, cited text.
const research = [
  [
    { type: "text", text: "I'll search." },
    { type: "server_tool_use", id: "t1", name: "web_search", input: { query: "SQL database course" } },
    {
      type: "web_search_tool_result",
      tool_use_id: "t1",
      content: [
        { type: "web_search_result", url: "https://www.mdc.edu/catalog/cop1000/", title: "COP 1000 Intro to Programming Logic", encrypted_content: "x" },
        { type: "web_search_result", url: "https://flscns.fldoe.org/course/CTS2437", title: "CTS 2437 - SQL Fundamentals", encrypted_content: "x" },
      ],
    },
    { type: "server_tool_use", id: "t2", name: "web_fetch", input: { url: "https://www.mdc.edu/catalog/cgs1100" } },
    {
      type: "web_fetch_tool_result",
      tool_use_id: "t2",
      content: { type: "web_fetch_result", url: "https://www.mdc.edu/catalog/cgs1100", content: { type: "document", title: "Microcomputer Applications", source: { type: "text", media_type: "text/plain", data: "CGS1100 Microcomputer Applications. Competency 3: create pivot tables." } } },
    },
    { type: "text", text: "CTS 2437 teaches SQL.", citations: [{ type: "web_search_result_location", url: "https://flscns.fldoe.org/course/CTS2437", title: "CTS 2437", cited_text: "Students write SELECT and JOIN queries" }] },
  ],
  [{ type: "text", text: " Done." }],
];

const raw: RawFindings = {
  courses: [
    { code: "CTS 2437", title: "SQL Fundamentals", description: "Relational databases.", outcomes: ["Write SELECT queries with JOIN"], outcomesFound: true, sourceUrls: ["https://flscns.fldoe.org/course/CTS2437/"], note: "" },
    { code: "CGS1100", title: "Microcomputer Applications", description: "", outcomes: ["ignored"], outcomesFound: false, sourceUrls: ["http://mdc.edu/catalog/cgs1100#top"], note: "" },
    { code: "XYZ 9999", title: "Invented Course", description: "", outcomes: ["Made up"], outcomesFound: true, sourceUrls: ["https://www.mdc.edu/not-in-results"], note: "" },
    { code: "25073", title: "Data Analytics A.S.", description: "", outcomes: [], outcomesFound: false, sourceUrls: ["https://flscns.fldoe.org/course/CTS2437/"], note: "" },
    { code: "", title: "Associate in Science in Data Analytics", description: "", outcomes: [], outcomesFound: false, sourceUrls: ["https://flscns.fldoe.org/course/CTS2437/"], note: "" },
    { code: "COP 9998", title: "No URL", description: "", outcomes: [], outcomesFound: false, sourceUrls: [], note: "" },
  ],
  matches: [
    { skill: "SQL queries", courseCode: "CTS2437", level: "strong", evidence: "Write SELECT queries with JOIN", why: "" },
    { skill: "excel pivot tables", courseCode: "CGS 1100", level: "partial", evidence: "pivot tables", why: "" },
    { skill: "Excel pivot tables", courseCode: "CGS 1100", level: "strong", evidence: "Competency 3", why: "" },
    { skill: "Power BI dashboards", courseCode: "XYZ 9999", level: "strong", evidence: "Made up", why: "" },
    { skill: "SQL queries", courseCode: "25073", level: "strong", evidence: "program", why: "" },
    { skill: "Unknown skill", courseCode: "CTS 2437", level: "strong", evidence: "", why: "" },
  ],
  notes: "Spanish was not found.",
};

describe("indexSources", () => {
  const idx = indexSources(research);
  it("collects every page from search results, fetches and citations", () => {
    expect([...idx.pages.keys()].sort()).toEqual(["flscns.fldoe.org/course/CTS2437", "mdc.edu/catalog/cgs1100", "mdc.edu/catalog/cop1000"].sort());
  });
  it("records searches and fetches in order", () => {
    expect(idx.searches).toEqual(["SQL database course", "Read https://www.mdc.edu/catalog/cgs1100"]);
  });
  it("keeps the text we really received and tags cited notes with their source", () => {
    expect(idx.corpus).toContain("Students write SELECT and JOIN queries");
    expect(idx.corpus).toContain("CGS1100 Microcomputer Applications");
    expect(idx.notes).toContain("CTS 2437 teaches SQL. [source: https://flscns.fldoe.org/course/CTS2437]");
    expect(idx.notes.endsWith("Done.")).toBe(true);
  });
});

describe("sanitizeFindings", () => {
  const f = sanitizeFindings(raw, indexSources(research), skills, college, new Date("2026-12-01T12:00:00Z"));
  it("drops any course without a URL that came back from the search", () => {
    expect(f.courses.map((c) => c.code)).toEqual(["CTS 2437", "CGS1100"]);
    expect(f.dropped).toEqual(["XYZ 9999 Invented Course", "COP 9998 No URL"]);
  });
  it("leaves out programs and program codes: they are not courses", () => {
    expect(f.notCourses).toEqual(["25073 Data Analytics A.S.", "Associate in Science in Data Analytics"]);
    expect(f.matches.some((m) => m.evidence === "program")).toBe(false);
  });
  it("recognizes course codes by their letter prefix and number", () => {
    for (const c of ["MAC 1105", "CGS1540C", "NUR 2420L", "cts-2437", "COP 1000", "D427", "CIS105"]) expect(looksLikeCourse(c)).toBe(true);
    for (const c of ["25073", "1102000000", "", "A.S.", "AS 12"]) expect(looksLikeCourse(c)).toBe(false);
  });
  it("uses the URL as returned, not as Claude retyped it", () => {
    expect(f.courses[0].sources[0].url).toBe("https://flscns.fldoe.org/course/CTS2437");
    expect(f.courses[1].sources[0].url).toBe("https://www.mdc.edu/catalog/cgs1100");
  });
  it("keeps outcomes only when they were found", () => {
    expect(f.courses[0].outcomesFound).toBe(true);
    expect(f.courses[0].outcomes.map((o) => o.text)).toEqual(["Write SELECT queries with JOIN"]);
    expect(f.courses[1].outcomesFound).toBe(false);
    expect(f.courses[1].outcomes).toEqual([]);
  });
  it("flags whether the code appears in text we actually received", () => {
    expect(f.courses[0].codeSeenInSource).toBe(true);
    expect(f.courses[1].codeSeenInSource).toBe(true);
  });
  it("keeps matches to real skills and kept courses, upgrading duplicates to the stronger level", () => {
    expect(f.matches.map((m) => [m.skillId, m.courseId, m.level])).toEqual([
      ["s1", "c1", "strong"],
      ["s2", "c2", "strong"],
    ]);
    expect(f.searchedAt).toBe("2026-12-01T12:00:00.000Z");
  });
});

describe("coverage summary", () => {
  const f: Findings = {
    courses: [
      { id: "c1", code: "CTS 2437", title: "SQL", description: "", outcomes: [], outcomesFound: false, sources: [{ url: "https://a", title: "" }], codeSeenInSource: true, note: "" },
      { id: "c2", code: "CGS 1100", title: "Apps", description: "", outcomes: [], outcomesFound: false, sources: [{ url: "https://b", title: "" }], codeSeenInSource: true, note: "" },
      { id: "c3", code: "ENC 1101", title: "Writing", description: "", outcomes: [], outcomesFound: false, sources: [{ url: "https://c", title: "" }], codeSeenInSource: false, note: "" },
    ],
    matches: [
      { skillId: "s1", courseId: "c1", level: "strong", evidence: "", why: "" },
      { skillId: "s2", courseId: "c2", level: "partial", evidence: "", why: "" },
      { skillId: "s2", courseId: "c1", level: "strong", evidence: "", why: "" },
    ],
    searches: [],
    dropped: [],
    notes: "",
    searchedAt: "",
    college,
  };
  it("counts covered skills, courses used and gaps", () => {
    const s = summarize(skills, f);
    expect(s.covered).toBe(2);
    expect(s.strong).toBe(2);
    expect(s.partial).toBe(0);
    expect(s.courseCount).toBe(2);
    expect(s.gaps.map((g) => g.id)).toEqual(["s3", "s4"]);
    expect(s.sentence).toBe("2 of 4 skills are covered by 2 courses; 2 gaps.");
  });
  it("says how many are only partly covered", () => {
    const g = { ...f, matches: [...f.matches, { skillId: "s3", courseId: "c3", level: "partial" as const, evidence: "", why: "" }] };
    expect(summarize(skills, g).sentence).toBe("3 of 4 skills are covered by 3 courses (2 fully, 1 partly); 1 gap.");
  });
  it("handles nothing found and nothing to match", () => {
    expect(summarize(skills, null).sentence).toBe("None of the 4 skills is covered by the courses found.");
    expect(summarize([], f).sentence).toBe("No skills to match yet.");
    expect(summarize([skills[0]], f).sentence).toBe("1 of 1 skill is covered by 1 course; no gaps.");
  });
  it("takes the best level per skill", () => {
    expect(skillCoverage(f, "s2").level).toBe("strong");
    expect(skillCoverage(f, "s2").matches[0].level).toBe("strong");
    expect(skillCoverage(f, "s4").level).toBe("none");
  });
  it("writes the matrix as CSV, most useful course first, with sources", () => {
    const csv = matrixCsv(skills, f);
    const lines = csv.trim().split("\r\n");
    expect(lines[0]).toBe("Skill,Kind,Required or preferred,CTS 2437 SQL,CGS 1100 Apps,ENC 1101 Writing,Coverage,Covered by");
    expect(lines[1]).toBe("SQL queries,Technical,Required,Strong,,,Strong,CTS 2437");
    expect(lines[2]).toBe("Excel pivot tables,Technical,Required,Strong,Partial,,Strong,CTS 2437; CGS 1100");
    expect(lines[3]).toBe("Power BI dashboards,Technical,Preferred,,,,Gap,");
    expect(lines[5]).toBe("Source page,,,https://a,https://b,https://c,,");
    expect(lines[6]).toBe("Learning outcomes found,,,No,No,No,,");
  });
  it("escapes CSV cells", () => {
    expect(csvCell('say "hi", ok')).toBe('"say ""hi"", ok"');
    expect(csvCell("line\nbreak")).toBe('"line\nbreak"');
    expect(csvCell("plain")).toBe("plain");
  });
});

describe("helpers", () => {
  it("normalizes URLs and course codes", () => {
    expect(normalizeUrl("HTTPS://WWW.MDC.edu/a/b/#x")).toBe("mdc.edu/a/b");
    expect(sameCode("CTS 2437", "cts-2437")).toBe(true);
    expect(sameCode("CTS 2437", "CTS 2438")).toBe(false);
    expect(sameCode("", "")).toBe(false);
    expect(codeInText("COP 1000", "see COP1000 for details")).toBe(true);
  });
  it("cleans a typed college domain", () => {
    expect(normalizeDomain("https://www.MDC.edu/catalog")).toBe("mdc.edu");
    expect(normalizeDomain("valenciacollege.edu")).toBe("valenciacollege.edu");
    expect(normalizeDomain("not a domain")).toBeNull();
  });
  it("searches the college and the statewide site, capped and direct", () => {
    const [search, fetch] = researchTools("claude-opus-5-5", "mdc.edu");
    expect(search).toMatchObject({ type: "web_search_20260209", allowed_domains: ["mdc.edu", "flscns.fldoe.org"], allowed_callers: ["direct"] });
    expect(fetch).toMatchObject({ type: "web_fetch_20260209", allowed_callers: ["direct"] });
    expect(researchTools("claude-haiku-4-5", "mdc.edu")[0].type).toBe("web_search_20250305");
  });
});

describe("across colleges", () => {
  const two = (domain: string, name: string, matches: { skillId: string; level: "strong" | "partial" }[]): Findings => ({
    courses: [{ id: "c1", code: `${domain.slice(0, 3).toUpperCase()} 1000`, title: "Course", description: "", outcomes: [], outcomesFound: false, sources: [{ url: `https://${domain}/c`, title: "" }], codeSeenInSource: true, note: "" }],
    matches: matches.map((m) => ({ ...m, courseId: "c1", evidence: "", why: "" })),
    searches: [],
    dropped: [],
    notes: "",
    searchedAt: "2026-12-01T00:00:00Z",
    college: { name, domain },
  });
  const a = two("mdc.edu", "Miami Dade College", [{ skillId: "s1", level: "strong" }]);
  const b = two("broward.edu", "Broward College", [{ skillId: "s2", level: "partial" }]);

  it("a gap is a skill no searched college teaches", () => {
    expect(gapsEverywhere(skills, [a, b]).map((s) => s.id)).toEqual(["s3", "s4"]);
    expect(acrossSentence(skills, [a, b])).toBe("2 of 4 skills are taught at one or more of the 2 colleges; 2 gaps everywhere.");
    expect(acrossSentence(skills, [a])).toBe(summarize(skills, a).sentence);
  });

  it("CSV lists each college's courses per skill, then each college's matrix", () => {
    const csv = collegesCsv(skills, [a, b]);
    expect(csv.split("\r\n")[0]).toBe("Skill,Kind,Required or supporting,Miami Dade College,Broward College");
    expect(csv).toContain("SQL queries,Technical,Required,MDC 1000 Course (Strong),Gap");
    expect(csv).toContain("Excel pivot tables,Technical,Required,Gap,BRO 1000 Course (Partial)");
    expect(csv).toContain("\r\nBroward College\r\nSkill,");
  });

  it("a v1 saved page (one college, one result) opens as v2", () => {
    const v2 = migrateJobs({ step: "results", college: { name: "Broward College", domain: "broward.edu" }, jobText: "x", jobTitle: "", employer: "", skills, findings: b, draft: null }, 1);
    expect(v2.colleges).toEqual([{ name: "Broward College", domain: "broward.edu" }]);
    expect(v2.findings).toEqual([b]);
    expect(v2.sourceKind).toBe("job");
    expect((v2 as unknown as Record<string, unknown>).college).toBeUndefined();
  });
});

describe("saved results from before the program filter", () => {
  it("drop a program listed as a course, and its matches", () => {
    const base = sanitizeFindings({ ...raw, courses: raw.courses.slice(0, 2) }, indexSources(research), skills, college);
    const prog = { ...base.courses[0], id: "c9", code: "25073", title: "Data Analytics A.S." };
    const f = { ...base, courses: [...base.courses, prog], matches: [...base.matches, { skillId: "s4", courseId: "c9", level: "partial" as const, evidence: "", why: "" }] };
    const g = withoutPrograms(f);
    expect(g.courses.map((c) => c.code)).toEqual(["CTS 2437", "CGS1100"]);
    expect(g.matches.some((m) => m.courseId === "c9")).toBe(false);
    expect(g.notCourses).toEqual(["25073 Data Analytics A.S."]);
    expect(migrateJobs({ findings: [f] }, 2).findings[0].courses).toHaveLength(2);
  });
});
