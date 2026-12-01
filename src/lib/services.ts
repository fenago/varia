/**
 * Which services this site provides keys for, read once from /api/status
 * (netlify/edge-functions/status.ts). The keys themselves stay on the server:
 * Claude through /api/anthropic, GitHub through /api/knowledge, Deepgram through
 * /api/speak and /api/transcribe. Visitors don't paste anything.
 *
 * Where there are no edge functions (plain `vite` dev), every flag stays false and
 * the app falls back to the key a user pastes in Settings, or demo mode.
 */
import { create } from "zustand";
import { useSettings } from "@lib/store/settings";

export interface Services {
  loaded: boolean;
  claude: boolean;
  github: boolean;
  deepgram: boolean;
  repo: string;
  /** Add knowledge asks for the team code (KNOWLEDGE_UPLOAD_CODE is set). */
  uploadCode: boolean;
}

export const useServices = create<Services>(() => ({ loaded: false, claude: false, github: false, deepgram: false, repo: "fenago/varia", uploadCode: false }));
export const services = () => useServices.getState();

let started: Promise<void> | null = null;
export function loadServices(): Promise<void> {
  started ??= (async () => {
    try {
      const res = await fetch("/api/status", { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) });
      const type = res.headers.get("content-type") || "";
      if (!res.ok || !type.includes("json")) throw new Error("no status");
      const s = (await res.json()) as Partial<Services>;
      useServices.setState({ loaded: true, claude: !!s.claude, github: !!s.github, deepgram: !!s.deepgram, repo: s.repo || "fenago/varia", uploadCode: !!s.uploadCode });
      useSettings.getState().setServerKey(!!s.claude);
    } catch {
      useServices.setState({ loaded: true });
    }
  })();
  return started;
}
