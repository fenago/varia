/** "Match a job to courses" (/jobs): the data the page keeps. Plain data, JSON-safe, persisted. */

export type SkillKind = "technical" | "professional" | "credential";

export interface JobSkill {
  id: string;
  name: string;
  /** Plain description: what doing this looks like on the job */
  description: string;
  kind: SkillKind;
  required: boolean;
  /** The words in the posting that show the job needs it ("" when the user added it) */
  quote: string;
}

export interface CourseOutcome {
  id: string;
  text: string;
}

export interface FoundCourse {
  id: string;
  /** Course prefix and number as printed on the college's pages, e.g. "CTS 2437" */
  code: string;
  title: string;
  description: string;
  outcomes: CourseOutcome[];
  /** False when the pages searched didn't show learning outcomes or competencies */
  outcomesFound: boolean;
  /** Only URLs that came back from the web search / fetch results */
  sources: { url: string; title: string }[];
  /** The course code appears in page text we actually received (fetched page, cited text or a result title) */
  codeSeenInSource: boolean;
  note: string;
}

export type MatchLevel = "strong" | "partial";
export type CoverageLevel = MatchLevel | "none";

export interface SkillMatch {
  skillId: string;
  courseId: string;
  level: MatchLevel;
  /** The outcome (or catalog wording) that covers the skill */
  evidence: string;
  why: string;
}

export interface Findings {
  courses: FoundCourse[];
  matches: SkillMatch[];
  /** What was searched, in order ("SQL database course", …) */
  searches: string[];
  /** Courses Claude named that were dropped because no search result backed them */
  dropped: string[];
  notes: string;
  searchedAt: string;
  college: College;
}

export interface DraftOutcome {
  text: string;
  /** Skill ids this outcome serves */
  skillIds: string[];
}

export interface DraftCourse {
  title: string;
  kind: "course" | "module";
  description: string;
  outcomes: DraftOutcome[];
  assessment: { title: string; description: string };
  rationale: string;
  /** The gap skills it was drafted for */
  forSkillIds: string[];
  draftedAt: string;
}

export interface College {
  name: string;
  /** Bare host, e.g. "mdc.edu" */
  domain: string;
}

export type JobStep = "job" | "skills" | "results";

export interface JobMatchState {
  step: JobStep;
  college: College;
  jobText: string;
  jobTitle: string;
  employer: string;
  skills: JobSkill[];
  findings: Findings | null;
  draft: DraftCourse | null;
}
