/**
 * "Add knowledge": save a note or a small text file into knowledge/<agent>/ in the GitHub
 * repository, straight from the browser with the user's own fine-grained token
 * (Contents: read and write on the repository). The commit to main triggers a Netlify
 * redeploy, after which the expert reads the new document. Never overwrites a file.
 */
import { BY_NAME } from "./team";
import { agentKeys } from "./keys";

export const UPLOAD_EXT = [".md", ".txt", ".csv", ".json"];
export const UPLOAD_MAX = 1_000_000; // 1 MB of text, about 300 pages

export class UploadError extends Error {
  code?: "no_token";
  constructor(message: string, code?: "no_token") {
    super(message);
    this.code = code;
  }
}

const slug = (s: string) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60) || "note";

/** UTF-8 → base64 without the btoa Latin-1 trap. */
function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function gh(path: string, init: RequestInit = {}) {
  const { githubToken, githubRepo } = agentKeys();
  return fetch(`https://api.github.com/repos/${githubRepo}/contents/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${githubToken}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      ...(init.headers || {}),
    },
  });
}

export type KnowledgeInput =
  | { kind: "note"; agent: string; title: string; content: string }
  | { kind: "file"; agent: string; filename: string; content: string };

export async function uploadKnowledge(input: KnowledgeInput): Promise<{ path: string; url: string | null }> {
  const { githubToken, githubBranch } = agentKeys();
  if (!githubToken) throw new UploadError("Add a GitHub token in Setup → API key & models to save knowledge.", "no_token");
  if (!BY_NAME[input.agent]) throw new UploadError("Unknown expert.");
  if (!input.content.trim()) throw new UploadError("There's nothing to save yet.");
  const bytes = new TextEncoder().encode(input.content).length;
  if (bytes > UPLOAD_MAX) throw new UploadError(`That's ${(bytes / 1_000_000).toFixed(1)} MB. The limit is 1 MB of text per document. Split it into smaller parts.`);

  const today = new Date().toISOString().slice(0, 10);
  let name: string;
  let text: string;
  if (input.kind === "file") {
    const ext = (input.filename.split(".").pop() || "").toLowerCase();
    if (!UPLOAD_EXT.includes(`.${ext}`)) throw new UploadError("Only .md, .txt, .csv and .json files can be added. For a PDF or Word file, copy the text and paste it as a note.");
    name = `${today}-${slug(input.filename.replace(/\.[^.]+$/, ""))}.${ext}`;
    text = input.content;
  } else {
    const title = input.title.trim().slice(0, 120) || "Note";
    name = `${today}-${slug(title)}.md`;
    text = `# ${title}\n\n*Added in the VARIA app on ${today}.*\n\n${input.content.trim()}\n`;
  }

  // Don't overwrite: add -2, -3, ... if the name is taken.
  const base = name.replace(/(\.[^.]+)$/, "");
  const ext = name.slice(base.length);
  let path = `knowledge/${input.agent}/${name}`;
  for (let i = 2; i < 50; i++) {
    const exists = await gh(`${path}?ref=${encodeURIComponent(githubBranch)}`);
    if (exists.status === 404) break;
    if (exists.status === 401) throw new UploadError("GitHub rejected the token. Check it in Setup → API key & models.");
    if (!exists.ok) throw new UploadError(`GitHub returned ${exists.status} while checking the folder.`);
    path = `knowledge/${input.agent}/${base}-${i}${ext}`;
  }

  const persona = BY_NAME[input.agent].persona;
  const res = await gh(path, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      message: `Add knowledge for ${persona} (${input.agent}): ${path.split("/").pop()} — via VARIA app`,
      content: toBase64(text),
      branch: githubBranch,
    }),
  });
  if (!res.ok) {
    const detail = (await res.json().catch(() => ({}))) as { message?: string };
    throw new UploadError(
      `GitHub didn't accept the file (${res.status}${detail.message ? `: ${detail.message}` : ""}). The token needs "Contents: Read and write" on ${agentKeys().githubRepo}.`,
    );
  }
  const data = (await res.json()) as { content?: { html_url?: string } };
  return { path, url: data.content?.html_url ?? null };
}

/** Check a token can see the repository (for the Settings "Verify" button). */
export async function verifyGithub(): Promise<string> {
  const { githubToken, githubRepo } = agentKeys();
  if (!githubToken) throw new UploadError("No GitHub token set.", "no_token");
  const res = await fetch(`https://api.github.com/repos/${githubRepo}`, {
    headers: { authorization: `Bearer ${githubToken}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" },
  });
  if (res.status === 401) throw new UploadError("GitHub rejected the token.");
  if (res.status === 404) throw new UploadError(`The token can't see ${githubRepo}. Give it access to that repository.`);
  if (!res.ok) throw new UploadError(`GitHub returned ${res.status}.`);
  const data = (await res.json()) as { permissions?: { push?: boolean } };
  if (data.permissions && !data.permissions.push) throw new UploadError(`The token can read ${githubRepo} but can't write to it. Give it "Contents: Read and write".`);
  return `Connected to ${githubRepo}.`;
}
