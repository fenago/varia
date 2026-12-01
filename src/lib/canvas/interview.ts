/**
 * "Build a Canvas assignment": one interview turn. Claude (the model picked in the header) reads
 * the conversation and the assignment so far, updates the assignment, and asks the next question.
 * Structured output, streamed (the site's proxy must start its response within 40 s).
 */
import type Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import { makeClient } from "@lib/llm/client";
import { shapeRequest } from "@lib/llm/shape";
import { modelSpec, DEFAULT_GENERATOR } from "@shared/models";
import { useSettings } from "@lib/store/settings";
import type { CanvasAssignmentSpec } from "./spec";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface InterviewResult {
  reply: string;
  spec: CanvasAssignmentSpec;
  ready: boolean;
  missing: string[];
}

const Rating = z.object({ description: z.string(), longDescription: z.string(), points: z.number() });
const Criterion = z.object({ description: z.string(), longDescription: z.string(), ratings: z.array(Rating) });
const Spec = z.object({
  title: z.string(),
  instructionsMarkdown: z.string().describe("Student-facing instructions in Markdown: purpose, task, deliverables, length/format, how it is graded"),
  pointsPossible: z.number(),
  gradingType: z.enum(["points", "percent", "letter_grade", "pass_fail", "not_graded"]),
  submissionTypes: z.array(z.enum(["online_text_entry", "online_upload", "online_url", "media_recording", "on_paper", "none"])),
  allowedExtensions: z.array(z.string()).describe("Lower-case file extensions without dots; empty = any"),
  dueAt: z.string().nullable().describe("Local date-time YYYY-MM-DDTHH:MM:SS (America/New_York), or null"),
  unlockAt: z.string().nullable(),
  lockAt: z.string().nullable(),
  assignmentGroup: z.string(),
  allowedAttempts: z.number().describe("-1 for unlimited"),
  peerReviews: z.boolean(),
  rubric: z.object({ title: z.string(), criteria: z.array(Criterion), useForGrading: z.boolean() }).nullable(),
  notes: z.string(),
});
const Turn = z.object({
  reply: z.string().describe("What you say to the instructor next: short, friendly, plain language; one or two questions at most"),
  spec: Spec,
  ready: z.boolean().describe("True only when the essentials are settled and the instructor confirmed the summary"),
  missing: z.array(z.string()).describe("Short names of what is still needed, e.g. 'due date'"),
});

function system(): string {
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  return `You are VARIA's Canvas assignment builder at Miami Dade College. Through a short, friendly conversation you help an instructor create one Canvas assignment, which they will download as a file and import into their Canvas course. Today is ${today}.

Gather, a little at a time:
1. What students will do and why (you write the student-facing instructions from what the instructor says: purpose, the task, deliverables, length and format, how it's graded).
2. Title.
3. How much it's worth (points) and grading type (points by default).
4. How students submit: text entry, file upload (and which file types), website URL, media recording, on paper, or no submission.
5. Due date and time (default 11:59 PM), and optionally when it opens and closes.
6. Assignment group (e.g. Assignments, Projects, Quizzes, Discussions), attempts (unlimited by default), peer review (off by default).
7. A rubric: offer to draft one. Use 3–5 criteria; each criterion's ratings go from highest to lowest; the top ratings must add up exactly to the points. Ask whether to use it for grading.

Rules:
- Ask one or two questions per turn. Suggest sensible defaults so the instructor can just say "yes" ("Most instructors make this 100 points with file upload. Good?").
- Never ask for HTML, XML or technical settings. You draft everything; they approve.
- Always return the COMPLETE updated assignment in "spec", keeping everything already agreed. Use "" for unknown text, the defaults for unknown settings (points 100, file upload, unlimited attempts, group "Assignments"), and null for an unknown date or rubric.
- Dates: write local date-times as YYYY-MM-DDTHH:MM:SS; interpret "next Friday", "end of week 6" etc. from today's date, and say the exact date back in your reply.
- When title, instructions, points, submission type and due date (or an explicit "no due date") are settled, show a compact summary (bullets) and ask them to confirm. After they confirm, set ready=true and tell them to press "Download for Canvas" (and that the steps to import it are shown under the button).
- If they paste an existing assignment, use it: extract everything you can and only ask about what's missing.
- Keep replies short (under about 120 words, plus the summary when you give one). Markdown is fine.`;
}

export async function interviewTurn(history: ChatTurn[], spec: CanvasAssignmentSpec, signal?: AbortSignal): Promise<InterviewResult> {
  const s = useSettings.getState();
  const key = s.apiKey?.trim() || null;
  if (!key && !s.serverKey) throw new Error("Claude isn't connected on this site yet, so the builder can't run. Ask the site owner, or paste your own key in Setup.");
  const client = makeClient(key, key ? s.workspaceId ?? null : null, { maxRetries: 2 });
  const model = modelSpec(s.generatorModel) ? s.generatorModel : DEFAULT_GENERATOR;
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
    ...history.map((t) => ({ role: t.role, content: t.content })),
  ];
  // The current assignment rides along with the latest user message.
  const last = messages[messages.length - 1];
  if (last && last.role === "user") last.content = `${String(last.content)}\n\n<current_assignment>\n${JSON.stringify(spec)}\n</current_assignment>`;
  const shaped = shapeRequest(modelSpec(model)!, "extract", { model, max_tokens: 8000, system: system(), messages } as never);
  const params = { ...shaped, messages, output_config: { ...((shaped as { output_config?: object }).output_config ?? {}), format: betaZodOutputFormat(Turn) } };
  const msg = await client.beta.messages.stream(params as never, signal ? { signal } : undefined).finalMessage();
  if (msg.stop_reason === "refusal") throw new Error("Claude declined this request. Try rephrasing.");
  if (msg.stop_reason === "max_tokens") throw new Error("The answer was cut off. Try a shorter message.");
  const out = (msg as unknown as { parsed_output: z.infer<typeof Turn> | null }).parsed_output;
  if (!out) throw new Error("Couldn't read the builder's answer. Try again.");
  const next = out.spec;
  return {
    reply: out.reply,
    ready: out.ready,
    missing: out.missing,
    spec: {
      ...next,
      notes: next.notes || undefined,
      rubric: next.rubric && next.rubric.criteria.length ? next.rubric : null,
    },
  };
}
