// POST /api/agent-prompt { agent, body [, code] } → replace the instructions (body) of
// .claude/agents/<agent>.md with the site's GITHUB_TOKEN, keeping the frontmatter (name, model,
// skills…). The commit redeploys the site; the agent then uses the new default everywhere.
// If KNOWLEDGE_UPLOAD_CODE is set, the request must carry that code.
import { env, json, sameOrigin, forbidden, github, GITHUB_BRANCH } from "../shared/edge.ts";

const MAX = 40_000;

function b64decode(s: string): string {
  const bin = atob(s.replace(/\n/g, ""));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
function b64encode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function sameCode(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export default async (req: Request) => {
  if (!env("GITHUB_TOKEN")) return json(503, { error: "Saving for everyone isn't configured on this site (GITHUB_TOKEN)." });
  if (req.method !== "POST") return json(405, { error: "POST only." });
  if (!sameOrigin(req)) return forbidden();
  let b: { agent?: unknown; body?: unknown; code?: unknown };
  try {
    b = await req.json();
  } catch {
    return json(400, { error: "Invalid JSON." });
  }
  const code = env("KNOWLEDGE_UPLOAD_CODE");
  if (code && !(typeof b.code === "string" && sameCode(b.code.trim(), code))) return json(401, { error: "That team code isn't right.", code: "bad_code" });
  const agent = typeof b.agent === "string" ? b.agent : "";
  if (!/^[a-z0-9-]{2,64}$/.test(agent)) return json(400, { error: "Unknown agent." });
  const body = typeof b.body === "string" ? b.body.replace(/\r\n/g, "\n").trim() : "";
  if (body.length < 40) return json(400, { error: "The instructions are too short." });
  if (body.length > MAX) return json(413, { error: `Keep the instructions under ${MAX.toLocaleString()} characters.` });
  if (/^---\s*$/m.test(body.split("\n")[0] ?? "")) return json(400, { error: "Don't include the --- header; only the instructions." });

  const branch = GITHUB_BRANCH();
  const path = `.claude/agents/${agent}.md`;
  const cur = await github(`/contents/${path}?ref=${encodeURIComponent(branch)}`);
  if (cur.status === 404) return json(400, { error: "Unknown agent." });
  if (!cur.ok) return json(502, { error: `GitHub returned ${cur.status} while reading the agent.` });
  const file = (await cur.json()) as { content?: string; sha?: string };
  const text = b64decode(file.content ?? "");
  if (!text.startsWith("---\n")) return json(500, { error: "The agent file has no frontmatter." });
  const end = text.indexOf("\n---", 4);
  const frontmatter = text.slice(0, end + 4);
  const next = `${frontmatter}\n\n${body}\n`;
  if (next === text) return json(200, { path, url: null, unchanged: true });

  const put = await github(`/contents/${path}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: `Update ${agent} instructions (via VARIA app)`, content: b64encode(next), sha: file.sha, branch }),
  });
  if (!put.ok) {
    const d = (await put.json().catch(() => ({}))) as { message?: string };
    return json(502, { error: `GitHub didn't accept the change (${put.status}${d.message ? `: ${d.message}` : ""}).` });
  }
  const data = (await put.json()) as { content?: { html_url?: string } };
  return json(200, { path, url: data.content?.html_url ?? null });
};

export const config = { path: "/api/agent-prompt" };
