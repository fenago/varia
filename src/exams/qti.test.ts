import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { canvasQuizGuide, canvasQuizImportSteps } from "./canvasQuizGuide";
import { ASSESSMENT_META, buildCanvasQuizFiles, buildCanvasQuizPackage, canvasQuizWarnings, fmtNum } from "./qti";
import type { Exam, ExamQuestion, ExamVersion } from "./types";

const base = { skill: "s", difficulty: "medium" as const };
const questions: ExamQuestion[] = [
  { ...base, id: "q1", type: "multiple_choice", points: 2, stem: "Pick **one** <script>alert(1)</script> & go", choices: [{ text: "A & B", correct: false }, { text: "<C>", correct: true }] },
  { ...base, id: "q2", type: "multiple_answers", points: 3, stem: "Pick all", choices: [{ text: "x", correct: true }, { text: "y", correct: false }, { text: "z", correct: true }] },
  { ...base, id: "q3", type: "true_false", points: 1, stem: "Sky is blue?", choices: [{ text: "True", correct: true }, { text: "False", correct: false }] },
  { ...base, id: "q4", type: "matching", points: 4, stem: "Match", pairs: [{ left: "H2O", right: "water" }, { left: "NaCl", right: "salt" }, { left: "Ice", right: "water" }] },
  { ...base, id: "q5", type: "fill_blank", points: 1, stem: "Capital of France: ____", answers: ["Paris", "paris ", "Île \"de\" France"] },
  { ...base, id: "q6", type: "numeric", points: 2, stem: "0.1 + 0.2 = ?", numeric: { answer: 0.3, tolerance: 0.01 } },
  { ...base, id: "q7", type: "short_answer", points: 3, stem: "Explain", modelAnswer: "Because *reasons* & <more>" },
  { ...base, id: "q8", type: "essay", points: 10, stem: "Write an essay\n\n- point one\n- point two", modelAnswer: "A good essay covers X." },
  { ...base, id: "q9", type: "problem", points: 5, stem: "Solve 2x = 4", modelAnswer: "x = 2" },
  { ...base, id: "q10", type: "case", points: 6, stem: "A patient presents…", modelAnswer: "Assess airway first." },
];
const exam: Exam = { title: "Midterm <1> & \"Stats\"", course: "STA 101", instructions: "No calculators.\n\n**Good luck**", questions };
const versionB = questions
  .map((q) => (q.type === "numeric" ? { ...q, stem: "0.2 + 0.4 = ?", numeric: { answer: 0.6, tolerance: 0 } } : { ...q, stem: q.stem + " (B)" }))
  .reverse();
const versions: ExamVersion[] = [
  { label: "A", questions, checks: {} },
  { label: "B", questions: versionB, checks: {} },
];
const TODAY = new Date("2026-12-01T12:00:00Z");

/** Minimal XML well-formedness check: one root, balanced tags, quoted attributes, valid entities. */
function assertWellFormed(xml: string, name: string) {
  let s = xml.replace(/^﻿?<\?xml[^?]*\?>\s*/, "");
  const stack: string[] = [];
  let roots = 0;
  const entityOk = (text: string) => !/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(text);
  while (s.length) {
    const lt = s.indexOf("<");
    const text = lt < 0 ? s : s.slice(0, lt);
    if (!entityOk(text)) throw new Error(`${name}: bad entity in text "${text.slice(0, 60)}"`);
    if (text.includes(">")) throw new Error(`${name}: stray ">" in text`);
    if (lt < 0) {
      if (text.trim()) throw new Error(`${name}: text after root`);
      break;
    }
    if (!stack.length && text.trim()) throw new Error(`${name}: text outside root`);
    s = s.slice(lt);
    if (s.startsWith("<!--")) {
      s = s.slice(s.indexOf("-->") + 3);
      continue;
    }
    const m = /^<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/.exec(s);
    if (!m) throw new Error(`${name}: malformed tag at "${s.slice(0, 80)}"`);
    const [all, close, tag, attrs, selfClose] = m;
    if (!entityOk(attrs)) throw new Error(`${name}: bad entity in attributes of <${tag}>`);
    const attrNames = [...attrs.matchAll(/([A-Za-z_][\w.:-]*)\s*=/g)].map((a) => a[1]);
    if (new Set(attrNames).size !== attrNames.length) throw new Error(`${name}: duplicate attribute on <${tag}>`);
    if (close) {
      const open = stack.pop();
      if (open !== tag) throw new Error(`${name}: </${tag}> closes <${open}>`);
    } else {
      if (!stack.length) roots++;
      if (!selfClose) stack.push(tag);
    }
    s = s.slice(all.length);
  }
  if (stack.length) throw new Error(`${name}: unclosed <${stack.join("><")}>`);
  if (roots !== 1) throw new Error(`${name}: ${roots} root elements`);
}

/** Pull each <item>…</item> out of an assessment, keyed by its question_type. */
function items(xml: string) {
  return [...xml.matchAll(/<item [\s\S]*?<\/item>/g)].map((m) => {
    const t = /<fieldlabel>question_type<\/fieldlabel><fieldentry>([^<]+)</.exec(m[0])![1];
    const pts = /<fieldlabel>points_possible<\/fieldlabel><fieldentry>([^<]+)</.exec(m[0])![1];
    return { xml: m[0], type: t, points: Number(pts) };
  });
}

function unzip(mode: "per-version" | "mixed") {
  const pkg = buildCanvasQuizPackage(exam, versions, { mode }, TODAY);
  const files = unzipSync(pkg.bytes);
  const text: Record<string, string> = {};
  for (const [k, v] of Object.entries(files)) text[k] = strFromU8(v);
  return { pkg, text };
}

const EXPECTED_TYPES = [
  "multiple_choice_question",
  "multiple_answers_question",
  "true_false_question",
  "matching_question",
  "short_answer_question",
  "numerical_question",
  "essay_question",
  "essay_question",
  "essay_question",
  "essay_question",
];

describe("buildCanvasQuizPackage — per-version", () => {
  const { pkg, text } = unzip("per-version");
  const manifest = text["imsmanifest.xml"];
  const quizIds = [...manifest.matchAll(/<resource identifier="([^"]+)" type="imsqti_xmlv1p2">/g)].map((m) => m[1]);

  it("names the file and makes a zip blob", () => {
    expect(pkg.filename).toMatch(/^midterm.*-canvas-quiz-versions\.zip$/);
    expect(pkg.blob.type).toBe("application/zip");
    expect(pkg.blob.size).toBe(pkg.bytes.length);
  });

  it("lists one QTI assessment per version in the manifest, each with its assessment_meta", () => {
    expect(quizIds).toHaveLength(2);
    for (const id of quizIds) {
      expect(id).toMatch(/^g[0-9a-f]{32}$/);
      expect(manifest).toContain(`<file href="${id}/${id}.xml"/>`);
      expect(manifest).toContain(`href="${id}/${ASSESSMENT_META}"`);
      expect(text[`${id}/${id}.xml`]).toBeDefined();
      expect(text[`${id}/${ASSESSMENT_META}`]).toContain(`<quiz identifier="${id}"`);
    }
    expect(Object.keys(text).sort()).toEqual(["imsmanifest.xml", ...quizIds.flatMap((id) => [`${id}/${id}.xml`, `${id}/${ASSESSMENT_META}`])].sort());
  });

  it("titles quizzes per version and keeps each version's order", () => {
    const [a, b] = quizIds.map((id) => text[`${id}/${id}.xml`]);
    expect(a).toContain('title="Midterm &lt;1&gt; &amp; &quot;Stats&quot; — Version A"');
    expect(b).toContain("— Version B");
    expect(items(a).map((i) => i.type)).toEqual(EXPECTED_TYPES);
    expect(items(b).map((i) => i.type)).toEqual([...EXPECTED_TYPES].reverse());
    expect(items(a).map((i) => i.points)).toEqual(questions.map((q) => q.points));
  });

  it("every file is well-formed XML with the QTI 1.2 namespace", () => {
    for (const [name, xml] of Object.entries(text)) assertWellFormed(xml, name);
    const a = text[`${quizIds[0]}/${quizIds[0]}.xml`];
    expect(a).toContain('<questestinterop xmlns="http://www.imsglobal.org/xsd/ims_qtiasiv1p2"');
    expect(a).toContain('<section ident="root_section">');
  });

  it("writes correct-answer conditions for auto-graded types", () => {
    const it = items(text[`${quizIds[0]}/${quizIds[0]}.xml`]);
    const [mc, ma, tf, match, fib, num] = it;
    // MC: choice 1001 ("<C>") is correct
    expect(mc.xml).toContain('<response_lid ident="response1" rcardinality="Single">');
    expect(mc.xml).toContain('<varequal respident="response1">1001</varequal></conditionvar><setvar action="Set" varname="SCORE">100</setvar>');
    expect(mc.xml).toContain("&lt;C&gt;");
    // MA: and(1000, not 1001, 1002)
    expect(ma.xml).toContain('rcardinality="Multiple"');
    expect(ma.xml).toContain('<and><varequal respident="response1">1000</varequal><not><varequal respident="response1">1001</varequal></not><varequal respident="response1">1002</varequal></and>');
    expect(tf.xml).toContain('<varequal respident="response1">1000</varequal>');
    // matching: 3 lefts, 2 distinct rights, Add 33.33 each
    expect(match.xml.match(/<response_lid ident="response_\d+">/g)).toHaveLength(3);
    expect(match.xml.match(/<setvar varname="SCORE" action="Add">33\.33<\/setvar>/g)).toHaveLength(3);
    expect(match.xml).toContain('<varequal respident="response_1002">2000</varequal>'); // Ice -> water
    // fill blank: all accepted answers (trimmed), escaped
    expect(fib.xml).toContain('<varequal respident="response1">Paris</varequal><varequal respident="response1">paris</varequal><varequal respident="response1">Île &quot;de&quot; France</varequal>');
    // numeric with tolerance
    expect(num.xml).toContain('<render_fib fibtype="Decimal">');
    expect(num.xml).toContain('<or><varequal respident="response1">0.3</varequal><and><vargte respident="response1">0.29</vargte><varlte respident="response1">0.31</varlte></and></or>');
  });

  it("numeric with zero tolerance has only the exact match", () => {
    const b = items(text[`${quizIds[1]}/${quizIds[1]}.xml`]).find((i) => i.type === "numerical_question")!;
    expect(b.xml).toContain('<or><varequal respident="response1">0.6</varequal></or>');
    expect(b.xml).not.toContain("vargte");
  });

  it("hand-graded questions are essays with the model answer as general (neutral) feedback", () => {
    const essays = items(text[`${quizIds[0]}/${quizIds[0]}.xml`]).filter((i) => i.type === "essay_question");
    expect(essays).toHaveLength(4);
    for (const e of essays) {
      expect(e.xml).toContain('<respcondition continue="Yes"><conditionvar><other/></conditionvar><displayfeedback feedbacktype="Response" linkrefid="general_fb"/></respcondition>');
      expect(e.xml).toContain('<itemfeedback ident="general_fb">');
      expect(e.xml).not.toContain("correct_fb");
    }
    expect(essays[0].xml).toContain("&lt;p&gt;Because &lt;em&gt;reasons&lt;/em&gt; &amp;amp; &amp;lt;more&amp;gt;&lt;/p&gt;");
  });

  it("turns Markdown stems into safe HTML and escapes everything else", () => {
    const a = text[`${quizIds[0]}/${quizIds[0]}.xml`];
    // stem html is itself escaped inside mattext; the <script> is text, never markup
    expect(a).toContain("&lt;div&gt;&lt;p&gt;Pick &lt;strong&gt;one&lt;/strong&gt; &amp;lt;script&amp;gt;alert(1)&amp;lt;/script&amp;gt; &amp;amp; go&lt;/p&gt;&lt;/div&gt;");
    expect(a).not.toContain("<script>");
    expect(a).toContain("&lt;ul&gt;&lt;li&gt;point one&lt;/li&gt;&lt;li&gt;point two&lt;/li&gt;&lt;/ul&gt;");
  });

  it("assessment_meta: graded, one attempt, unpublished, answers hidden, total points", () => {
    const meta = text[`${quizIds[0]}/${ASSESSMENT_META}`];
    expect(meta).toContain("<quiz_type>assignment</quiz_type>");
    expect(meta).toContain(`<points_possible>${questions.reduce((s, q) => s + q.points, 0)}</points_possible>`);
    expect(meta).toContain("<allowed_attempts>1</allowed_attempts>");
    expect(meta).toContain("<available>false</available>");
    expect(meta).toContain("<show_correct_answers>false</show_correct_answers>");
    expect(meta).toContain("&lt;strong&gt;Good luck&lt;/strong&gt;");
  });

  it("is deterministic and item idents are unique", () => {
    const again = buildCanvasQuizFiles(exam, versions, { mode: "per-version" }, TODAY);
    expect(again).toEqual(text);
    const idents = Object.values(text).flatMap((x) => [...x.matchAll(/<item ident="([^"]+)"/g)].map((m) => m[1]));
    expect(new Set(idents).size).toBe(idents.length);
  });
});

describe("buildCanvasQuizPackage — mixed", () => {
  const { pkg, text } = unzip("mixed");
  const manifest = text["imsmanifest.xml"];
  const ids = [...manifest.matchAll(/<resource identifier="([^"]+)" type="imsqti_xmlv1p2">/g)].map((m) => m[1]);
  const xml = text[`${ids[0]}/${ids[0]}.xml`];

  it("is one quiz", () => {
    expect(pkg.filename).toMatch(/-canvas-quiz-mixed\.zip$/);
    expect(ids).toHaveLength(1);
    expect(xml).toContain("— Mixed versions");
    for (const [name, x] of Object.entries(text)) assertWellFormed(x, name);
  });

  it("makes one pick-1 question group per original question, in original order, same points", () => {
    const groups = [...xml.matchAll(/<section ident="(g[0-9a-f]{32})" title="([^"]*)">([\s\S]*?)<\/section>/g)];
    expect(groups).toHaveLength(questions.length);
    groups.forEach((g, i) => {
      const body = g[3];
      expect(body).toContain("<selection_number>1</selection_number>");
      expect(body).toContain(`<points_per_item>${questions[i].points}</points_per_item>`);
      const its = items(body);
      expect(its).toHaveLength(2);
      expect(its.every((x) => x.type === EXPECTED_TYPES[i] && x.points === questions[i].points)).toBe(true);
    });
    expect(text[`${ids[0]}/${ASSESSMENT_META}`]).toContain(`<points_possible>${questions.reduce((s, q) => s + q.points, 0)}</points_possible>`);
  });
});

describe("helpers", () => {
  it("fmtNum strips float noise", () => {
    expect(fmtNum(0.1 + 0.2)).toBe("0.3");
    expect(fmtNum(0.3 - 0.01)).toBe("0.29");
    expect(fmtNum(NaN)).toBe("0");
  });

  it("warns about questions that would import without a key", () => {
    const bad: ExamVersion = {
      label: "A",
      checks: {},
      questions: [
        { ...base, id: "x", type: "multiple_choice", points: 1, stem: "s", choices: [{ text: "a", correct: false }] },
        { ...base, id: "y", type: "numeric", points: 1, stem: "s" },
      ],
    };
    expect(canvasQuizWarnings([bad])).toHaveLength(2);
    expect(canvasQuizWarnings(versions)).toEqual([]);
  });

  it("refuses an empty version list", () => {
    expect(() => buildCanvasQuizPackage(exam, [], { mode: "per-version" })).toThrow();
  });

  it("guide has steps for both quiz engines and official links", () => {
    expect(canvasQuizImportSteps.classic.length).toBeGreaterThan(3);
    expect(canvasQuizImportSteps.newQuizzes.some((s) => s.title.includes("Convert content to New Quizzes"))).toBe(true);
    const g = canvasQuizGuide("mixed");
    expect(g.assign.classic).toHaveLength(1);
    expect(canvasQuizGuide("per-version").assign.newQuizzes.length).toBeGreaterThan(1);
    for (const l of g.links) expect(l.url).toMatch(/^https:\/\/community\.instructure\.com\/en\/kb\/articles\/\d+-/);
  });
});
