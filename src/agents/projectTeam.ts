/**
 * Project-team twins: simulated perspectives of the real VARIA project team (MDC, Common Group,
 * Axim Collaborative), built from public professional sources. Shown by default; when switched on,
 * the people ticked here join Marisol's team runs after her own expert picks, and each can be
 * asked directly. Remembered in this browser.
 */
import { create } from "zustand";
import { TEAM } from "./team";

export const PROJECT_DOMAIN = "Project team";
export const PROJECT_TEAM = TEAM.filter((a) => a.domain === PROJECT_DOMAIN);
export const isTwinOfTeam = (name: string) => PROJECT_TEAM.some((a) => a.name === name);
export const MAX_TWINS_PER_RUN = 4;

const KEY = "varia.project-team";
interface ProjectTeamState {
  enabled: boolean;
  selected: string[];
  setEnabled: (on: boolean) => void;
  toggle: (name: string) => void;
}
function load(): { enabled: boolean; selected: string[] } {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}") as { enabled?: boolean; selected?: string[] };
    return { enabled: v.enabled ?? true, selected: (v.selected || []).filter(isTwinOfTeam) };
  } catch {
    return { enabled: true, selected: [] };
  }
}
function save(s: { enabled: boolean; selected: string[] }) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}
export const useProjectTeam = create<ProjectTeamState>((set, get) => ({
  ...load(),
  setEnabled: (enabled) => {
    set({ enabled });
    save({ enabled, selected: get().selected });
  },
  toggle: (name) => {
    const cur = get().selected;
    const selected = cur.includes(name) ? cur.filter((n) => n !== name) : [...cur, name].slice(-MAX_TWINS_PER_RUN);
    set({ selected });
    save({ enabled: get().enabled, selected });
  },
}));

/** The twins to add to a team run right now (none unless switched on). */
export function twinsForRun(): string[] {
  const s = useProjectTeam.getState();
  return s.enabled ? s.selected.filter(isTwinOfTeam).slice(0, MAX_TWINS_PER_RUN) : [];
}

export const twinBrief = (name: string) =>
  `Give your simulated perspective on this question as ${TEAM.find((a) => a.name === name)?.title ?? "a member of the project team"}: what you would care about, the questions you would ask and any concerns, in about 200 words. Start with the one-line simulated-perspective notice.`;
