// "Add knowledge", with this site's GITHUB_TOKEN.
//
//   GET  /api/knowledge → can the token write to the repository?
//   POST /api/knowledge { agent, kind: "note", title, content } | { agent, kind: "file", filename, content } [, code]
//        → commits knowledge/<agent>/YYYY-MM-DD-<slug>.<ext> to the branch. Never overwrites a file.
//
// Only existing expert folders (knowledge/<agent>/README.md) can be written to, only text,
// at most 1 MB. If KNOWLEDGE_UPLOAD_CODE is set, the request must carry that code.
import { env, json, sameOrigin, forbidden, github, GITHUB_REPO, GITHUB_BRANCH } from "../shared/edge.ts";

const EXT = new Set(["md", "txt", "csv", "json"]);
const MAX = 1_000_000;

const slug = (s: string) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60) || "note";

function toBase64(text: string): string {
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
  if (!env("GITHUB_TOKEN")) return json(503, { error: "Add knowledge isn't configured on this site (GITHUB_TOKEN)." });
  const repo = GITHUB_REPO();
  const branch = GITHUB_BRANCH();

  if (req.method === "GET") {
    const res = await github("");
    if (res.status === 401) return json(502, { error: "GitHub rejected the site's token." });
    if (!res.ok) return json(502, { error: `The site's token can't see ${repo} (GitHub ${res.status}).` });
    const data = (await res.json()) as { permissions?: { push?: boolean } };
    if (data.permissions && !data.permissions.push) return json(502, { error: `The site's token can read ${repo} but can't write to it.` });
    return json(200, { ok: true, repo, branch });
  }
  if (req.method !== "POST") return json(405, { error: "GET or POST only." });
  if (!sameOrigin(req)) return forbidden();

  let b: { agent?: unknown; kind?: unknown; title?: unknown; filename?: unknown; content?: unknown; code?: unknown };
  try {
    b = await req.json();
  } catch {
    return json(400, { error: "Invalid JSON." });
  }
  const code = env("KNOWLEDGE_UPLOAD_CODE");
  if (code && !(typeof b.code === "string" && sameCode(b.code.trim(), code))) return json(401, { error: "That team code isn't right.", code: "bad_code" });

  const agent = typeof b.agent === "string" ? b.agent : "";
  if (!/^[a-z0-9-]{2,64}$/.test(agent)) return json(400, { error: "Unknown expert." });
  const content = typeof b.content === "string" ? b.content : "";
  if (!content.trim()) return json(400, { error: "There's nothing to save yet." });
  if (new TextEncoder().encode(content).length > MAX) return json(413, { error: "The limit is 1 MB of text per document." });

  // The expert must exist: every agent has knowledge/<agent>/README.md.
  const folder = await github(`/contents/knowledge/${agent}/README.md?ref=${encodeURIComponent(branch)}`);
  if (folder.status === 404) return json(400, { error: "Unknown expert." });
  if (!folder.ok) return json(502, { error: `GitHub returned ${folder.status} while checking the folder.` });

  const today = new Date().toISOString().slice(0, 10);
  let name: string;
  let text: string;
  if (b.kind === "file") {
    const filename = typeof b.filename === "string" ? b.filename : "";
    const ext = (filename.split(".").pop() || "").toLowerCase();
    if (!EXT.has(ext)) return json(400, { error: "Only .md, .txt, .csv and .json files can be added." });
    name = `${today}-${slug(filename.replace(/\.[^.]+$/, ""))}.${ext}`;
    text = content;
  } else {
    const title = (typeof b.title === "string" ? b.title.trim() : "").slice(0, 120) || "Note";
    name = `${today}-${slug(title)}.md`;
    text = `# ${title}\n\n*Added in the VARIA app on ${today}.*\n\n${content.trim()}\n`;
  }

  const base = name.replace(/(\.[^.]+)$/, "");
  const ext = name.slice(base.length);
  let path = `knowledge/${agent}/${name}`;
  for (let i = 2; ; i++) {
    const exists = await github(`/contents/${path}?ref=${encodeURIComponent(branch)}`);
    if (exists.status === 404) break;
    if (!exists.ok) return json(502, { error: `GitHub returned ${exists.status} while checking the folder.` });
    if (i > 50) return json(409, { error: "Too many documents with that name today. Use a different title." });
    path = `knowledge/${agent}/${base}-${i}${ext}`;
  }

  const put = await github(`/contents/${path}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: `Add knowledge for ${agent}: ${path.split("/").pop()} (via VARIA app)`, content: toBase64(text), branch }),
  });
  if (!put.ok) {
    const detail = (await put.json().catch(() => ({}))) as { message?: string };
    return json(502, { error: `GitHub didn't accept the file (${put.status}${detail.message ? `: ${detail.message}` : ""}).` });
  }
  const data = (await put.json()) as { content?: { html_url?: string } };
  return json(200, { path, url: data.content?.html_url ?? null });
};

export const config = { path: "/api/knowledge" };
