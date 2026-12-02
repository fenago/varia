/**
 * The server tools the course search sends. Pure (no SDK import) so the proxy tests can check that
 * exactly these pass netlify/shared/proxyRules.ts.
 */
import { MAX_WEB_TOOL_USES } from "../../../netlify/shared/proxyRules.ts";

/** Florida's statewide course numbering system: course descriptions and competencies. */
export const STATEWIDE_DOMAIN = "flscns.fldoe.org";
export const SEARCH_USES = MAX_WEB_TOOL_USES;
export const FETCH_USES = 6;
export const FETCH_CONTENT_TOKENS = 8000;

/** Models before 4.6 only have the basic web tools. */
function basicOnly(model: string): boolean {
  return model === "claude-haiku-4-5";
}

export function researchTools(model: string, collegeDomain: string): Record<string, unknown>[] {
  const domains = Array.from(new Set([collegeDomain, STATEWIDE_DOMAIN]));
  const basic = basicOnly(model);
  return [
    {
      type: basic ? "web_search_20250305" : "web_search_20260209",
      name: "web_search",
      max_uses: SEARCH_USES,
      allowed_domains: domains,
      // Direct calls: no code-execution sandbox, and the site proxy requires it.
      allowed_callers: ["direct"],
    },
    {
      type: basic ? "web_fetch_20250910" : "web_fetch_20260209",
      name: "web_fetch",
      max_uses: FETCH_USES,
      max_content_tokens: FETCH_CONTENT_TOKENS,
      allowed_domains: domains,
      allowed_callers: ["direct"],
    },
  ];
}

/** "https://www.MDC.edu/catalog/" or "www.mdc.edu" → "mdc.edu"; null when it isn't a plain domain. */
export function normalizeDomain(input: string): string | null {
  let s = input.trim().toLowerCase();
  s = s.replace(/^[a-z]+:\/\//, "").split(/[/?#]/)[0].replace(/:\d+$/, "").replace(/^www\./, "");
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(s) ? s : null;
}
