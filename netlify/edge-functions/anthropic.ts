// POST /api/anthropic/v1/messages → api.anthropic.com/v1/messages with this site's key.
//
// The browser uses the official Anthropic SDK with baseURL "/api/anthropic", so streaming,
// structured outputs, prompt caching and server-side fallbacks all pass through unchanged.
// The response body is piped straight back, so long streamed answers aren't cut off.
import { env, json, sameOrigin, forbidden } from "../shared/edge.ts";
import { checkProxyTools } from "../shared/proxyRules.ts";

// Every model the app can ask for: src/shared/models.ts (generator/judge pickers) and
// src/agents/claude.ts (the expert team). src/lib/llm/proxyAllowlist.test.ts keeps this in step.
export const ALLOWED_MODELS = new Set([
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-haiku-5-5",
  "claude-fable-5-1",
  "claude-fable-5",
  "claude-opus-5",
  "claude-sonnet-5",
  "claude-opus-4-8",
  "claude-opus-4-7",
  "claude-opus-4-6",
  "claude-sonnet-4-6",
  "claude-haiku-4-5",
]);
const MAX_TOKENS = 32_000;
const MAX_BODY = 4_000_000; // the largest expert prompt is well under 1 MB

export default async (req: Request) => {
  const key = env("ANTHROPIC_API_KEY");
  if (!key) return json(503, { type: "error", error: { type: "api_error", message: "This site has no Claude key configured (ANTHROPIC_API_KEY)." } });
  if (req.method !== "POST") return json(405, { error: "POST only." });
  if (!sameOrigin(req)) return forbidden();

  const url = new URL(req.url);
  const sub = url.pathname.replace(/^\/api\/anthropic/, "");
  if (sub !== "/v1/messages") return json(404, { error: "Only /v1/messages is available." });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json(413, { error: "Request too large." });
  let body: { model?: unknown; max_tokens?: unknown; tools?: unknown; mcp_servers?: unknown; container?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "Invalid JSON." });
  }
  if (typeof body.model !== "string" || !ALLOWED_MODELS.has(body.model)) return json(400, { type: "error", error: { type: "invalid_request_error", message: `Model not available on this site: ${String(body.model)}` } });
  if (typeof body.max_tokens !== "number" || body.max_tokens > MAX_TOKENS) return json(400, { type: "error", error: { type: "invalid_request_error", message: `max_tokens must be at most ${MAX_TOKENS}.` } });
  // Tools: only the web search / web fetch server tools, capped and limited to the college sites
  // listed in netlify/shared/proxyRules.ts (used by /jobs). Everything else is rejected.
  const toolError = checkProxyTools(body);
  if (toolError) return json(400, { type: "error", error: { type: "invalid_request_error", message: toolError } });

  const headers: Record<string, string> = {
    "x-api-key": key,
    "content-type": "application/json",
    "anthropic-version": req.headers.get("anthropic-version") ?? "2023-06-01",
  };
  const beta = req.headers.get("anthropic-beta");
  if (beta) headers["anthropic-beta"] = beta;

  const upstream = await fetch(`https://api.anthropic.com/v1/messages${url.search}`, { method: "POST", headers, body: raw, signal: req.signal });
  const out = new Headers({ "cache-control": "no-store" });
  for (const h of ["content-type", "request-id", "retry-after", "anthropic-ratelimit-requests-remaining"]) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
};

export const config = { path: "/api/anthropic/*" };
