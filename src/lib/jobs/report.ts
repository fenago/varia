/** Word report for "Skills to courses" (docx, built in the browser). */
import { Document, ExternalHyperlink, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import { acrossSentence, cellLevel, courseLabel, coursesFor, orderedCourses, skillCoverage, summarize } from "./coverage";
import type { Findings, JobMatchState } from "./types";

const KIND = { technical: "Technical", professional: "Professional", credential: "Credential or license" } as const;
const LEVEL = { strong: "Strong", partial: "Partial", none: "—" } as const;

const p = (text: string, o: { bold?: boolean; muted?: boolean; italics?: boolean; size?: number } = {}) =>
  new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text, bold: o.bold, italics: o.italics, size: o.size ?? 22, color: o.muted ? "5D5D60" : undefined })] });
const h = (text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel] = HeadingLevel.HEADING_1) => new Paragraph({ heading: level, spacing: { before: 240, after: 120 }, children: [new TextRun(text)] });
const bullet = (text: string) => new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text, size: 21 })] });
const cell = (text: string, bold = false) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text, bold, size: 18 })] })] });
const link = (url: string, label = url) => new Paragraph({ spacing: { after: 80 }, children: [new ExternalHyperlink({ link: url, children: [new TextRun({ text: label, style: "Hyperlink", size: 20 })] })] });

const SOURCE = { job: "the job", exam: "the test", problem: "the problem" } as const;

function collegeSection(st: JobMatchState, f: Findings): (Paragraph | Table)[] {
  const sum = summarize(st.skills, f);
  const courses = orderedCourses(f);
  const out: (Paragraph | Table)[] = [
    h(f.college.name),
    p(`Courses searched on ${f.college.domain} and the Florida Statewide Course Numbering System, ${new Date(f.searchedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}.`, { muted: true }),
    p(sum.sentence, { bold: true }),
    ...(sum.gaps.length ? [p(`Gaps: ${sum.gaps.map((s) => s.name).join(", ")}.`)] : []),
    ...(f.notes ? [p(f.notes, { muted: true })] : []),
  ];
  if (!courses.length) return out;
  out.push(
    p("Strong: a course outcome directly teaches the skill. Partial: it touches the skill or covers part of it.", { muted: true, size: 19 }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ tableHeader: true, children: [cell("Skill", true), ...courses.map((c) => cell(c.code || c.title, true)), cell("Coverage", true)] }),
        ...st.skills.map((s) => new TableRow({ children: [cell(s.name), ...courses.map((c) => cell(LEVEL[cellLevel(f, s.id, c.id)])), cell(skillCoverage(f, s.id).level === "none" ? "Gap" : LEVEL[skillCoverage(f, s.id).level])] })),
      ],
    }),
  );
  for (const c of courses) {
    out.push(h(courseLabel(c), HeadingLevel.HEADING_2));
    if (c.description) out.push(p(c.description));
    if (c.outcomesFound) {
      out.push(p("Learning outcomes", { bold: true }));
      for (const o of c.outcomes) out.push(bullet(o.text));
    } else out.push(p("Learning outcomes weren't found on the pages searched. Check the course outline before relying on this match.", { italics: true }));
    const covers = f.matches.filter((m) => m.courseId === c.id);
    if (covers.length) {
      out.push(p("Skills it covers", { bold: true }));
      for (const m of covers) out.push(bullet(`${st.skills.find((s) => s.id === m.skillId)?.name ?? ""} (${LEVEL[m.level].toLowerCase()}): ${m.evidence}`));
    }
    if (c.note) out.push(p(c.note, { muted: true }));
    out.push(p("Source", { bold: true }));
    for (const s of c.sources) out.push(link(s.url, s.title ? `${s.title} — ${s.url}` : s.url));
  }
  return out;
}

export async function jobReportDocx(st: JobMatchState): Promise<Blob> {
  const all = st.findings;
  const required = st.sourceKind === "job" ? ["Required", "Preferred"] : ["Assessed directly", "Supporting"];
  const children: (Paragraph | Table)[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(`${st.jobTitle || "Skills"}: skills and matching courses`)] }),
    p([st.employer, st.colleges.map((c) => c.name).join(", ")].filter(Boolean).join(" · "), { muted: true }),
    h("Summary"),
    p(all.length ? acrossSentence(st.skills, all) : "Courses not searched yet.", { bold: true }),
    h(`Skills ${SOURCE[st.sourceKind]} needs`),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ tableHeader: true, children: ["Skill", "Kind", required.join(" or "), "From the source"].map((t) => cell(t, true)) }),
        ...st.skills.map((s) => new TableRow({ children: [cell(`${s.name}: ${s.description}`), cell(KIND[s.kind]), cell(s.required ? required[0] : required[1]), cell(s.quote ? `“${s.quote}”` : "Added by reviewer")] })),
      ],
    }),
  ];
  if (all.length > 1) {
    children.push(
      h("Which courses teach each skill, by college"),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({ tableHeader: true, children: [cell("Skill", true), ...all.map((f) => cell(f.college.name, true))] }),
          ...st.skills.map((s) => new TableRow({ children: [cell(s.name), ...all.map((f) => cell(coursesFor(f, s.id).map((c) => `${c.code} (${LEVEL[c.level].toLowerCase()})`).join(", ") || "Gap"))] })),
        ],
      }),
    );
  }
  for (const f of all) children.push(...collegeSection(st, f));
  if (st.draft) {
    const d = st.draft;
    children.push(
      h(`PROPOSAL: ${d.title}`),
      p(`A proposed new ${d.kind} drafted by Claude to close the gaps. It is not an approved ${d.kind} and has no course number. Faculty review it before anything else happens.`, { italics: true }),
      p(d.description),
      p("Learning outcomes", { bold: true }),
      ...d.outcomes.map((o) => bullet(`${o.text}${o.skillIds.length ? ` (serves: ${o.skillIds.map((id) => st.skills.find((s) => s.id === id)?.name).filter(Boolean).join(", ")})` : ""}`)),
      p(`Suggested assessment: ${d.assessment.title}`, { bold: true }),
      p(d.assessment.description),
      p(d.rationale, { muted: true }),
    );
  }
  children.push(p("Made with VARIA. Course details come from the college's public web pages; check them against the current catalog.", { muted: true, size: 18 }));
  const doc = new Document({ creator: "VARIA", title: `${st.jobTitle || "Job"} — matching courses`, sections: [{ children }] });
  return Packer.toBlob(doc);
}
