/**
 * Keys for the Agents tab beyond the Anthropic key (which lives in the main Settings store):
 * a GitHub token for "Add knowledge" and a Deepgram key for voice.
 *
 * Same rule as the Anthropic key: kept only in this browser — localStorage when
 * "remember on this device" is ticked, sessionStorage otherwise — and only ever sent
 * to its own API host (api.github.com, api.deepgram.com). Never bundled, never logged.
 */
import { create } from "zustand";

const LS_KEY = "varia.agent-keys";
const SS_KEY = "varia.agent-keys.session";

export const DEFAULT_REPO = "fenago/varia";
export const DEFAULT_BRANCH = "main";

export interface AgentKeys {
  githubToken: string | null;
  githubRepo: string;
  githubBranch: string;
  deepgramKey: string | null;
  remember: boolean;
}

interface AgentKeysState extends AgentKeys {
  save: (patch: Partial<AgentKeys>) => void;
  forget: (which: "github" | "deepgram") => void;
}

const DEFAULTS: AgentKeys = { githubToken: null, githubRepo: DEFAULT_REPO, githubBranch: DEFAULT_BRANCH, deepgramKey: null, remember: false };

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

function load(): AgentKeys {
  const raw = safe(() => localStorage.getItem(LS_KEY), null) ?? safe(() => sessionStorage.getItem(SS_KEY), null);
  if (!raw) return { ...DEFAULTS };
  const v = safe(() => JSON.parse(raw) as Partial<AgentKeys>, {});
  return {
    githubToken: typeof v.githubToken === "string" && v.githubToken.trim() ? v.githubToken.trim() : null,
    githubRepo: typeof v.githubRepo === "string" && /^[\w.-]+\/[\w.-]+$/.test(v.githubRepo) ? v.githubRepo : DEFAULT_REPO,
    githubBranch: typeof v.githubBranch === "string" && v.githubBranch.trim() ? v.githubBranch.trim() : DEFAULT_BRANCH,
    deepgramKey: typeof v.deepgramKey === "string" && v.deepgramKey.trim() ? v.deepgramKey.trim() : null,
    remember: !!v.remember,
  };
}

function persist(k: AgentKeys) {
  const body = JSON.stringify(k);
  safe(() => localStorage.removeItem(LS_KEY), undefined);
  safe(() => sessionStorage.removeItem(SS_KEY), undefined);
  if (!k.githubToken && !k.deepgramKey && k.githubRepo === DEFAULT_REPO && k.githubBranch === DEFAULT_BRANCH) return;
  if (k.remember) safe(() => localStorage.setItem(LS_KEY, body), undefined);
  else safe(() => sessionStorage.setItem(SS_KEY, body), undefined);
}

export const useAgentKeys = create<AgentKeysState>((set, get) => ({
  ...load(),
  save: (patch) => {
    const { save: _s, forget: _f, ...cur } = get();
    const next: AgentKeys = { ...cur, ...patch };
    next.githubToken = next.githubToken?.trim() || null;
    next.deepgramKey = next.deepgramKey?.trim() || null;
    persist(next);
    set(next);
  },
  forget: (which) => get().save(which === "github" ? { githubToken: null } : { deepgramKey: null }),
}));

export const agentKeys = (): AgentKeys => useAgentKeys.getState();
