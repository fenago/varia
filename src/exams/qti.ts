/**
 * Canvas quiz exporter: Exam + ExamVersion[] -> a QTI 1.2 .zip that Canvas imports with
 * Settings > Import Course Content > "QTI .zip file" (Classic Quizzes, or New Quizzes when the
 * "Convert content to New Quizzes" box is ticked). Built entirely in the browser with fflate.
 *
 * FORMAT: exactly what Canvas itself writes for a "QTI export" of a course's quizzes
 * (CC::Qti::QtiGenerator#generate_qti_only, i.e. generate_quiz(quiz, for_cc: false)):
 *
 *   imsmanifest.xml              imscp_v1p1 manifest, metadata schema "IMS Content" 1.1.3; per quiz:
 *                                  <resource identifier=Q type="imsqti_xmlv1p2"> file Q/Q.xml,
 *                                    <dependency identifierref=M/>
 *                                  <resource identifier=M type="associatedcontent/imscc_xmlv1p1/
 *                                    learning-application-resource" href="Q/assessment_meta.xml">
 *   Q/Q.xml                      <questestinterop xmlns="http://www.imsglobal.org/xsd/ims_qtiasiv1p2">
 *                                  <assessment ident=Q title=…> <section ident="root_section"> items
 *   Q/assessment_meta.xml        Canvas quiz settings (<quiz xmlns="…/cccv1p0">). The importer finds
 *                                  it by the path "<assessment ident>/assessment_meta.xml", so the
 *                                  folder name MUST equal the assessment ident.
 *
 * Items follow CC::Qti::QtiItems#add_question (non-CC branch): itemmetadata/qtimetadata with
 * question_type, points_possible, original_answer_ids, assessment_question_identifierref;
 * presentation/material/mattext texttype="text/html" holding "<div>stem html</div>"; per type:
 *   multiple_choice / true_false  response_lid ident=response1 rcardinality=Single; respcondition
 *                                  continue=No: varequal correct id -> setvar SCORE Set 100
 *   multiple_answers              rcardinality=Multiple; <and> of varequal (correct) and
 *                                  <not><varequal/></not> (incorrect)
 *   matching                      one response_lid ident="response_<answer id>" per left item, its
 *                                  render_choice listing every right-hand match (ident=match_id);
 *                                  per left: varequal match_id -> setvar SCORE Add (100/n, "%.2f")
 *   short_answer_question         response_str/render_fib; one conditionvar with a varequal per
 *                                  accepted answer (any one scores 100)
 *   numerical_question            response_str/render_fib fibtype=Decimal; <or> varequal exact,
 *                                  <and> vargte exact-margin, varlte exact+margin </and></or>
 *   essay_question                response_str/render_fib; respcondition <other/> (graded by hand)
 * The model answer goes in itemfeedback ident="general_fb" ("General answer comments" /
 * neutral_comments), triggered by an <other/> respcondition with continue=Yes, as the exporter does.
 * "Mixed" mode puts each original question in a <section> with selection_ordering/selection/
 * selection_number=1 and selection_extension/points_per_item: Canvas's own export of a quiz
 * "question group" (QtiGenerator#add_group), which the importer turns back into a group
 * (Qti::AssessmentTestConverter: pick_count + question_points).
 *
 * SOURCES (instructure/canvas-lms on GitHub, master as of 2026-12-01):
 *   - lib/cc/qti/qti_generator.rb, lib/cc/qti/qti_items.rb, lib/cc/qti/qti_manifest.rb (exporter),
 *     lib/cc/cc_helper.rb (QTI_ASSESSMENT_TYPE "imsqti_xmlv1p2", ASSESSMENT_META, LOR).
 *   - gems/plugins/qti_exporter/lib/qti/{converter,assessment_item_converter,
 *     assessment_test_converter,numeric_interaction,associate_interaction}.rb (importer; QTI 1.2 is
 *     first converted to 2.1 by Instructure's QTIMigrationTool, which keeps the qtimetadata fields as
 *     instructureMetadata; general_* feedback ids become neutral_comments).
 *   - lib/cc/importer/canvas/quiz_metadata_converter.rb (reads assessment_meta.xml) and
 *     app/models/importers/quiz_importer.rb (available=false -> unpublished; a graded quiz with no
 *     <assignment> gets one built).
 *   - Fixtures: gems/plugins/qti_exporter/spec_canvas/fixtures/qti/canvas_qti.zip (a real Canvas
 *     QTI export: manifest + assessment_meta layout mirrored here) and fixtures/canvas/*.xml.
 *   - Instructure guides: "How do I import quizzes from QTI packages?" (KB 660996, updated
 *     Aug 20 2026) and "How do I import a quiz from a QTI package in New Quizzes?" (KB 661050,
 *     updated Sep 2 2026). See canvasQuizGuide.ts.
 */
import { strToU8, zipSync } from "fflate";
import { canvasIdentifier, markdownToHtml, slugify, xmlEscape } from "../lib/canvas/cartridge";
import type { Exam, ExamQuestion, ExamVersion, QuestionType } from "./types";

export type CanvasQuizMode = "per-version" | "mixed";

export interface CanvasQuizPackage {
  bytes: Uint8Array;
  blob: Blob;
  filename: string;
}

export const QTI_NS = "http://www.imsglobal.org/xsd/ims_qtiasiv1p2";
const QTI_XSD = "http://www.imsglobal.org/xsd/ims_qtiasiv1p2p1.xsd";
const CANVAS_NS = "http://canvas.instructure.com/xsd/cccv1p0";
const CANVAS_XSD = "http://canvas.instructure.com/xsd/cccv1p0.xsd";
export const QTI_ASSESSMENT_TYPE = "imsqti_xmlv1p2";
const LOR_TYPE = "associatedcontent/imscc_xmlv1p1/learning-application-resource";
export const ASSESSMENT_META = "assessment_meta.xml";

/** Our question types -> Canvas Classic Quizzes question_type. */
export const CANVAS_QUESTION_TYPE: Record<QuestionType, string> = {
  multiple_choice: "multiple_choice_question",
  multiple_answers: "multiple_answers_question",
  true_false: "true_false_question",
  matching: "matching_question",
  fill_blank: "short_answer_question",
  numeric: "numerical_question",
  short_answer: "essay_question",
  essay: "essay_question",
  problem: "essay_question",
  case: "essay_question",
};

const XML_DECL = '<?xml version="1.0" encoding="UTF-8"?>';
const esc = xmlEscape;

/** Plain decimal string, without binary-float noise (0.1+0.2 -> "0.3"). */
export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return String(Number(n.toPrecision(12)));
}

function metaField(label: string, entry: string | number): string {
  return `<qtimetadatafield><fieldlabel>${esc(label)}</fieldlabel><fieldentry>${esc(entry)}</fieldentry></qtimetadatafield>`;
}

function htmlMat(html: string): string {
  return `<material><mattext texttype="text/html">${esc(html)}</mattext></material>`;
}

function textMat(text: string): string {
  return `<material><mattext texttype="text/plain">${esc(text)}</mattext></material>`;
}

/** Fallback when a true/false question carries no choices. */
const DEFAULT_TF = [
  { text: "True", correct: true },
  { text: "False", correct: false },
];

/** One <item>. `seed` makes its ident unique and stable across exports. */
export function itemXml(q: ExamQuestion, title: string, seed: string): string {
  const ident = canvasIdentifier(`item:${seed}`);
  const aqRef = canvasIdentifier(`aq:${seed}`);
  const type = CANVAS_QUESTION_TYPE[q.type];
  const stem = `<div>${markdownToHtml(q.stem ?? "")}</div>`;
  const model = q.modelAnswer?.trim() ? markdownToHtml(q.modelAnswer) : "";

  // Canvas answer / match ids are numbers (the 2.1 importer pulls the digits out of match ids).
  let presentation = "";
  const conds: string[] = [];
  let answerIds: number[] = [];

  if (model) {
    conds.push('<respcondition continue="Yes"><conditionvar><other/></conditionvar><displayfeedback feedbacktype="Response" linkrefid="general_fb"/></respcondition>');
  }

  switch (q.type) {
    case "multiple_choice":
    case "true_false":
    case "multiple_answers": {
      const choices = q.choices?.length ? q.choices : q.type === "true_false" ? DEFAULT_TF : [];
      answerIds = choices.map((_, i) => 1000 + i);
      const card = q.type === "multiple_answers" ? "Multiple" : "Single";
      presentation =
        `<response_lid ident="response1" rcardinality="${card}"><render_choice>` +
        choices.map((c, i) => `<response_label ident="${answerIds[i]}">${textMat(c.text)}</response_label>`).join("") +
        `</render_choice></response_lid>`;
      if (q.type === "multiple_answers") {
        const parts = choices.map((c, i) =>
          c.correct
            ? `<varequal respident="response1">${answerIds[i]}</varequal>`
            : `<not><varequal respident="response1">${answerIds[i]}</varequal></not>`,
        );
        conds.push(`<respcondition continue="No"><conditionvar><and>${parts.join("")}</and></conditionvar><setvar action="Set" varname="SCORE">100</setvar></respcondition>`);
      } else {
        const idx = choices.findIndex((c) => c.correct);
        if (idx >= 0) {
          conds.push(`<respcondition continue="No"><conditionvar><varequal respident="response1">${answerIds[idx]}</varequal></conditionvar><setvar action="Set" varname="SCORE">100</setvar></respcondition>`);
        }
      }
      break;
    }
    case "matching": {
      const pairs = q.pairs ?? [];
      answerIds = pairs.map((_, i) => 1000 + i);
      // distinct right-hand options, in a stable order
      const rights: string[] = [];
      for (const p of pairs) if (!rights.includes(p.right)) rights.push(p.right);
      const matchId = (right: string) => 2000 + rights.indexOf(right);
      const options = rights.map((r) => `<response_label ident="${matchId(r)}"><material><mattext>${esc(r)}</mattext></material></response_label>`).join("");
      presentation = pairs
        .map((p, i) => `<response_lid ident="response_${answerIds[i]}">${textMat(p.left)}<render_choice>${options}</render_choice></response_lid>`)
        .join("");
      const share = pairs.length ? (100 / pairs.length).toFixed(2) : "0";
      pairs.forEach((p, i) => {
        conds.push(`<respcondition><conditionvar><varequal respident="response_${answerIds[i]}">${matchId(p.right)}</varequal></conditionvar><setvar varname="SCORE" action="Add">${share}</setvar></respcondition>`);
      });
      break;
    }
    case "fill_blank": {
      const answers = (q.answers ?? []).map((a) => a.trim()).filter(Boolean);
      answerIds = answers.map((_, i) => 1000 + i);
      presentation = '<response_str ident="response1" rcardinality="Single"><render_fib><response_label ident="answer1" rshuffle="No"/></render_fib></response_str>';
      if (answers.length) {
        conds.push(`<respcondition continue="No"><conditionvar>${answers.map((a) => `<varequal respident="response1">${esc(a)}</varequal>`).join("")}</conditionvar><setvar action="Set" varname="SCORE">100</setvar></respcondition>`);
      }
      break;
    }
    case "numeric": {
      presentation = '<response_str ident="response1" rcardinality="Single"><render_fib fibtype="Decimal"><response_label ident="answer1"/></render_fib></response_str>';
      if (q.numeric && Number.isFinite(q.numeric.answer)) {
        answerIds = [1000];
        const exact = q.numeric.answer;
        const tol = Math.abs(q.numeric.tolerance || 0);
        const range = tol > 0
          ? `<and><vargte respident="response1">${fmtNum(exact - tol)}</vargte><varlte respident="response1">${fmtNum(exact + tol)}</varlte></and>`
          : "";
        conds.push(`<respcondition continue="No"><conditionvar><or><varequal respident="response1">${fmtNum(exact)}</varequal>${range}</or></conditionvar><setvar action="Set" varname="SCORE">100</setvar></respcondition>`);
      }
      break;
    }
    default: {
      // short_answer, essay, problem, case: graded by hand
      presentation = '<response_str ident="response1" rcardinality="Single"><render_fib><response_label ident="answer1" rshuffle="No"/></render_fib></response_str>';
      conds.push('<respcondition continue="No"><conditionvar><other/></conditionvar></respcondition>');
    }
  }

  const feedback = model
    ? `<itemfeedback ident="general_fb"><flow_mat><material><mattext texttype="text/html">${esc(model)}</mattext></material></flow_mat></itemfeedback>`
    : "";

  return (
    `<item ident="${ident}" title="${esc(title)}">` +
    `<itemmetadata><qtimetadata>` +
    metaField("question_type", type) +
    metaField("points_possible", fmtNum(q.points)) +
    metaField("original_answer_ids", answerIds.join(",")) +
    metaField("assessment_question_identifierref", aqRef) +
    `</qtimetadata></itemmetadata>` +
    `<presentation>${htmlMat(stem)}${presentation}</presentation>` +
    `<resprocessing><outcomes><decvar maxvalue="100" minvalue="0" varname="SCORE" vartype="Decimal"/></outcomes>${conds.join("")}</resprocessing>` +
    feedback +
    `</item>`
  );
}

interface QuizSpec {
  ident: string;
  title: string;
  points: number;
  /** <item>s and group <section>s for the root section */
  body: string;
}

function assessmentXml(quiz: QuizSpec): string {
  return (
    `${XML_DECL}\n<questestinterop xmlns="${QTI_NS}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="${QTI_NS} ${QTI_XSD}">` +
    `<assessment ident="${quiz.ident}" title="${esc(quiz.title)}">` +
    `<qtimetadata>${metaField("cc_maxattempts", 1)}</qtimetadata>` +
    `<section ident="root_section">${quiz.body}</section>` +
    `</assessment></questestinterop>\n`
  );
}

/**
 * Canvas quiz settings. Chosen for an exam: graded quiz, 1 attempt, unpublished (the instructor
 * assigns versions first), correct answers and responses hidden from students after submitting
 * (other students may sit another version later). All of these can be changed in Canvas.
 */
function assessmentMetaXml(quiz: QuizSpec, instructions: string): string {
  const desc = instructions.trim() ? markdownToHtml(instructions) : "";
  return (
    `${XML_DECL}\n<quiz identifier="${quiz.ident}" xmlns="${CANVAS_NS}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="${CANVAS_NS} ${CANVAS_XSD}">` +
    `<title>${esc(quiz.title)}</title>` +
    `<description>${esc(desc)}</description>` +
    `<shuffle_answers>false</shuffle_answers>` +
    `<scoring_policy>keep_highest</scoring_policy>` +
    `<hide_results>always</hide_results>` +
    `<quiz_type>assignment</quiz_type>` +
    `<points_possible>${fmtNum(quiz.points)}</points_possible>` +
    `<show_correct_answers>false</show_correct_answers>` +
    `<anonymous_submissions>false</anonymous_submissions>` +
    `<allowed_attempts>1</allowed_attempts>` +
    `<one_question_at_a_time>false</one_question_at_a_time>` +
    `<cant_go_back>false</cant_go_back>` +
    `<available>false</available>` +
    `</quiz>\n`
  );
}

function manifestXml(exam: Exam, quizzes: QuizSpec[], seed: string, today: Date): string {
  const resources = quizzes
    .map((q) => {
      const metaId = canvasIdentifier(`meta:${q.ident}`);
      return (
        `<resource identifier="${q.ident}" type="${QTI_ASSESSMENT_TYPE}"><file href="${q.ident}/${q.ident}.xml"/><dependency identifierref="${metaId}"/></resource>` +
        `<resource identifier="${metaId}" type="${LOR_TYPE}" href="${q.ident}/${ASSESSMENT_META}"><file href="${q.ident}/${ASSESSMENT_META}"/></resource>`
      );
    })
    .join("");
  const label = exam.course?.trim() ? `${exam.title} (${exam.course.trim()})` : exam.title;
  return (
    `${XML_DECL}\n<manifest identifier="${canvasIdentifier(`manifest:${seed}`)}" xmlns="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1" xmlns:lom="http://ltsc.ieee.org/xsd/imsccv1p1/LOM/resource" xmlns:imsmd="http://www.imsglobal.org/xsd/imsmd_v1p2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1 http://www.imsglobal.org/xsd/imscp_v1p1.xsd http://ltsc.ieee.org/xsd/imsccv1p1/LOM/resource http://www.imsglobal.org/profile/cc/ccv1p1/LOM/ccv1p1_lomresource_v1p0.xsd http://www.imsglobal.org/xsd/imsmd_v1p2 http://www.imsglobal.org/xsd/imsmd_v1p2p2.xsd">` +
    `<metadata><schema>IMS Content</schema><schemaversion>1.1.3</schemaversion>` +
    `<imsmd:lom><imsmd:general><imsmd:title><imsmd:string>${esc(`QTI Quiz Export: ${label}`)}</imsmd:string></imsmd:title></imsmd:general>` +
    `<imsmd:lifeCycle><imsmd:contribute><imsmd:date><imsmd:dateTime>${today.toISOString().slice(0, 10)}</imsmd:dateTime></imsmd:date></imsmd:contribute></imsmd:lifeCycle></imsmd:lom>` +
    `</metadata><organizations/><resources>${resources}</resources></manifest>\n`
  );
}

const examTitle = (exam: Exam) => exam.title?.trim() || "Exam";
const sumPoints = (qs: ExamQuestion[]) => qs.reduce((s, q) => s + (Number(q.points) || 0), 0);

function perVersionQuizzes(exam: Exam, versions: ExamVersion[]): QuizSpec[] {
  const title = examTitle(exam);
  return versions.map((v) => {
    const seed = `${title}|per-version|${v.label}`;
    const body = v.questions.map((q, i) => itemXml(q, `Question ${i + 1}`, `${seed}|${q.id}|${i}`)).join("");
    return { ident: canvasIdentifier(`quiz:${seed}`), title: `${title} — Version ${v.label}`, points: sumPoints(v.questions), body };
  });
}

function mixedQuiz(exam: Exam, versions: ExamVersion[]): QuizSpec {
  const title = examTitle(exam);
  const seed = `${title}|mixed`;
  // original order; fall back to the first version's order for ids missing from exam.questions
  const order: ExamQuestion[] = [...exam.questions];
  for (const v of versions) for (const q of v.questions) if (!order.some((o) => o.id === q.id)) order.push(q);

  let points = 0;
  const body = order
    .map((orig, n) => {
      const copies = versions
        .map((v) => ({ label: v.label, q: v.questions.find((q) => q.id === orig.id) }))
        .filter((c): c is { label: string; q: ExamQuestion } => !!c.q);
      const pts = Number(orig.points) || copies[0]?.q.points || 0;
      points += pts;
      const name = `Question ${n + 1}`;
      if (copies.length <= 1) {
        const q = copies[0]?.q ?? orig;
        return itemXml({ ...q, points: pts }, name, `${seed}|${orig.id}|${copies[0]?.label ?? "orig"}`);
      }
      const items = copies.map((c) => itemXml({ ...c.q, points: pts }, `${name} — Version ${c.label}`, `${seed}|${orig.id}|${c.label}`)).join("");
      return (
        `<section ident="${canvasIdentifier(`group:${seed}|${orig.id}`)}" title="${esc(`${name} (one of ${copies.length} versions)`)}">` +
        `<selection_ordering><selection><selection_number>1</selection_number><selection_extension><points_per_item>${fmtNum(pts)}</points_per_item></selection_extension></selection></selection_ordering>` +
        items +
        `</section>`
      );
    })
    .join("");
  return { ident: canvasIdentifier(`quiz:${seed}`), title: `${title} — Mixed versions`, points, body };
}

/** Every file in the package, path -> text. Exposed for tests and previews. */
export function buildCanvasQuizFiles(exam: Exam, versions: ExamVersion[], opts: { mode: CanvasQuizMode }, today = new Date()): Record<string, string> {
  if (!versions.length) throw new Error("There are no versions to export yet.");
  const quizzes = opts.mode === "mixed" ? [mixedQuiz(exam, versions)] : perVersionQuizzes(exam, versions);
  const files: Record<string, string> = {
    "imsmanifest.xml": manifestXml(exam, quizzes, `${examTitle(exam)}|${opts.mode}`, today),
  };
  for (const q of quizzes) {
    files[`${q.ident}/${q.ident}.xml`] = assessmentXml(q);
    files[`${q.ident}/${ASSESSMENT_META}`] = assessmentMetaXml(q, exam.instructions ?? "");
  }
  return files;
}

export function canvasQuizFileName(exam: Exam, mode: CanvasQuizMode): string {
  const slug = slugify(examTitle(exam)) || "exam";
  return `${slug}-canvas-quiz-${mode === "mixed" ? "mixed" : "versions"}.zip`;
}

/** The QTI .zip to upload in Canvas (Settings > Import Course Content > QTI .zip file). */
export function buildCanvasQuizPackage(exam: Exam, versions: ExamVersion[], opts: { mode: CanvasQuizMode }, today = new Date()): CanvasQuizPackage {
  const files = buildCanvasQuizFiles(exam, versions, opts, today);
  const entries: Record<string, Uint8Array> = {};
  for (const [path, text] of Object.entries(files)) entries[path] = strToU8(text);
  const bytes = zipSync(entries, { level: 6 });
  const blob = new Blob([bytes.slice().buffer as ArrayBuffer], { type: "application/zip" });
  return { bytes, blob, filename: canvasQuizFileName(exam, opts.mode) };
}

/** Plain-language problems that would import badly (no correct choice, no pairs…). Empty = fine. */
export function canvasQuizWarnings(versions: ExamVersion[]): string[] {
  const out: string[] = [];
  for (const v of versions) {
    v.questions.forEach((q, i) => {
      const where = `Version ${v.label}, question ${i + 1}`;
      const correct = q.choices?.filter((c) => c.correct).length ?? 0;
      if ((q.type === "multiple_choice" || q.type === "true_false") && correct !== 1) out.push(`${where} needs exactly one correct choice.`);
      if (q.type === "multiple_answers" && correct < 1) out.push(`${where} has no correct choice.`);
      if (q.type === "matching" && !q.pairs?.length) out.push(`${where} has no pairs to match.`);
      if (q.type === "fill_blank" && !q.answers?.some((a) => a.trim())) out.push(`${where} has no accepted answer.`);
      if (q.type === "numeric" && !(q.numeric && Number.isFinite(q.numeric.answer))) out.push(`${where} has no numeric answer.`);
    });
  }
  return out;
}
