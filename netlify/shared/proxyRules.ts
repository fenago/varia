// Which tools the site's Claude proxy (netlify/edge-functions/anthropic.ts) lets through.
//
// Pure: no Deno or Netlify globals, so the browser app (src/lib/jobs) and the unit tests
// (src/lib/llm/proxyRules.test.ts) import this same file.
//
// The proxy spends the site's key, so tools are off by default. The one exception is the
// "Match a job to courses" page (/jobs), which needs Anthropic's server-side web search
// (and web fetch) to read college catalogs. A request may carry tools only when EVERY tool:
//   - is a server web search or web fetch tool of an allowed version (no client tools,
//     no code execution, no MCP, no computer use, nothing else);
//   - is called directly (`allowed_callers: ["direct"]`), so no code-execution sandbox runs;
//   - caps `max_uses` at MAX_WEB_TOOL_USES (required);
//   - names `allowed_domains` (required, non-empty), each one a college site (any host under
//     .edu) or on WEB_TOOL_DOMAINS or a subdomain of one, with no scheme and no wildcard;
//   - has no other fields (no blocked_domains, user_location, citations, cache_control…).
// Anything else is rejected with 400 before a byte reaches Anthropic.

/** Sites besides college (.edu) sites the proxy will search or fetch from: Florida's course numbering system. */
export const WEB_TOOL_DOMAINS = ["flscns.fldoe.org", "fldoe.org"] as const;
/** Top-level domain of US colleges and universities: any of them may be searched for its courses. */
export const COLLEGE_TLD = "edu";
export const MAX_WEB_TOOL_USES = 8;
export const MAX_FETCH_CONTENT_TOKENS = 20_000;
export const MAX_ALLOWED_DOMAINS = 10;

const SEARCH_TYPES = new Set(["web_search_20260209", "web_search_20250305"]);
const FETCH_TYPES = new Set(["web_fetch_20260209", "web_fetch_20250910"]);

const SEARCH_KEYS = new Set(["type", "name", "max_uses", "allowed_domains", "allowed_callers"]);
const FETCH_KEYS = new Set([...SEARCH_KEYS, "max_content_tokens"]);

const HOST = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

/** True when `host` is a college site (name.edu or a subdomain) or one of WEB_TOOL_DOMAINS or a subdomain of one. */
export function isAllowedHost(host: string): boolean {
  const h = host.toLowerCase();
  const labels = h.split(".");
  if (labels.length >= 2 && labels[labels.length - 1] === COLLEGE_TLD && labels.every(Boolean)) return true;
  return WEB_TOOL_DOMAINS.some((d) => h === d || h.endsWith(`.${d}`));
}

/**
 * One `allowed_domains` entry: a bare host with an optional path (`mdc.edu`, `www.mdc.edu/catalog`).
 * Returns an error message, or null when it is fine.
 */
export function checkDomainEntry(entry: unknown): string | null {
  if (typeof entry !== "string" || !entry || entry.length > 300) return "Each allowed domain must be a short text value.";
  const slash = entry.indexOf("/");
  const host = slash === -1 ? entry : entry.slice(0, slash);
  const path = slash === -1 ? "" : entry.slice(slash);
  if (!HOST.test(host)) return `Not a plain domain: ${entry}`;
  if (path && !/^\/[A-Za-z0-9._~\-/%]*$/.test(path)) return `Not a plain domain: ${entry}`;
  if (!isAllowedHost(host)) return `Searching ${host} is not available on this site.`;
  return null;
}

function checkTool(tool: unknown, index: number): string | null {
  if (!tool || typeof tool !== "object" || Array.isArray(tool)) return `Tool ${index + 1} is not an object.`;
  const t = tool as Record<string, unknown>;
  const type = typeof t.type === "string" ? t.type : "";
  const isSearch = SEARCH_TYPES.has(type);
  const isFetch = FETCH_TYPES.has(type);
  if (!isSearch && !isFetch) return `Only web search and web fetch tools are available through this proxy (got ${type || "a custom tool"}).`;
  if (t.name !== (isSearch ? "web_search" : "web_fetch")) return `Tool ${type} must be named ${isSearch ? "web_search" : "web_fetch"}.`;

  const allowedKeys = isSearch ? SEARCH_KEYS : FETCH_KEYS;
  for (const k of Object.keys(t)) if (!allowedKeys.has(k)) return `Tool field "${k}" is not allowed through this proxy.`;

  // Direct calls only: the 2026 versions otherwise run search from a code-execution sandbox.
  const callers = t.allowed_callers;
  const direct = Array.isArray(callers) && callers.length === 1 && callers[0] === "direct";
  if (type.includes("2026") ? !direct : callers !== undefined && !direct) return `Tool ${type} must set allowed_callers to ["direct"].`;

  if (typeof t.max_uses !== "number" || !Number.isInteger(t.max_uses) || t.max_uses < 1 || t.max_uses > MAX_WEB_TOOL_USES) {
    return `max_uses must be a whole number from 1 to ${MAX_WEB_TOOL_USES}.`;
  }

  if (isFetch && t.max_content_tokens !== undefined) {
    const m = t.max_content_tokens;
    if (typeof m !== "number" || !Number.isInteger(m) || m < 1 || m > MAX_FETCH_CONTENT_TOKENS) return `max_content_tokens must be at most ${MAX_FETCH_CONTENT_TOKENS}.`;
  }

  const domains = t.allowed_domains;
  if (!Array.isArray(domains) || domains.length === 0) return "allowed_domains is required for web tools on this site.";
  if (domains.length > MAX_ALLOWED_DOMAINS) return `At most ${MAX_ALLOWED_DOMAINS} allowed domains.`;
  for (const d of domains) {
    const err = checkDomainEntry(d);
    if (err) return err;
  }
  return null;
}

/**
 * Validate the tool-related fields of a /v1/messages body. Returns an error message, or null when
 * the request may go through. A body without `tools` passes (the normal, tool-free case).
 */
export function checkProxyTools(body: { tools?: unknown; mcp_servers?: unknown; tool_choice?: unknown; container?: unknown }): string | null {
  if (body.mcp_servers !== undefined) return "MCP servers are not available through this proxy.";
  if (body.container !== undefined) return "Containers are not available through this proxy.";
  if (body.tools === undefined) return null;
  if (!Array.isArray(body.tools)) return "tools must be a list.";
  if (body.tools.length === 0) return null;
  if (body.tools.length > 2) return "At most one web search and one web fetch tool.";
  const names = new Set<string>();
  for (let i = 0; i < body.tools.length; i++) {
    const err = checkTool(body.tools[i], i);
    if (err) return err;
    const name = String((body.tools[i] as Record<string, unknown>).name);
    if (names.has(name)) return `Only one ${name} tool per request.`;
    names.add(name);
  }
  return null;
}
