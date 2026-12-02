/**
 * "Match a job to courses": the Claude calls.
 *
 * 1. extractSkills  — structured output: the skills a job posting asks for.
 * 2. findCourses    — two calls:
 *    a. research: Claude with the web search + web fetch server tools, limited to the college's site
 *       and Florida's statewide course numbering site. Streamed; `pause_turn` is resumed by sending
 *       the paused assistant turn back unchanged. No structured output here: web search answers
 *       always carry citations, and citations can't be combined with `output_config.format`.
 *    b. structure: no tools, structured output, turning the research notes into courses + coverage.
 *    Then sanitizeFindings() drops any course whose URL did not come back from the search results.
 * 3. draftCourse    — structured output: a proposed course/module for the gap skills.
 *
 * All calls are streamed (`.stream(...).finalMessage()`), as the site's proxy must start its
 * response within 40 s, and go through makeClient(null) → /api/anthropic when the site has the key.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import { makeClient } from "@lib/llm/client";
import { shapeRequest, type RequestKind } from "@lib/llm/shape";
import { LlmError, toLlmError } from "@lib/llm/errors";
import { modelSpec, DEFAULT_GENERATOR } from "@shared/models";
import { useSettings } from "@lib/store/settings";
import { isAllowedHost } from "../../../netlify/shared/proxyRules.ts";
import { indexSources, sanitizeFindings, skillCoverage, type RawFindings } from "./coverage";
import { researchTools, STATEWIDE_DOMAIN, SEARCH_USES } from "./tools";
import type { College, DraftCourse, Findings, JobSkill, SkillKind } from "./types";

type Msg = Anthropic.Beta.Messages.BetaMessage;
type MsgParam = Anthropic.Beta.Messages.BetaMessageParam;

export class StoppedError extends Error {
  constructor() {
    super("Stopped.");
    this.name = "AbortError";
  }
}

/** Plain-language message for anything a call can throw. */
export function friendlyError(e: unknown): string {
  if (e instanceof StoppedError || (e as Error)?.name === "AbortError" || e instanceof Anthropic.APIUserAbortError) return "Stopped. Nothing was lost; you can run it again.";
  const err = toLlmError(e);
  const raw = (e as { error?: { error?: { message?: string } } })?.error?.error?.message ?? "";
  if (err.kind === "auth") return "The Claude key was rejected. Check the key under Setup, then try again.";
  if (err.kind === "rate") return "Claude is busy right now. Wait a minute and try again.";
  if (err.kind === "network") return "Couldn't reach Claude. Check your internet connection and try again.";
  if (err.kind === "refusal") return "Claude declined this request. Try a different job description.";
  if (/web search is not enabled|web_search.*not enabled/i.test(raw + err.message)) return "Web search isn't turned on for this site's Claude account, so courses can't be looked up right now.";
  if (/not available on this site|allowed domains|Searching .* is not available/i.test(raw)) return raw;
  if (err.kind === "parse") return "Claude's answer came back incomplete. Try again.";
  return err.message ? `Something went wrong: ${err.message}` : "Something went wrong. Try again.";
}

function setup() {
  const s = useSettings.getState();
  const key = s.apiKey?.trim() || null;
  if (!key && !s.serverKey) throw new Error("Claude isn't connected on this site yet. Ask the site owner, or paste your own key in Setup.");
  const client = makeClient(key, key ? s.workspaceId ?? null : null, { maxRetries: 2 });
  const model = modelSpec(s.generatorModel) ? s.generatorModel : DEFAULT_GENERATOR;
  return { client, model, ownKey: !!key };
}

/** With the site's key, only the sites on the proxy allowlist can be searched. */
export function canSearchDomain(domain: string): boolean {
  const s = useSettings.getState();
  return !!s.apiKey?.trim() || isAllowedHost(domain);
}

function checkStop(msg: Msg) {
  if (msg.stop_reason === "refusal") throw new LlmError("refusal", "Claude declined this request.", { category: msg.stop_details?.category ?? null });
}

async function structured<S extends z.ZodType>(schema: S, system: string, user: string, opts: { maxTokens: number; kind: RequestKind; signal?: AbortSignal }): Promise<z.infer<S>> {
  const { client, model } = setup();
  const messages: MsgParam[] = [{ role: "user", content: user }];
  const shaped = shapeRequest(modelSpec(model)!, opts.kind, { model, max_tokens: opts.maxTokens, system, messages } as never);
  const params = { ...shaped, messages, output_config: { ...((shaped as { output_config?: object }).output_config ?? {}), format: betaZodOutputFormat(schema) } };
  const msg = await client.beta.messages.stream(params as never, opts.signal ? { signal: opts.signal } : undefined).finalMessage();
  checkStop(msg);
  if (msg.stop_reason === "max_tokens") throw new Error("The answer was cut off. Try again with a shorter job description.");
  const out = (msg as unknown as { parsed_output: z.infer<S> | null }).parsed_output;
  if (!out) throw new Error("Couldn't read Claude's answer. Try again.");
  return out;
}

/* ---------- 1. skills ---------- */

const SkillsOut = z.object({
  jobTitle: z.string(),
  employer: z.string().describe("Employer name as written, or \"\" if not given"),
  skills: z.array(
    z.object({
      name: z.string().describe("Short skill name, 2–5 words, e.g. \"SQL queries\""),
      description: z.string().describe("One plain sentence: what doing this looks like in this job"),
      kind: z.enum(["technical", "professional", "credential"]).describe("technical skill, professional (soft) skill, or a credential/license/degree"),
      required: z.boolean().describe("true if the posting requires it, false if preferred / nice to have"),
      quote: z.string().describe("The exact words from the posting that show this skill is needed"),
    }),
  ),
});

export async function extractSkills(jobText: string, signal?: AbortSignal): Promise<{ jobTitle: string; employer: string; skills: JobSkill[] }> {
  const system = `You read job postings for a community college that wants to see whether its courses prepare students for the job.
List the distinct skills a person needs to do this job well: technical skills, professional skills (communication, teamwork…), and credentials or licenses (degrees, certifications).
Rules:
- 6 to 14 skills. Merge near-duplicates. Split a bullet that names two unrelated skills.
- Plain language a non-specialist understands. No jargon in the description.
- "quote" must be copied word for word from the posting. Never invent a requirement that isn't in the posting.
- Mark required vs preferred exactly as the posting does; if it doesn't say, treat duties under "what you'll do" as required.
- Order: required before preferred, technical first.`;
  const out = await structured(SkillsOut, system, `<job_posting>\n${jobText.slice(0, 60_000)}\n</job_posting>`, { maxTokens: 8000, kind: "extract", signal });
  return {
    jobTitle: out.jobTitle.trim(),
    employer: out.employer.trim(),
    skills: out.skills.map((s, i) => ({ id: `s${i + 1}`, name: s.name.trim(), description: s.description.trim(), kind: s.kind as SkillKind, required: s.required, quote: s.quote.trim() })),
  };
}

/* ---------- 2. courses ---------- */

export interface SearchProgress {
  message: string;
  searches: number;
  pages: number;
}

function researchPrompt(skills: JobSkill[], college: College, jobTitle: string): { system: string; user: string } {
  const system = `You are a careful curriculum researcher for ${college.name}. You find the college's REAL courses that teach the skills a job needs, using only the web search and web fetch tools, which are limited to ${college.domain} and ${STATEWIDE_DOMAIN} (Florida's Statewide Course Numbering System, which lists course descriptions and competencies by course number).

How to work:
- You have at most ${SEARCH_USES} searches, so group related skills into one search (e.g. "SQL database course" covers queries and joins).
- Prefer the college's own catalog / course description / course competency pages. Use ${STATEWIDE_DOMAIN} to read the statewide description and competencies for a course number you found.
- Open (fetch) a page when the search result alone doesn't show the course's learning outcomes or competencies. Only fetch URLs that appeared in search results.
- Never invent a course, a course code, a title or a learning outcome. Only report what the pages show. If you couldn't find a course's learning outcomes, say "Outcomes not found" for that course.

Finish with a findings report. For each course you found:
COURSE: <code exactly as printed> — <title>
URL: <the page(s) where you saw it>
DESCRIPTION: <catalog description, quoted or closely summarized>
OUTCOMES: <learning outcomes / competencies, quoted as printed, one per line> or "Outcomes not found"
SKILLS: <which of the job's skills it relates to, and how strongly>
Then list the job's skills you could not match to any course.`;
  const list = skills.map((s) => `- ${s.name} (${s.required ? "required" : "preferred"}): ${s.description}`).join("\n");
  const user = `Job: ${jobTitle || "(untitled job)"}\nCollege: ${college.name} (${college.domain})\n\nSkills the job needs:\n${list}\n\nFind ${college.name} courses that teach these skills, with their learning outcomes and the page URL for each.`;
  return { system, user };
}

const StructOut = z.object({
  courses: z.array(
    z.object({
      code: z.string().describe("Course code exactly as in the findings, e.g. \"COP 1000\"; \"\" if none was shown"),
      title: z.string(),
      description: z.string().describe("Catalog description from the findings, or \"\""),
      outcomes: z.array(z.string()).describe("Learning outcomes / competencies exactly as in the findings; [] if not found"),
      outcomesFound: z.boolean(),
      sourceUrls: z.array(z.string()).describe("URLs from the findings where this course was seen"),
      note: z.string().describe("Anything the reader should know (e.g. \"statewide description, check the college syllabus\"), or \"\""),
    }),
  ),
  matches: z.array(
    z.object({
      skill: z.string().describe("Skill name exactly as listed"),
      courseCode: z.string().describe("The course's code (or title if it has no code)"),
      level: z.enum(["strong", "partial"]).describe("strong: an outcome directly teaches and assesses the skill; partial: touches it or covers part of it"),
      evidence: z.string().describe("The outcome text (or catalog wording) that covers the skill"),
      why: z.string().describe("One short plain sentence"),
    }),
  ),
  notes: z.string().describe("One or two plain sentences on what was and wasn't found"),
});

/** Research with web search (resuming pause_turn), then structure, then keep only sourced courses. */
export async function findCourses(
  skills: JobSkill[],
  college: College,
  jobTitle: string,
  onProgress: (p: SearchProgress) => void,
  signal?: AbortSignal,
): Promise<Findings> {
  const { client, model } = setup();
  const { system, user } = researchPrompt(skills, college, jobTitle);
  const tools = researchTools(model, college.domain);
  const messages: MsgParam[] = [{ role: "user", content: user }];
  const contents: unknown[][] = [];
  let searches = 0;
  let pages = 0;
  const say = (message: string) => onProgress({ message, searches, pages });
  say(`Searching ${college.domain} for courses…`);

  for (let round = 0; round < 5; round++) {
    if (signal?.aborted) throw new StoppedError();
    const shaped = shapeRequest(modelSpec(model)!, "extract", { model, max_tokens: 16000, system, messages } as never);
    const stream = client.beta.messages.stream({ ...shaped, messages, tools } as never, signal ? { signal } : undefined);
    stream.on("contentBlock", (block) => {
      const b = block as unknown as { type: string; name?: string; input?: { query?: string; url?: string }; content?: unknown };
      if (b.type === "server_tool_use" && b.name === "web_search" && b.input?.query) {
        searches++;
        say(`Searching ${college.domain} for “${b.input.query}”…`);
      } else if (b.type === "server_tool_use" && b.name === "web_fetch" && b.input?.url) {
        say(`Reading ${b.input.url.replace(/^https?:\/\/(www\.)?/, "")}…`);
      } else if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
        pages += b.content.length;
        say(`Found ${b.content.length} page${b.content.length === 1 ? "" : "s"}. Reading them…`);
      } else if (b.type === "web_fetch_tool_result") {
        pages++;
      } else if (b.type === "text") {
        say("Writing up what was found…");
      }
    });
    const msg = await stream.finalMessage();
    checkStop(msg);
    contents.push(msg.content as unknown[]);
    if (msg.stop_reason !== "pause_turn") break;
    // Resume: send the paused turn back unchanged; the API continues where it stopped.
    messages.push({ role: "assistant", content: msg.content as never });
    say("Still searching…");
  }

  const idx = indexSources(contents);
  if (!idx.pages.size) throw new Error(`No pages came back from ${college.domain}. The site may be down or blocking search right now. Try again later.`);

  say("Matching courses to skills…");
  const skillList = skills.map((s) => `- ${s.name}: ${s.description}`).join("\n");
  const pageList = [...idx.pages.values()].map((p) => `- ${p.url}${p.title ? ` (${p.title})` : ""}`).join("\n");
  const structSystem = `You turn a curriculum researcher's findings into structured data. Use ONLY what the findings say.
- Include a course only if the findings name it with a URL from the list of pages that came back. Copy codes, titles and outcomes exactly; never invent or "fix" them.
- If the findings say outcomes weren't found, set outcomesFound=false and outcomes=[].
- A match is "strong" only when a listed outcome (or, without outcomes, the catalog description) clearly teaches the skill; otherwise "partial". Leave a skill unmatched rather than stretch.
- Skill names must be copied exactly from the skills list.`;
  const structUser = `<skills>\n${skillList}\n</skills>\n\n<pages_that_came_back>\n${pageList}\n</pages_that_came_back>\n\n<findings>\n${idx.notes.slice(0, 120_000) || "(no written findings)"}\n</findings>`;
  const raw = (await structured(StructOut, structSystem, structUser, { maxTokens: 16000, kind: "extract", signal })) as RawFindings;
  return sanitizeFindings(raw, idx, skills, college);
}

/* ---------- 3. draft a course for the gaps ---------- */

const DraftOut = z.object({
  title: z.string(),
  kind: z.enum(["course", "module"]).describe("module if the gaps fit in 2–4 weeks inside an existing course; otherwise course"),
  description: z.string().describe("Catalog-style description, 2–4 sentences, plain language"),
  outcomes: z
    .array(z.object({ text: z.string().describe("Measurable outcome starting with an action verb (Students will be able to …)"), skills: z.array(z.string()).describe("Gap skill names this outcome serves, copied exactly") }))
    .describe("4 to 6 outcomes"),
  assessment: z.object({ title: z.string(), description: z.string().describe("An authentic, job-like task: what students produce, with what data or scenario, and how it is judged") }),
  rationale: z.string().describe("One or two sentences: why this design closes the gaps"),
});

export async function draftCourse(gaps: JobSkill[], jobTitle: string, employer: string, college: College, found: Findings | null, signal?: AbortSignal): Promise<DraftCourse> {
  const system = `You are an instructional designer at ${college.name}. Draft a NEW course or module that closes skill gaps between a job and the college's existing courses. It is a proposal for faculty to review, not an approved course: do not give it a course number.
Write 4–6 measurable learning outcomes (action verbs; observable; one skill focus each), say which gap skills each serves, and one authentic assessment that looks like real work in this job. Plain language.`;
  const existing = found?.courses.length ? `\nExisting courses already found (don't duplicate them): ${found.courses.map((c) => [c.code, c.title].filter(Boolean).join(" ")).join("; ")}` : "";
  const user = `Job: ${jobTitle || "(untitled)"}${employer ? ` at ${employer}` : ""}\nGap skills:\n${gaps.map((s) => `- ${s.name}: ${s.description}${s.quote ? ` (posting says: "${s.quote}")` : ""}`).join("\n")}${existing}`;
  const out = await structured(DraftOut, system, user, { maxTokens: 8000, kind: "extract", signal });
  const byName = (n: string) => gaps.find((s) => s.name.toLowerCase() === n.trim().toLowerCase());
  return {
    title: out.title.trim(),
    kind: out.kind,
    description: out.description.trim(),
    outcomes: out.outcomes.slice(0, 6).map((o) => ({ text: o.text.trim(), skillIds: o.skills.map(byName).filter(Boolean).map((s) => s!.id) })),
    assessment: { title: out.assessment.title.trim(), description: out.assessment.description.trim() },
    rationale: out.rationale.trim(),
    forSkillIds: gaps.map((s) => s.id),
    draftedAt: new Date().toISOString(),
  };
}

/** Skills a draft would cover: the gap skills (no coverage) in the current findings. */
export function gapSkills(skills: JobSkill[], f: Findings | null): JobSkill[] {
  return skills.filter((s) => skillCoverage(f, s.id).level === "none");
}
