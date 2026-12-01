/**
 * Claude calls for the Agents tab. They go through this site's proxy (/api/anthropic,
 * which adds the site's ANTHROPIC_API_KEY on the server) or, if the user pasted their own
 * key in Settings, straight to Anthropic. Ports the buyblack functions (chat, route,
 * react, synthesize, summarize) to the browser.
 *
 * API practice (claude-api skill / platform docs, December 2026):
 * - Opus 5.5 and Sonnet 5.5; depth via output_config.effort; no sampling params, no prefill.
 * - Research pack first, then the agent's prompt, each with cache_control, so the pack is
 *   cached and shared across agents on the same model.
 * - Structured outputs via betaZodOutputFormat, streamed (the proxy must start its response within 40 s).
 * - Server-side refusal fallbacks on Opus 5.5 / Sonnet 5.5; refusals checked before reading content.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import { useSettings } from "@lib/store/settings";
import { makeClient } from "@lib/llm/client";
import { BY_NAME, NIA, NOT_ROUTABLE, SKEPTIC, TEAM } from "./team";
import { twinsForRun, twinBrief } from "./projectTeam";
import { effectivePrompt } from "./promptOverrides";

type Tier = "opus" | "sonnet" | "haiku";
type Effort = "low" | "medium" | "high";

const MODEL_IDS: Record<Tier, string> = { opus: "claude-opus-5-5", sonnet: "claude-sonnet-5-5", haiku: "claude-haiku-5-5" };
/** Opus keeps medium effort for judgment work; Sonnet and Haiku run low for chat-speed answers. */
const EFFORT: Record<Tier, Effort> = { opus: "medium", sonnet: "low", haiku: "low" };
const FALLBACK_TIERS = new Set<Tier>(["opus", "sonnet"]);
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export class AgentError extends Error {
  code?: "no_key" | "auth" | "rate" | "network" | "refusal" | "other";
  constructor(message: string, code?: AgentError["code"]) {
    super(message);
    this.name = "AgentError";
    this.code = code;
  }
}

// ---------- prompts (lazy: ~1 MB, loaded the first time anyone asks) ----------
interface PromptBundle {
  research: string;
  agents: Record<string, string>;
  /** Each agent's own instructions, the first part of its prompt (editable in the app). */
  bodies: Record<string, string>;
}
let promptsP: Promise<PromptBundle> | null = null;
export function loadPrompts(): Promise<PromptBundle> {
  promptsP ??= import("./generated/prompts.json").then((m) => (m.default ?? m) as PromptBundle);
  return promptsP;
}

const tierOf = (agent: string): Tier => {
  const m = BY_NAME[agent]?.model;
  return m === "opus" || m === "haiku" ? m : "sonnet";
};
const modelFor = (agent: string) => {
  const tier = tierOf(agent);
  return { tier, id: MODEL_IDS[tier], effort: EFFORT[tier] };
};

let cached: { key: string | null; ws: string | null; client: Anthropic } | null = null;
function client(): Anthropic {
  const s = useSettings.getState();
  const key = s.apiKey?.trim() || null;
  if (!key && !s.serverKey) throw new AgentError("This site has no Claude key configured yet. Ask the site owner, or paste your own key in Setup → API keys & models.", "no_key");
  const ws = key ? s.workspaceId?.trim() || null : null;
  if (!cached || cached.key !== key || cached.ws !== ws) cached = { key, ws, client: makeClient(key, ws, { maxRetries: 2 }) };
  return cached.client;
}

export function hasClaudeKey(): boolean {
  const s = useSettings.getState();
  return !!s.apiKey?.trim() || !!s.serverKey;
}

function toAgentError(err: unknown): AgentError {
  if (err instanceof AgentError) return err;
  if (err instanceof Anthropic.AuthenticationError) return new AgentError("Anthropic rejected the API key. Check it in Setup → API key & models.", "auth");
  if (err instanceof Anthropic.PermissionDeniedError) return new AgentError("This API key isn't allowed to use that model.", "auth");
  if (err instanceof Anthropic.NotFoundError) return new AgentError("Model not found for this key.", "other");
  if (err instanceof Anthropic.RateLimitError) return new AgentError("Rate limited by the Anthropic API. Wait a moment and try again.", "rate");
  if (err instanceof Anthropic.APIUserAbortError) {
    const e = new AgentError("Stopped.", "other");
    e.name = "AbortError";
    return e;
  }
  if (err instanceof Anthropic.APIConnectionError) return new AgentError("Couldn't reach api.anthropic.com. Check your connection.", "network");
  if (err instanceof Anthropic.APIError) return new AgentError(`Anthropic API error ${err.status ?? ""}: ${err.message}`, err.status && err.status >= 500 ? "rate" : "other");
  if ((err as Error)?.name === "AbortError") {
    const e = new AgentError("Stopped.", "other");
    e.name = "AbortError";
    return e;
  }
  return new AgentError(String((err as Error)?.message || err), "other");
}

/** System prompt: research pack first (identical for every agent → cached and shared), then the agent. */
async function systemFor(agent: string, extra = ""): Promise<Anthropic.Beta.Messages.BetaTextBlockParam[]> {
  const p = await loadPrompts();
  const full = p.agents[agent];
  if (!full) throw new AgentError(`Unknown expert: ${agent}`);
  const own = effectivePrompt(agent, full, p.bodies?.[agent] ?? "");
  return [
    { type: "text", text: `# Research pack (docs/team/ and the VARIA paper, December 2026)\n\n${p.research}`, cache_control: { type: "ephemeral" } },
    { type: "text", text: own + extra, cache_control: { type: "ephemeral" } },
  ];
}

function withFallback<T extends object>(tier: Tier, params: T): T {
  return (FALLBACK_TIERS.has(tier) ? { ...params, betas: [FALLBACK_BETA], fallbacks: "default" } : params) as T;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface StreamDone {
  stopReason: string | null;
  model: string;
  usage?: { input: number; cacheRead: number; output: number };
}

/** Stream one expert's answer. Calls onText with each chunk. */
export async function streamAgent(opts: {
  agent: string;
  messages: ChatMessage[];
  extraSystem?: string;
  maxTokens?: number;
  onText: (t: string) => void;
  signal?: AbortSignal;
}): Promise<StreamDone> {
  const { agent, messages, extraSystem = "", maxTokens = 8000, onText, signal } = opts;
  try {
    const m = modelFor(agent);
    const params = withFallback(m.tier, {
      model: m.id,
      max_tokens: maxTokens,
      system: await systemFor(agent, extraSystem),
      messages,
      output_config: { effort: m.effort },
    });
    const stream = client().beta.messages.stream(params as unknown as Anthropic.Beta.Messages.MessageCreateParamsStreaming, signal ? { signal } : undefined);
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") onText(event.delta.text);
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") throw new AgentError("The model declined to answer this request.", "refusal");
    const u = final.usage;
    return {
      stopReason: final.stop_reason,
      model: final.model,
      usage: u ? { input: u.input_tokens, cacheRead: u.cache_read_input_tokens ?? 0, output: u.output_tokens } : undefined,
    };
  } catch (err) {
    throw toAgentError(err);
  }
}

/** One structured (JSON) call as an agent. */
async function parseAs<T>(agent: string, extraSystem: string, content: string, schema: z.ZodType<T>, maxTokens: number, signal?: AbortSignal): Promise<T> {
  try {
    const m = modelFor(agent);
    const params = withFallback(m.tier, {
      model: m.id,
      max_tokens: maxTokens,
      system: await systemFor(agent, extraSystem),
      messages: [{ role: "user" as const, content }],
      output_config: { effort: "low" as Effort, format: betaZodOutputFormat(schema) },
    });
    const res = await client().beta.messages.stream(params as never, signal ? { signal } : undefined).finalMessage();
    if (res.stop_reason === "refusal") throw new AgentError("The model declined this request.", "refusal");
    const parsed = (res as unknown as { parsed_output: T | null }).parsed_output;
    if (!parsed) throw new AgentError("Couldn't read the model's structured answer. Try again.");
    return parsed;
  } catch (err) {
    throw toAgentError(err);
  }
}

// ---------- the team workflow (ports of /api/route, /api/react, /api/synthesize, /api/summarize) ----------

const clip = (s: unknown, n: number) => (typeof s === "string" ? s.trim().slice(0, n) : "");
const EXPERTS = TEAM.map((a) => a.name).filter((n) => !NOT_ROUTABLE.has(n));

const ROUTING = `

## Web app: routing step

In this step you only plan. Use your routing-to-experts skill to choose the fewest experts that cover the user's question (normally 2 to 5; never more than 5). Write each expert a self-contained brief: they can't see this conversation. Don't choose red-team-skeptic as an expert; set red_team instead. Don't answer the question yourself.`;

export interface RoutePlan {
  plan: string;
  experts: { agent: string; brief: string }[];
  red_team: boolean;
}

export async function routeQuestion(question: string, signal?: AbortSignal): Promise<RoutePlan> {
  const Plan = z.object({
    plan: z.string().describe("One or two sentences for the user: who you're bringing in and why"),
    experts: z
      .array(
        z.object({
          agent: z.enum(EXPERTS as [string, ...string[]]),
          brief: z.string().describe("What this expert should answer, with the constraints and assumptions they need"),
        }),
      )
      .describe("Two to five experts; one only if the question is clearly single-area"),
    red_team: z.boolean().describe("True for public research claims, policies, student-data or vendor decisions, launches, or anything hard to undo"),
  });
  const r = await parseAs(NIA, ROUTING, clip(question, 20_000), Plan, 4000, signal);
  const seen = new Set<string>();
  const experts = r.experts.filter((e) => BY_NAME[e.agent] && !seen.has(e.agent) && !!seen.add(e.agent)).slice(0, 5);
  if (!experts.length) throw new AgentError("Marisol didn't pick any experts. Try rephrasing.");
  // Project-team twins the user switched on join after Marisol's picks.
  const twins = twinsForRun().filter((t) => !seen.has(t));
  const plan = twins.length ? `${r.plan} You also asked for the project team's perspective: ${twins.map((t) => BY_NAME[t]?.persona ?? t).join(", ")}.` : r.plan;
  return { plan, experts: [...experts, ...twins.map((agent) => ({ agent, brief: twinBrief(agent) }))], red_team: r.red_team };
}

export const expertBrief = (question: string, brief: string) =>
  `${BY_NAME[NIA].persona} (the orchestrator) brought you in on this question from the user:\n\n${question}\n\nYour brief from ${BY_NAME[NIA].persona}: ${brief}\n\nReturn a recommendation memo of about 300 words, with HANDOFF lines for anything outside your area.`;

const DEBATE = `

## Web app: debate round (Live view)

The other experts on this question have written their memos; they are in the user message. Respond to them directly, by name, like a colleague in the room: agree where the evidence is good, challenge any number, assumption or rule that looks wrong or missing in your area, ask a pointed question, or build on an idea. Be specific (name the number or claim). Don't repeat your own memo. Stay in your lane: challenge others only where your expertise applies. Keep each line under 40 words.`;

const REPLY = `

## Web app: reply round (Live view)

Other experts have challenged or questioned your memo; their points are in the user message. Reply to each one by name: concede if they're right (say what you'd change), or defend with evidence. Keep each reply under 40 words.`;

export type Stance = "agree" | "challenge" | "question" | "build";
export interface Reaction {
  headline: string;
  exchanges: { to: string; stance: Stance; says: string }[];
  revised: string;
}

export async function reactTo(opts: {
  question: string;
  agent: string;
  memos: { agent: string; text: string }[];
  incoming?: { from: string; says: string }[];
  signal?: AbortSignal;
}): Promise<Reaction> {
  const { question, agent, signal } = opts;
  const memos = opts.memos.filter((m) => BY_NAME[m.agent]).slice(0, 8);
  const incoming = (opts.incoming ?? []).filter((m) => BY_NAME[m.from] && m.from !== agent).slice(0, 5);
  const others = [...new Set((incoming.length ? incoming.map((m) => m.from) : memos.map((m) => m.agent)).filter((a) => a !== agent))];
  if (!others.length) throw new AgentError("Nobody else to respond to.");

  const Schema = z.object({
    headline: z.string().describe("Your bottom line now, in at most 15 words"),
    exchanges: z
      .array(
        z.object({
          to: z.enum(others as [string, ...string[]]).describe("The agent name you are speaking to"),
          stance: z.enum(["agree", "challenge", "question", "build"]),
          says: z.string().describe("What you say to them, under 40 words, naming the specific claim or number"),
        }),
      )
      .describe(incoming.length ? "One reply to each point raised with you" : "One to three responses to the most important points"),
    revised: z.string().describe("One sentence: what you'd change in your own recommendation after this, or 'No change'"),
  });

  const memoBlock = memos.map((m) => `<memo agent="${m.agent}" name="${BY_NAME[m.agent].persona}">\n${clip(m.text, 6_000) || "(no answer)"}\n</memo>`).join("\n\n");
  const inBlock = incoming.map((m) => `- ${BY_NAME[m.from].persona} (${m.from}) said to you: ${clip(m.says, 600)}`).join("\n");
  const content = `The user's question:\n${clip(question, 20_000)}\n\nThe team's memos:\n\n${memoBlock}${
    incoming.length ? `\n\nPoints raised with you:\n${inBlock}\n\nReply to each.` : "\n\nRespond to your colleagues now."
  }`;
  const r = await parseAs(agent, incoming.length ? REPLY : DEBATE, content, Schema, 1500, signal);
  return {
    headline: r.headline,
    revised: r.revised,
    exchanges: r.exchanges.filter((x) => others.includes(x.to)).slice(0, incoming.length ? 5 : 3) as Reaction["exchanges"],
  };
}

export const redTeamPrompt = (question: string, memos: { agent: string; text: string }[], debate = "") =>
  `The user asked:\n\n${question}\n\nThe experts answered:\n\n${memos
    .map((m) => `### ${BY_NAME[m.agent]?.persona} (${m.agent})\n${m.text || "(no answer)"}`)
    .join("\n\n")}${debate ? `\n\nThey then debated:\n${debate}` : ""}\n\nStress-test their combined advice before a decision is made. About 250 words, in your verdict format, with "Verdict:" and "Weakest assumption:" lines.`;

const SYNTHESIS = `

## Web app: synthesis step

The experts have already answered; their memos are in the user message. Don't call anyone. Combine them with your synthesizing-team-answers skill: credit each expert by first name and agent, show where they disagreed and how you resolved it, keep the numbers consistent, and fold in the red-team review if there is one.

Shape of the answer (always):
1. Start with "## Executive summary": 3 to 5 short bullets a busy dean could act on: the answer, the key reason, the main risk, the next step and owner.
2. Then one visual when it helps the reader (see "Visuals" in your instructions): a diagram for a process, plan or timeline; a chart for numbers the experts cited; a table for options or trade-offs. Usually one, at most two. Never a chart of invented numbers.
3. Then "## What the experts found", "## Where they disagreed" (if they did) and "## Next steps", in short paragraphs and bullets, not a wall of text.
Keep it under about 650 words, not counting the visual.`;

export async function synthesize(opts: {
  question: string;
  plan: string;
  answers: { agent: string; text: string }[];
  redTeam?: string;
  debate?: string;
  onText: (t: string) => void;
  signal?: AbortSignal;
}): Promise<StreamDone> {
  const memos = opts.answers
    .filter((a) => BY_NAME[a.agent])
    .slice(0, 6)
    .map((a) => `<memo agent="${a.agent}" name="${BY_NAME[a.agent].persona}">\n${clip(a.text, 15_000) || "(no answer: this expert's call failed)"}\n</memo>`)
    .join("\n\n");
  const red = clip(opts.redTeam, 15_000);
  const debate = clip(opts.debate, 12_000);
  const content = `The user's question:\n${clip(opts.question, 20_000)}\n\nYour routing plan: ${clip(opts.plan, 2_000)}\n\n${memos}${
    red ? `\n\n<red_team_review name="${BY_NAME[SKEPTIC].persona}">\n${red}\n</red_team_review>` : ""
  }${debate ? `\n\n<debate>\nThe experts then responded to each other:\n${debate}\n</debate>` : ""}\n\nWrite the combined answer now. If there was a debate, say how it changed the answer.`;
  return streamAgent({ agent: NIA, messages: [{ role: "user", content }], extraSystem: SYNTHESIS, onText: opts.onText, signal: opts.signal });
}

// ---------- Marisol's spoken summary (15–30 seconds) ----------
export const WORDS_PER_SECOND = 2.5; // ~150 words a minute
const MIN_WORDS = 40;
const MAX_WORDS = 70;
const HARD_CAP = 75;

function summarySystem(agent: string): string {
  const a = BY_NAME[agent] ?? BY_NAME[NIA];
  const who =
    agent === NIA
      ? "You are Marisol, the orchestrator of Dr. Ernesto Lee's expert team"
      : `You are ${a.persona}, ${a.title}, on Dr. Ernesto Lee's expert team`;
  const sim = /simulated|twin|panel/i.test(`${a.persona} ${a.title} ${agent}`) ? "\n- You are a simulation: open with a few words that say so (for example \"Speaking as a simulated perspective,\")." : "";
  return `${who} for VARIA, Miami Dade College's app for fair, construct-equivalent assessment versions. You are about to say your answer out loud.

Write a spoken summary of the answer you are given:
- ${MIN_WORDS} to ${MAX_WORDS} words. Never more than ${MAX_WORDS}. That is 15 to 30 seconds spoken.
- Start with the recommendation in one sentence. Then the one or two reasons that matter most. End with the single next step.
- Plain spoken English, first person, warm and confident. No markdown, bullets, headings, links, tables, abbreviations without a spoken form, or parentheses.
- Say numbers the way a person would ("about eighty-eight out of a hundred", "four to six weeks").
- Use only facts that are in the answer. Don't add new claims, and keep any "this isn't legal advice" caveat if the answer has one, in a few words.${sim}
Return only the words to be spoken.`;
}

/** Trim to whole sentences within the hard cap, so playback never runs past ~30 seconds. */
export function capWords(text: string, max = HARD_CAP): string {
  const clean = text.replace(/[*_#`>|]/g, "").replace(/\s+/g, " ").trim();
  const words = clean.split(" ");
  if (words.length <= max) return clean;
  const cut = words.slice(0, max).join(" ");
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return end > cut.length * 0.5 ? cut.slice(0, end + 1) : cut.replace(/[,;:]?$/, ".");
}

export async function summarizeForSpeech(text: string, question = "", agent: string = NIA): Promise<{ summary: string; seconds: number }> {
  try {
    const params = withFallback("sonnet", {
      model: MODEL_IDS.sonnet,
      max_tokens: 400,
      system: summarySystem(agent),
      output_config: { effort: "low" as Effort },
      messages: [
        {
          role: "user" as const,
          content: `${question ? `The question was:\n${clip(question, 4_000)}\n\n` : ""}Your full answer:\n\n${clip(text.replace(/```[\s\S]*?```/g, "[visual]"), 40_000)}\n\nNow write what you'll say out loud.`,
        },
      ],
    });
    const res = await client().beta.messages.create(params as unknown as Anthropic.Beta.Messages.MessageCreateParamsNonStreaming);
    if (res.stop_reason === "refusal") throw new AgentError("Marisol couldn't summarize this answer.", "refusal");
    const raw = res.content
      .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join(" ");
    const summary = capWords(raw);
    if (!summary) throw new AgentError("Marisol couldn't summarize this answer.");
    const words = summary.split(" ").length;
    return { summary, seconds: Math.round(words / WORDS_PER_SECOND) };
  } catch (err) {
    throw toAgentError(err);
  }
}
