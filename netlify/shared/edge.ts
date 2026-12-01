// Shared helpers for VARIA's Netlify Edge Functions (Deno runtime).
//
// Keys live only in Netlify environment variables (ANTHROPIC_API_KEY, GITHUB_TOKEN,
// DEEPGRAM_API_KEY) and are read here, on the server. They are never sent to the browser.
// Edge Functions are used (not regular Functions) because a streamed Claude answer can
// run for minutes; edge time spent waiting on the upstream API doesn't count against limits.

declare const Netlify: { env: { get(name: string): string | undefined } };

export const env = (name: string): string | null => {
  const v = Netlify.env.get(name);
  return v && v.trim() ? v.trim() : null;
};

export const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });

/**
 * Only accept requests made by pages on this same site. Browsers always send Origin on
 * POST, so another website can't spend these keys through a visitor's browser. (A script
 * can forge the header; the model allowlist, token caps and a spend limit in the
 * Anthropic Console are the other guards.)
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}

export const forbidden = () => json(403, { error: "Requests are only accepted from the VARIA site itself." });

export const GITHUB_REPO = () => env("GITHUB_REPO") ?? "fenago/varia";
export const GITHUB_BRANCH = () => env("GITHUB_BRANCH") ?? "main";

export function github(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`https://api.github.com/repos/${GITHUB_REPO()}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${env("GITHUB_TOKEN")}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "varia-app",
      ...(init.headers || {}),
    },
  });
}
