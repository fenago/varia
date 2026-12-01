/**
 * Edited system prompts. Each agent's own instructions (personality, answer length, rules) can be
 * changed in the app:
 *  - "Try in this browser" keeps the edit here only (localStorage).
 *  - "Save for everyone" commits it to .claude/agents/<agent>.md through /api/agent-prompt; until the
 *    site redeploys, this browser keeps using the edit, then the new default takes over.
 * Skills, the research pack and the knowledge folder are always appended after the instructions.
 */
import { useSyncExternalStore } from "react";
import { getTeamCode } from "./github";
import { services } from "@lib/services";

const KEY = "varia.agent-prompts";
export interface Override {
  body: string;
  /** committed to GitHub (waiting for the redeploy) vs. this browser only */
  shared: boolean;
  at: string;
}
type Map = Record<string, Override>;

function read(): Map {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Map;
  } catch {
    return {};
  }
}
let state: Map = read();
const listeners = new Set<() => void>();
function write(next: Map) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: lasts for this visit */
  }
  listeners.forEach((l) => l());
}
export const useOverrides = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => state);
export const overrideFor = (agent: string): Override | undefined => state[agent];

export function setLocalOverride(agent: string, body: string, shared = false) {
  write({ ...state, [agent]: { body, shared, at: new Date().toISOString() } });
}
export function clearOverride(agent: string) {
  const next = { ...state };
  delete next[agent];
  write(next);
}

const norm = (s: string) => s.replace(/\r\n/g, "\n").trim();

/** The prompt to send: the agent's full generated prompt with its instructions swapped for an edit. */
export function effectivePrompt(agent: string, full: string, defaultBody: string): string {
  const o = state[agent];
  if (!o) return full;
  // A shared edit that the site now ships is no longer an override.
  if (o.shared && norm(o.body) === norm(defaultBody)) {
    clearOverride(agent);
    return full;
  }
  if (!defaultBody || !full.startsWith(defaultBody)) return `${o.body}\n\n${full}`;
  return o.body.trim() + full.slice(defaultBody.length);
}

export const PROMPT_MAX = 40_000;

/** Commit the edit to .claude/agents/<agent>.md (frontmatter kept). */
export async function saveForEveryone(agent: string, body: string): Promise<{ path: string; url: string | null }> {
  if (!services().github) throw new Error("Saving for everyone needs the site's GitHub token. You can still try it in this browser.");
  const res = await fetch("/api/agent-prompt", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ agent, body, code: getTeamCode() || undefined }),
  });
  const data = (await res.json().catch(() => ({}))) as { path?: string; url?: string | null; error?: string; code?: string };
  if (res.status === 401 && data.code === "bad_code") throw new Error("That team code isn't right. Ask the site owner for it.");
  if (!res.ok || !data.path) throw new Error(data.error || `Saving failed (${res.status}).`);
  setLocalOverride(agent, body, true);
  return { path: data.path, url: data.url ?? null };
}
