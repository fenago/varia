/** Word files for printing: one per version, all answer keys in one file, and who-gets-which. Zipped in the browser. */
import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType, PageBreak } from "docx";
import { strToU8, zipSync } from "fflate";
import { isAutoGraded, type Exam, type ExamQuestion, type ExamVersion, type VersionPlan } from "./types";
import { assignmentSheet, shuffle } from "./versions";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const safe = (s: string) => s.replace(/[^A-Za-z0-9 ._-]+/g, "").trim().replace(/\s+/g, " ") || "exam";
const csvCell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

/** Right-hand column of a matching question as printed in this version. */
export function matchingColumn(q: ExamQuestion, label: string): string[] {
  return shuffle((q.pairs ?? []).map((p) => p.right), `match:${label}:${q.id}`);
}

/** The answer as a teacher reads it in the key. */
export function keyText(q: ExamQuestion, label: string): string {
  switch (q.type) {
    case "multiple_choice":
    case "multiple_answers":
    case "true_false":
      return (q.choices ?? []).map((c, i) => (c.correct ? `${LETTERS[i]}. ${c.text}` : "")).filter(Boolean).join("; ");
    case "numeric":
      return `${q.numeric?.answer ?? ""}${q.numeric?.tolerance ? ` (± ${q.numeric.tolerance})` : ""}`;
    case "fill_blank":
      return (q.answers ?? []).join(" or ");
    case "matching": {
      const col = matchingColumn(q, label);
      return (q.pairs ?? []).map((p, i) => `${i + 1}→${LETTERS[col.indexOf(p.right)]}`).join(", ");
    }
    default:
      return q.modelAnswer ?? "(graded by hand)";
  }
}

const P = (text: string, o: { bold?: boolean; size?: number; muted?: boolean; after?: number; italics?: boolean } = {}) =>
  new Paragraph({ spacing: { after: o.after ?? 120 }, children: [new TextRun({ text, bold: o.bold, italics: o.italics, size: o.size ?? 22, color: o.muted ? "5D5D60" : undefined })] });

function lines(text: string): Paragraph[] {
  return text.split(/\n+/).map((t) => P(t.trim()));
}

function questionBlock(q: ExamQuestion, n: number, label: string): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  const first = q.stem.split(/\n+/);
  out.push(new Paragraph({ spacing: { before: 240, after: 100 }, children: [new TextRun({ text: `${n}. `, bold: true, size: 22 }), new TextRun({ text: first[0], size: 22 }), new TextRun({ text: `  (${q.points} pt${q.points === 1 ? "" : "s"})`, size: 18, color: "5D5D60" })] }));
  for (const t of first.slice(1)) out.push(P(t));
  if (q.type === "multiple_answers") out.push(P("Select all that apply.", { italics: true, muted: true }));
  if (q.choices && (q.type === "multiple_choice" || q.type === "multiple_answers" || q.type === "true_false")) {
    q.choices.forEach((c, i) => out.push(new Paragraph({ indent: { left: 480 }, spacing: { after: 60 }, children: [new TextRun({ text: `${q.type === "multiple_answers" ? "☐" : "○"} ${LETTERS[i]}. ${c.text}`, size: 22 })] })));
  }
  if (q.type === "matching") {
    const col = matchingColumn(q, label);
    const rows = Math.max(col.length, q.pairs?.length ?? 0);
    out.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: Array.from({ length: rows }, (_, i) =>
          new TableRow({
            children: [
              new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, children: [P(q.pairs?.[i] ? `____ ${i + 1}. ${q.pairs[i].left}` : "")] }),
              new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, children: [P(col[i] ? `${LETTERS[i]}. ${col[i]}` : "")] }),
            ],
          }),
        ),
      }),
    );
  }
  if (q.type === "fill_blank" || q.type === "numeric") out.push(P("Answer: ______________________", { after: 200 }));
  if (!isAutoGraded(q.type)) {
    const space = q.type === "essay" || q.type === "case" ? 10 : q.type === "problem" ? 8 : 5;
    for (let i = 0; i < space; i++) out.push(P(" ", { after: 200 }));
  }
  return out;
}

export async function versionDocx(exam: Exam, v: ExamVersion): Promise<Uint8Array> {
  const total = v.questions.reduce((a, q) => a + q.points, 0);
  const doc = new Document({
    title: `${exam.title} — Version ${v.label}`,
    sections: [
      {
        children: [
          new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(exam.title)] }),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 160 }, children: [new TextRun({ text: `${exam.course ? exam.course + " · " : ""}Version ${v.label} · ${total} points`, bold: true, size: 24 })] }),
          P("Name: ________________________________     Date: ______________", { after: 240 }),
          ...(exam.instructions ? lines(exam.instructions) : []),
          ...v.questions.flatMap((q, i) => questionBlock(q, i + 1, v.label)),
        ],
      },
    ],
  });
  return new Uint8Array(await (await Packer.toBlob(doc)).arrayBuffer());
}

export async function keysDocx(exam: Exam, versions: ExamVersion[]): Promise<Uint8Array> {
  const children: (Paragraph | Table)[] = [new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(`${exam.title} — answer keys`)] }), P("For the instructor only.", { muted: true })];
  versions.forEach((v, k) => {
    if (k) children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(`Version ${v.label}`)] }));
    v.questions.forEach((q, i) => {
      children.push(new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: `${i + 1}. `, bold: true }), new TextRun({ text: keyText(q, v.label) }), new TextRun({ text: `  · ${q.points} pt · ${q.skill}`, color: "5D5D60", size: 18 })] }));
    });
  });
  const doc = new Document({ title: `${exam.title} — answer keys`, sections: [{ children }] });
  return new Uint8Array(await (await Packer.toBlob(doc)).arrayBuffer());
}

export function assignmentCsv(plan: VersionPlan, versions: ExamVersion[]): string {
  return ["student,version", ...assignmentSheet(plan, versions).map((r) => `${csvCell(r.student)},${r.version}`)].join("\n");
}

/** Also a blank scores sheet for after the exam (feeds the fairness check). */
export function scoresTemplateCsv(plan: VersionPlan, versions: ExamVersion[]): string {
  return ["student,version,score", ...assignmentSheet(plan, versions).map((r) => `${csvCell(r.student)},${r.version},`)].join("\n");
}

export async function buildWordZip(exam: Exam, versions: ExamVersion[], plan: VersionPlan): Promise<{ blob: Blob; filename: string }> {
  const files: Record<string, Uint8Array> = {};
  for (const v of versions) files[`${safe(exam.title)} - Version ${v.label}.docx`] = await versionDocx(exam, v);
  files[`${safe(exam.title)} - Answer keys.docx`] = await keysDocx(exam, versions);
  files["Who gets which version.csv"] = strToU8(assignmentCsv(plan, versions));
  files["Scores sheet (fill in after the exam).csv"] = strToU8(scoresTemplateCsv(plan, versions));
  const zip = zipSync(files, { level: 6 });
  return { blob: new Blob([zip.slice().buffer as ArrayBuffer], { type: "application/zip" }), filename: `${safe(exam.title)} - ${versions.length} versions (Word).zip` };
}
