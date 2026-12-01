/** The expert team as the browser sees it (generated from .claude/agents/ by scripts/build-team.mjs). */
import TEAM_JSON from "./generated/team.json";

export interface AgentInfo {
  name: string;
  persona: string;
  title: string;
  domain: string;
  model: "opus" | "sonnet" | "haiku" | string;
  color: string;
  description: string;
  voice: string;
  style: string;
  skills: string[];
  knowledge: string[];
}

export const TEAM = TEAM_JSON as AgentInfo[];
export const BY_NAME: Record<string, AgentInfo> = Object.fromEntries(TEAM.map((a) => [a.name, a]));
export const NIA = "orchestrator";
export const ORCH = BY_NAME[NIA];
export const SKEPTIC = "red-team-skeptic";
/** Agents the orchestrator never routes to as regular experts in the app. */
export const NOT_ROUTABLE = new Set([NIA, SKEPTIC, "meta-agent", ...TEAM.filter((a) => a.domain === "Project team").map((a) => a.name)]);

export const GROUPS: [string, string[]][] = [
  ["★ Start here", ["Start here"]],
  ["Leadership", ["Leadership"]],
  ["Research & pedagogy", ["Research & pedagogy"]],
  ["Teaching & faculty", ["Teaching & faculty"]],
  ["Business & institution", ["Business & institution"]],
  ["Technology", ["Technical"]],
  ["Quality control & team", ["Quality control & team", "Other"]],
];
/** Simulated perspectives of the real project team; shown in their own switchable group. */
export const PROJECT_GROUP_LABEL = "Project team (simulated)";

export const first = (name: string) => BY_NAME[name]?.persona || name;
