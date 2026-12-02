/**
 * The three Claude calls behind exam versions:
 *   readExam      — turn an uploaded exam into questions (type, skill, answer key)
 *   writeVersions — write new versions of ONE question under the instructor's rules
 *   checkVersions — an independent check of each version: same skill? same difficulty? key right?
 * All structured output, streamed (the site proxy must start its response within 40 s).
 */
import type Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import { makeClient } from "@lib/llm/client";
import { shapeRequest, type RequestKind } from "@lib/llm/shape";
import { modelSpec, DEFAULT_GENERATOR, DEFAULT_JUDGE } from "@shared/models";
import { useSettings } from "@lib/store/settings";
import type { ChangeOptions, Exam, ExamQuestion, QuestionCheck } from "./types";
import { fromWire, toWire, WireQuestion, type WireQ } from "./wire";

type Block = Anthropic.Beta.Messages.BetaContentBlockParam;

function client() {
  const s = useSettings.getState();
  const key = s.apiKey?.trim() || null;
  if (!key && !s.serverKey) throw new Error("Claude isn't connected on this site yet, so VARIA can't read or write exams. Ask the site owner, or paste your own key in Setup.");
  return makeClient(key, key ? s.workspaceId ?? null : null, { maxRetries: 2 });
}

function pick(role: "generator" | "judge") {
  const s = useSettings.getState();
  const id = role === "generator" ? s.generatorModel : s.judgeModel;
  return modelSpec(id) ? id : role === "generator" ? DEFAULT_GENERATOR : DEFAULT_JUDGE;
}

async function call<T extends z.ZodType>(opts: {
  role: "generator" | "judge";
  kind: RequestKind;
  schema: T;
  system: string;
  content: Block[] | string;
  maxTokens: number;
  signal?: AbortSignal;
}): Promise<z.infer<T>> {
  const model = pick(opts.role);
  const messages = [{ role: "user" as const, content: opts.content }];
  const shaped = shapeRequest(modelSpec(model)!, opts.kind, { model, max_tokens: opts.maxTokens, system: opts.system, messages } as never);
  const params = { ...shaped, messages, output_config: { ...((shaped as { output_config?: object }).output_config ?? {}), format: betaZodOutputFormat(opts.schema) } };
  const msg = await client().beta.messages.stream(params as never, opts.signal ? { signal: opts.signal } : undefined).finalMessage();
  if (msg.stop_reason === "refusal") throw new Error("Claude declined this request. If the exam is very long, try it in parts.");
  if (msg.stop_reason === "max_tokens") throw new Error("The answer was cut off because the exam is long. Try uploading it in two parts.");
  const out = (msg as unknown as { parsed_output: z.infer<T> | null }).parsed_output;
  if (!out) throw new Error("Couldn't read Claude's answer. Please try again.");
  return out;
}

// ---------------------------------------------------------------- read the exam
const ReadOut = z.object({
  title: z.string().describe("The exam's title, or a short sensible one"),
  course: z.string().describe("Course code and/or name if shown, else \"\""),
  instructions: z.string().describe("Instructions to students printed at the top, else \"\""),
  questions: z.array(WireQuestion),
  notes: z.string().describe("Anything you were unsure about (missing answer key, unreadable parts), in one or two plain sentences; \"\" if none"),
});

const READ_SYSTEM = `You read an instructor's exam and turn it into structured questions for VARIA, which will later make fair versions of it.

For every question, in order:
- type: pick the closest of multiple_choice (one correct), multiple_answers (select all that apply), true_false, matching, fill_blank (short exact answer), numeric (a number), short_answer (a few sentences), essay, problem (worked problem, show work), case (a clinical, business or workplace scenario followed by a question). If a scenario is followed by several questions, repeat the scenario at the start of each question's stem.
- stem: the full question text, keep the instructor's wording, keep math readable (plain text or simple notation).
- choices (with which are correct), pairs (matching: left item and its correct right match), answers (fill_blank accepted answers), numericAnswer + tolerance (numeric; tolerance 0 if exact), modelAnswer (hand-graded types: what a full-credit answer contains; for numeric/problem a brief worked solution).
- points: as printed; if not shown, 1 for auto-graded types and a sensible value for hand-graded ones.
- skill: what the question tests, in plain words, 4–12 words, starting with a verb ("Solve a linear equation in one variable").
- difficulty: easy, medium or hard for this course level.
- If the answer key isn't given, work it out carefully and say so in notes.
Use empty arrays / null / "" for fields that don't apply. Never skip a question.`;

export interface ReadExamInput {
  text: string;
  documents?: { base64: string; mediaType: "application/pdf"; name: string }[];
  signal?: AbortSignal;
}

export async function readExam(input: ReadExamInput): Promise<{ exam: Exam; notes: string }> {
  const content: Block[] = [];
  for (const d of input.documents ?? []) content.push({ type: "document", source: { type: "base64", media_type: d.mediaType, data: d.base64 }, title: d.name } as Block);
  content.push({ type: "text", text: `Here is the exam${input.documents?.length ? " (attached, and its text below)" : ""}.\n\n<exam>\n${input.text.slice(0, 120_000)}\n</exam>` });
  const out = await call({ role: "generator", kind: "extract", schema: ReadOut, system: READ_SYSTEM, content, maxTokens: 32000, signal: input.signal });
  const questions = out.questions.map((w, i) => fromWire(w, `q${i + 1}`));
  if (!questions.length) throw new Error("No questions were found in that file. Is it the exam itself (not a cover page)?");
  return { exam: { title: out.title || "My exam", course: out.course, instructions: out.instructions, questions }, notes: out.notes };
}

// ---------------------------------------------------------------- write versions of one question
const WriteOut = z.object({ versions: z.array(WireQuestion) });

function rules(change: ChangeOptions): string {
  const may: string[] = [];
  const keep: string[] = [];
  (change.numbers ? may : keep).push("the numbers and values (recompute every answer)");
  (change.context ? may : keep).push("names, places, settings and the scenario's surface details");
  (change.wording ? may : keep).push("the wording of the question");
  return `You MAY change: ${may.length ? may.join("; ") : "nothing in the content"}.\nKeep EXACTLY as in the original: ${keep.length ? keep.join("; ") : "(nothing else)"}.`;
}

const WRITE_SYSTEM = `You write fair alternate versions of one exam question for VARIA, so each student (or each row of the room) gets a different question that tests exactly the same thing.

Every version must:
- test the same skill at the same difficulty, with the same number of steps and the same kind of reasoning; no extra or missing concepts;
- keep the same question type, points, and structure: same number of choices (and of correct choices), same number of matching pairs, same answer format and units;
- have a correct, fully updated answer key; for numeric and worked problems put a brief worked solution in modelAnswer and make sure the numbers work out cleanly (no unintended messy decimals unless the original had them);
- for multiple choice, make the wrong choices plausible for the same common mistakes as the original's;
- be clearly different from the original and from every other version, so a student can't copy a neighbour's answer: prefer a different correct answer value;
- read at the same reading level and length;
- keep the content accurate for the discipline (clinically safe for nursing, correct for law, finance, science…).
If the rules leave nothing that can change, return copies of the original.`;

export async function writeVersions(opts: {
  exam: Pick<Exam, "title" | "course">;
  question: ExamQuestion;
  count: number;
  change: ChangeOptions;
  avoid: string[];
  fixNotes?: string[];
  signal?: AbortSignal;
}): Promise<ExamQuestion[]> {
  const text = [
    `Exam: ${opts.exam.title}${opts.exam.course ? ` (${opts.exam.course})` : ""}`,
    `Original question:\n${JSON.stringify(toWire(opts.question))}`,
    rules(opts.change),
    opts.avoid.length ? `Already used in other versions (don't repeat these):\n${opts.avoid.map((s) => `- ${s.slice(0, 300)}`).join("\n")}` : "",
    opts.fixNotes?.length ? `A reviewer found these problems in earlier attempts; avoid them:\n${opts.fixNotes.map((s) => `- ${s}`).join("\n")}` : "",
    `Write ${opts.count} new version${opts.count === 1 ? "" : "s"}.`,
  ]
    .filter(Boolean)
    .join("\n\n");
  const out = await call({ role: "generator", kind: "generate", schema: WriteOut, system: WRITE_SYSTEM, content: text, maxTokens: Math.min(32000, 2500 + opts.count * 1800), signal: opts.signal });
  return out.versions.slice(0, opts.count).map((w) => ({ ...fromWire(w, opts.question.id), points: opts.question.points, type: opts.question.type, skill: opts.question.skill, difficulty: opts.question.difficulty }));
}

// ---------------------------------------------------------------- check versions of one question
const CheckOut = z.object({
  checks: z.array(
    z.object({
      version: z.number().describe("The version's number as given"),
      sameSkill: z.number().describe("0–1: how fully this version tests the same skill as the original (1 = exactly)"),
      difficulty: z.enum(["easier", "same", "harder"]),
      answerCorrect: z.boolean().describe("Is the answer key correct? Solve it yourself first."),
      issue: z.string().describe("If anything is wrong, one short plain sentence a teacher would understand; else \"\""),
    }),
  ),
});

const CHECK_SYSTEM = `You independently review alternate versions of an exam question for fairness. You did not write them.
For each version: solve it yourself and decide whether its answer key is correct; judge whether it tests the same skill as the original (score 0–1, where 0.9+ means a teacher would accept it as the same skill) and whether it is easier, the same, or harder. Be strict about answer keys and about extra or missing steps; ignore harmless changes of names, numbers or settings.`;

export async function checkVersions(opts: { original: ExamQuestion; versions: ExamQuestion[]; signal?: AbortSignal }): Promise<QuestionCheck[]> {
  const text = [
    `Original:\n${JSON.stringify(toWire(opts.original))}`,
    ...opts.versions.map((v, i) => `Version ${i + 1}:\n${JSON.stringify(toWire(v))}`),
    `Review all ${opts.versions.length} versions.`,
  ].join("\n\n");
  const out = await call({ role: "judge", kind: "generate", schema: CheckOut, system: CHECK_SYSTEM, content: text, maxTokens: Math.min(32000, 3000 + opts.versions.length * 700), signal: opts.signal });
  return opts.versions.map((_, i) => {
    const c = out.checks.find((x) => x.version === i + 1) ?? out.checks[i];
    if (!c) return { sameSkill: 0, difficulty: "same", answerCorrect: false, issue: "The reviewer didn't return a verdict for this version." };
    return { sameSkill: Math.max(0, Math.min(1, c.sameSkill)), difficulty: c.difficulty, answerCorrect: c.answerCorrect, issue: c.issue };
  });
}

export type { WireQ };
