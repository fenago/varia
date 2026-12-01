/**
 * "Add knowledge": save a note or a small text file into knowledge/<agent>/ in the GitHub
 * repository. The browser posts to /api/knowledge; the site's GITHUB_TOKEN commits the file
 * on the server (netlify/edge-functions/knowledge.ts). The commit triggers a redeploy, after
 * which the expert reads the new document. Never overwrites a file.
 */
import { BY_NAME } from "./team";
import { services } from "@lib/services";

export const UPLOAD_EXT = [".md", ".txt", ".csv", ".json"];
export const UPLOAD_MAX = 1_000_000; // 1 MB of text, about 300 pages
const CODE_KEY = "varia.knowledge-code";

export class UploadError extends Error {
  code?: "not_configured" | "bad_code";
  constructor(message: string, code?: UploadError["code"]) {
    super(message);
    this.code = code;
  }
}

export const NO_GITHUB = "Add knowledge isn't available on this site yet (no GitHub token configured).";

/** The team code, if the site asks for one; remembered for this browser tab. */
export function getTeamCode(): string {
  try {
    return sessionStorage.getItem(CODE_KEY) ?? "";
  } catch {
    return "";
  }
}
export function setTeamCode(code: string) {
  try {
    sessionStorage.setItem(CODE_KEY, code.trim());
  } catch {
    /* storage unavailable */
  }
}

export type KnowledgeInput =
  | { kind: "note"; agent: string; title: string; content: string }
  | { kind: "file"; agent: string; filename: string; content: string };

export async function uploadKnowledge(input: KnowledgeInput): Promise<{ path: string; url: string | null }> {
  if (!services().github) throw new UploadError(NO_GITHUB, "not_configured");
  if (!BY_NAME[input.agent]) throw new UploadError("Unknown expert.");
  if (!input.content.trim()) throw new UploadError("There's nothing to save yet.");
  const bytes = new TextEncoder().encode(input.content).length;
  if (bytes > UPLOAD_MAX) throw new UploadError(`That's ${(bytes / 1_000_000).toFixed(1)} MB. The limit is 1 MB of text per document. Split it into smaller parts.`);
  if (input.kind === "file") {
    const ext = (input.filename.split(".").pop() || "").toLowerCase();
    if (!UPLOAD_EXT.includes(`.${ext}`)) throw new UploadError("Only .md, .txt, .csv and .json files can be added. For a PDF or Word file, copy the text and paste it as a note.");
  }

  const res = await fetch("/api/knowledge", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...input, code: getTeamCode() || undefined }),
  });
  const data = (await res.json().catch(() => ({}))) as { path?: string; url?: string | null; error?: string; code?: string };
  if (res.status === 503) throw new UploadError(NO_GITHUB, "not_configured");
  if (res.status === 401 && data.code === "bad_code") throw new UploadError("That team code isn't right. Ask the site owner for it.", "bad_code");
  if (!res.ok || !data.path) throw new UploadError(data.error || `Saving failed (${res.status}).`);
  return { path: data.path, url: data.url ?? null };
}

/** Check the site's token can write to the repository (Settings → "Check GitHub"). */
export async function verifyGithub(): Promise<string> {
  const res = await fetch("/api/knowledge", { headers: { accept: "application/json" } });
  const data = (await res.json().catch(() => ({}))) as { repo?: string; branch?: string; error?: string };
  if (!res.ok) throw new UploadError(data.error || `Check failed (${res.status}).`);
  return `Connected to ${data.repo} (${data.branch}).`;
}
