import { describe, expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import {
  buildCanvasPackage,
  CANVAS_NS,
  imsDateTime,
  LOR_TYPE,
  markdownToHtml,
  packageFileName,
  packageIds,
  parseSpecDate,
  README_NAME,
  validateSpec,
} from "./cartridge";
import { CANVAS_GUIDE_LINKS, CANVAS_IMPORT_STEPS, importGuideText } from "./importGuide";
import { EMPTY_SPEC, type CanvasAssignmentSpec } from "./spec";

const SPEC: CanvasAssignmentSpec = {
  title: "Lab Report 3: Enzymes & <pH>",
  instructionsMarkdown: [
    "# Overview",
    "Write a **lab report** on the *catalase* experiment. See [the guide](https://example.edu/guide?a=1&b=2).",
    "Keep it under 5 pages.",
    "",
    "## Sections",
    "- Introduction",
    "- Methods & materials",
    "- Results",
    "",
    "1. Draft",
    "2. Revise",
    "",
    "<script>alert('x')</script> and [bad](javascript:alert(1))",
  ].join("\n"),
  pointsPossible: 20,
  gradingType: "points",
  submissionTypes: ["online_upload", "online_text_entry"],
  allowedExtensions: [".PDF", "docx"],
  dueAt: "2027-03-15T23:59", // EDT (UTC-4) -> 2027-03-16T03:59:00
  unlockAt: "2027-03-01", // date only -> midnight EST (UTC-5) -> 2027-03-01T05:00:00
  lockAt: "2027-03-20T12:00:00Z",
  assignmentGroup: "Lab Reports",
  allowedAttempts: 2,
  peerReviews: true,
  rubric: {
    title: "Lab report rubric",
    useForGrading: true,
    criteria: [
      {
        description: "Analysis",
        longDescription: "Interprets results < expected?",
        ratings: [
          { description: "Full marks", longDescription: "Clear & correct", points: 12 },
          { description: "Partial", points: 6 },
          { description: "None", points: 0 },
        ],
      },
      {
        description: "Writing",
        ratings: [
          { description: "Clear", points: 8 },
          { description: "Unclear", points: 0 },
        ],
      },
    ],
  },
  notes: "Grade with the TA.",
};

async function unzip(spec: CanvasAssignmentSpec): Promise<Record<string, string>> {
  const blob = await buildCanvasPackage(spec);
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  return Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strFromU8(v)]));
}

/** Minimal XML well-formedness check (the test env has no DOMParser). Throws on error. */
function assertWellFormed(xml: string, name = "xml"): void {
  let s = xml.replace(/^﻿/, "");
  s = s.replace(/^<\?xml[^?]*\?>\s*/, "").replace(/<!--[\s\S]*?-->/g, "");
  const stack: string[] = [];
  let roots = 0;
  const tagRe = /<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/y;
  let i = 0;
  const checkText = (t: string) => {
    if (t.includes("<")) throw new Error(`${name}: stray '<' near ${JSON.stringify(t.slice(0, 40))}`);
    const amp = t.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i);
    if (amp) throw new Error(`${name}: bare '&' near ${JSON.stringify(t.slice(0, 40))}`);
  };
  while (i < s.length) {
    const lt = s.indexOf("<", i);
    const text = lt === -1 ? s.slice(i) : s.slice(i, lt);
    checkText(text);
    if (stack.length === 0 && text.trim()) throw new Error(`${name}: text outside root`);
    if (lt === -1) break;
    tagRe.lastIndex = lt;
    const m = tagRe.exec(s);
    if (!m) throw new Error(`${name}: malformed tag at ${JSON.stringify(s.slice(lt, lt + 40))}`);
    const [whole, close, tag, attrs, selfClose] = m;
    checkText(attrs.replace(/=\s*("|')/g, "=").replace(/"|'/g, " "));
    const attrNames = [...attrs.matchAll(/([A-Za-z_][\w.:-]*)\s*=/g)].map((a) => a[1]);
    if (new Set(attrNames).size !== attrNames.length) throw new Error(`${name}: duplicate attribute in <${tag}>`);
    if (close) {
      if (stack.pop() !== tag) throw new Error(`${name}: mismatched </${tag}>`);
    } else if (!selfClose) {
      if (stack.length === 0) roots++;
      stack.push(tag);
    } else if (stack.length === 0) roots++;
    i = lt + whole.length;
  }
  if (stack.length) throw new Error(`${name}: unclosed <${stack[stack.length - 1]}>`);
  if (roots !== 1) throw new Error(`${name}: expected one root element, found ${roots}`);
}

function text(xml: string, tag: string): string | null {
  const m = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>|<${tag}/>`).exec(xml);
  return m ? (m[1] ?? "") : null;
}

describe("buildCanvasPackage", () => {
  it("writes the Canvas export layout", async () => {
    const files = await unzip(SPEC);
    const ids = packageIds(SPEC);
    const html = "lab-report-3-enzymes-and-ph.html";
    expect(Object.keys(files).sort()).toEqual(
      [
        "imsmanifest.xml",
        "course_settings/canvas_export.txt",
        "course_settings/assignment_groups.xml",
        "course_settings/rubrics.xml",
        `${ids.assignment}/assignment_settings.xml`,
        `${ids.assignment}/${html}`,
        README_NAME,
      ].sort(),
    );
    for (const id of Object.values(ids)) expect(id).toMatch(/^g[0-9a-f]{32}$/);
    expect(new Set(Object.values(ids)).size).toBe(4);
  });

  it("writes a CC 1.1 manifest Canvas identifies as a Canvas export", async () => {
    const files = await unzip(SPEC);
    const m = files["imsmanifest.xml"];
    const ids = packageIds(SPEC);
    expect(m).toContain('xmlns="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1"');
    expect(text(m, "schema")).toBe("IMS Common Cartridge");
    expect(text(m, "schemaversion")).toBe("1.1.0");
    expect(m).toContain("<lomimscc:string>Lab Report 3: Enzymes &amp; &lt;pH&gt;</lomimscc:string>");
    // package_identifier.rb looks for exactly this resource href
    expect(m).toContain(`<resource identifier="${ids.course}" type="${LOR_TYPE}" href="course_settings/canvas_export.txt">`);
    for (const f of ["assignment_groups.xml", "rubrics.xml", "canvas_export.txt"]) expect(m).toContain(`<file href="course_settings/${f}"/>`);
    // assignment_converter.rb: LOR resource with a file ending assignment_settings.xml and one ending html
    expect(m).toContain(`<resource identifier="${ids.assignment}" type="${LOR_TYPE}" href="${ids.assignment}/lab-report-3-enzymes-and-ph.html">`);
    expect(m).toContain(`<file href="${ids.assignment}/assignment_settings.xml"/>`);
    expect(m).not.toContain(README_NAME);
    expect(files["course_settings/canvas_export.txt"].length).toBeGreaterThan(0);
  });

  it("puts every setting in assignment_settings.xml", async () => {
    const files = await unzip(SPEC);
    const ids = packageIds(SPEC);
    const a = files[`${ids.assignment}/assignment_settings.xml`];
    expect(a).toContain(`<assignment identifier="${ids.assignment}" xmlns="${CANVAS_NS}"`);
    expect(text(a, "title")).toBe("Lab Report 3: Enzymes &amp; &lt;pH&gt;");
    expect(text(a, "points_possible")).toBe("20");
    expect(text(a, "grading_type")).toBe("points");
    expect(text(a, "submission_types")).toBe("online_upload,online_text_entry");
    expect(text(a, "allowed_extensions")).toBe("pdf,docx");
    expect(text(a, "due_at")).toBe("2027-03-16T03:59:00");
    expect(text(a, "unlock_at")).toBe("2027-03-01T05:00:00");
    expect(text(a, "lock_at")).toBe("2027-03-20T12:00:00");
    expect(text(a, "assignment_group_identifierref")).toBe(ids.group);
    expect(text(a, "allowed_attempts")).toBe("2");
    expect(text(a, "peer_reviews")).toBe("true");
    expect(text(a, "workflow_state")).toBe("unpublished");
    expect(text(a, "rubric_identifierref")).toBe(ids.rubric);
    expect(text(a, "rubric_use_for_grading")).toBe("true");
  });

  it("links the assignment group", async () => {
    const files = await unzip(SPEC);
    const g = files["course_settings/assignment_groups.xml"];
    expect(g).toContain(`<assignmentGroup identifier="${packageIds(SPEC).group}">`);
    expect(text(g, "title")).toBe("Lab Reports");
  });

  it("writes the rubric with criteria, ratings and points", async () => {
    const files = await unzip(SPEC);
    const r = files["course_settings/rubrics.xml"];
    expect(r).toContain(`<rubric identifier="${packageIds(SPEC).rubric}">`);
    expect(text(r, "title")).toBe("Lab report rubric");
    expect(text(r, "points_possible")).toBe("20");
    const criteria = [...r.matchAll(/<criterion>([\s\S]*?)<\/criterion>/g)].map((m) => m[1]);
    expect(criteria).toHaveLength(2);
    // the importer reads the FIRST <description> under <criterion>: it must be the criterion's own
    expect(text(criteria[0], "description")).toBe("Analysis");
    expect(text(criteria[0], "points")).toBe("12");
    expect(text(criteria[0], "long_description")).toBe("Interprets results &lt; expected?");
    const critId = text(criteria[0], "criterion_id");
    const ratings = [...criteria[0].matchAll(/<rating>([\s\S]*?)<\/rating>/g)].map((m) => m[1]);
    expect(ratings.map((x) => text(x, "description"))).toEqual(["Full marks", "Partial", "None"]);
    expect(ratings.map((x) => text(x, "points"))).toEqual(["12", "6", "0"]);
    expect(ratings.every((x) => text(x, "criterion_id") === critId)).toBe(true);
    expect(text(ratings[0], "long_description")).toBe("Clear &amp; correct");
    expect(text(criteria[1], "description")).toBe("Writing");
    expect(text(criteria[1], "points")).toBe("8");
    const ratingIds = [...r.matchAll(/<id>([^<]+)<\/id>/g)].map((m) => m[1]);
    expect(new Set(ratingIds).size).toBe(5);
  });

  it("escapes and converts the instructions", async () => {
    const files = await unzip(SPEC);
    const html = files[`${packageIds(SPEC).assignment}/lab-report-3-enzymes-and-ph.html`];
    expect(html).toContain("<title>Assignment: Lab Report 3: Enzymes &amp; &lt;pH&gt;</title>");
    expect(html).toContain("<h2>Overview</h2>");
    expect(html).toContain("<h3>Sections</h3>");
    expect(html).toContain("<strong>lab report</strong>");
    expect(html).toContain("<em>catalase</em>");
    expect(html).toContain('<a href="https://example.edu/guide?a=1&amp;b=2">the guide</a>');
    expect(html).toContain("<ul><li>Introduction</li><li>Methods &amp; materials</li><li>Results</li></ul>");
    expect(html).toContain("<ol><li>Draft</li><li>Revise</li></ol>");
    expect(html).toContain("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("javascript:alert(1)\"");
    expect(html).not.toMatch(/href="javascript/i);
  });

  it("produces well-formed XML everywhere", async () => {
    const files = await unzip(SPEC);
    for (const [name, body] of Object.entries(files)) {
      if (name.endsWith(".xml")) {
        expect(body.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
        expect(() => assertWellFormed(body, name)).not.toThrow();
      }
      if (name.endsWith(".html")) expect(() => assertWellFormed(body, name)).not.toThrow();
    }
    expect(() => assertWellFormed("<a><b></a>")).toThrow();
    expect(() => assertWellFormed("<a>x & y</a>")).toThrow();
  });

  it("includes the README tailored to the assignment", async () => {
    const files = await unzip(SPEC);
    const readme = files[README_NAME];
    expect(readme).toContain('How to import "Lab Report 3: Enzymes & <pH>" into Canvas');
    expect(readme).toContain("Canvas Course Export Package");
    expect(readme).toContain("lab-report-3-enzymes-and-ph-canvas-assignment.imscc");
    expect(readme).toContain("Grade with the TA.");
    expect(readme).toContain("\r\n");
  });

  it("handles a minimal spec without a rubric or dates", async () => {
    const spec = { ...EMPTY_SPEC, title: "Reflection", instructionsMarkdown: "Write one page." };
    const files = await unzip(spec);
    expect(files["course_settings/rubrics.xml"]).toBeUndefined();
    expect(files["imsmanifest.xml"]).not.toContain("rubrics.xml");
    const a = files[`${packageIds(spec).assignment}/assignment_settings.xml`];
    expect(a).toContain("<due_at/>");
    expect(a).not.toContain("rubric_identifierref");
    expect(text(a, "allowed_attempts")).toBe("-1");
    expect(text(a, "allowed_extensions")).toBe("");
    expect(text(a, "submission_types")).toBe("online_upload");
    for (const [name, body] of Object.entries(files)) if (name.endsWith(".xml")) assertWellFormed(body, name);
  });

  it("maps not-graded and no-submission assignments the way Canvas stores them", async () => {
    const files = await unzip({ ...EMPTY_SPEC, title: "Ungraded", instructionsMarkdown: "x", gradingType: "not_graded" });
    const a = files[`${packageIds({ ...EMPTY_SPEC, title: "Ungraded" }).assignment}/assignment_settings.xml`];
    expect(text(a, "submission_types")).toBe("not_graded");
    const files2 = await unzip({ ...EMPTY_SPEC, title: "Paper", instructionsMarkdown: "x", submissionTypes: ["on_paper"], allowedExtensions: ["pdf"] });
    const b = files2[`${packageIds({ ...EMPTY_SPEC, title: "Paper" }).assignment}/assignment_settings.xml`];
    expect(text(b, "submission_types")).toBe("on_paper");
    expect(text(b, "allowed_extensions")).toBe("");
  });

  it("uses stable identifiers so re-importing updates instead of duplicating", () => {
    expect(packageIds(SPEC)).toEqual(packageIds({ ...SPEC }));
    expect(packageIds(SPEC).assignment).not.toBe(packageIds({ ...SPEC, title: "Other" }).assignment);
  });
});

describe("dates", () => {
  it("treats zone-less times as America/New_York, honouring DST", () => {
    expect(imsDateTime(parseSpecDate("2027-01-10T09:00", false)!)).toBe("2027-01-10T14:00:00");
    expect(imsDateTime(parseSpecDate("2027-07-10T09:00", false)!)).toBe("2027-07-10T13:00:00");
    expect(imsDateTime(parseSpecDate("2027-07-10", true)!)).toBe("2027-07-11T03:59:59");
    expect(imsDateTime(parseSpecDate("2027-07-10T09:00:00-07:00", false)!)).toBe("2027-07-10T16:00:00");
    expect(parseSpecDate(null, true)).toBeNull();
    expect(parseSpecDate("next friday", true)).toBeNaN();
    expect(parseSpecDate("2027-02-31", true)).toBeNaN();
  });
});

describe("markdownToHtml", () => {
  it("keeps plain text line breaks and escapes everything", () => {
    expect(markdownToHtml("a < b\nc & d")).toBe("<p>a &lt; b<br/>c &amp; d</p>");
    expect(markdownToHtml("Use `x < 1` here")).toBe("<p>Use <code>x &lt; 1</code> here</p>");
    expect(markdownToHtml("snake_case_name stays")).toBe("<p>snake_case_name stays</p>");
    expect(markdownToHtml("3. third\n4. fourth")).toBe('<ol start="3"><li>third</li><li>fourth</li></ol>');
  });
});

describe("validateSpec", () => {
  it("accepts a good spec", () => {
    expect(validateSpec(SPEC)).toEqual([]);
  });
  it("reports blocking problems", () => {
    const bad: CanvasAssignmentSpec = {
      ...SPEC,
      title: " ",
      instructionsMarkdown: "",
      pointsPossible: 25,
      submissionTypes: ["online_text_entry"],
      allowedExtensions: ["p d f"],
      dueAt: "2027-13-01",
      unlockAt: "2027-03-10T00:00",
      lockAt: "2027-03-05T00:00",
    };
    const problems = validateSpec(bad).join("\n");
    expect(problems).toMatch(/title/);
    expect(problems).toMatch(/instructions/);
    expect(problems).toMatch(/add up to 20 points, not the assignment's 25/);
    expect(problems).toMatch(/only apply to file uploads/);
    expect(problems).toMatch(/“p d f”/);
    expect(problems).toMatch(/due date “2027-13-01” is not a valid date/);
    expect(problems).toMatch(/locks before \(or when\) it unlocks/);
  });
  it("flags rubric ratings out of order and an unusable peer-review setup", () => {
    const spec: CanvasAssignmentSpec = {
      ...SPEC,
      submissionTypes: ["on_paper"],
      allowedExtensions: [],
      rubric: { title: "R", useForGrading: false, criteria: [{ description: "C", ratings: [{ description: "lo", points: 0 }, { description: "hi", points: 5 }] }] },
    };
    const problems = validateSpec(spec).join("\n");
    expect(problems).toMatch(/highest to lowest/);
    expect(problems).toMatch(/Peer reviews need an online submission type/);
  });
});

describe("import guide", () => {
  it("exports steps, links and a file name", () => {
    expect(CANVAS_IMPORT_STEPS.length).toBeGreaterThanOrEqual(8);
    expect(CANVAS_IMPORT_STEPS.map((s) => s.title).join(" ")).toMatch(/Import Course Content/);
    expect(CANVAS_GUIDE_LINKS.every((l) => l.url.startsWith("https://community.instructure.com/"))).toBe(true);
    expect(packageFileName(SPEC)).toBe("lab-report-3-enzymes-and-ph-canvas-assignment.imscc");
    expect(packageFileName({ ...EMPTY_SPEC })).toBe("assignment-canvas-assignment.imscc");
    expect(importGuideText(SPEC)).toMatch(/1\. Download the package/);
  });
});
