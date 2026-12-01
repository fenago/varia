import Anthropic from "@anthropic-ai/sdk";

/** Same-site proxy that adds the site's ANTHROPIC_API_KEY (netlify/edge-functions/anthropic.ts). */
export const PROXY_PATH = "/api/anthropic";

/**
 * Browser client.
 * - With a key the user pasted in Settings: calls api.anthropic.com directly with it.
 * - Without one: calls this site's proxy, which adds the site's key on the server.
 *   The placeholder key below never leaves the site; the proxy replaces it.
 *
 * `maxRetries: 0` because `withRetry` in errors.ts owns retry policy.
 * `timeout` is in milliseconds in the TypeScript SDK.
 */
export function makeClient(apiKey: string | null, workspaceId?: string | null, opts: { maxRetries?: number } = {}): Anthropic {
  const ws = apiKey ? workspaceId?.trim() : null;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return new Anthropic({
    apiKey: apiKey || "site-key",
    ...(apiKey ? {} : { baseURL: `${origin}${PROXY_PATH}` }),
    dangerouslyAllowBrowser: true,
    maxRetries: opts.maxRetries ?? 0,
    timeout: 10 * 60 * 1000,
    ...(ws ? { defaultHeaders: { "anthropic-workspace-id": ws } } : {}),
  });
}
