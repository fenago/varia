/** "Skills to courses" (/jobs): the data the page keeps. Plain data, JSON-safe, persisted. */

/** What the skills are read from. */
export type SourceKind = "job" | "exam" | "problem";

export type SkillKind = "technical" | "professional" | "credential";

export interface JobSkill {
  id: string;
  name: string;
  /** Plain description: what doing this looks like on the job */
  description: string;
  kind: SkillKind;
  required: boolean;
  /** required: the job requires it / the test or problem assesses it directly; false: preferred / supporting */
  /** The words in the source that show the skill is needed ("" when the user added it) */
  quote: string;
  /** LearnGraph layer (optional: absent on skills the user added or older saved results) */
  /** Bloom's revised taxonomy level, 1 Remember … 6 Create */
  bloom?: number;
  /** Ids of skills in this list to learn first */
  prereqs?: string[];
  /** A threshold concept: once grasped, it opens up the rest of the area (Meyer & Land) */
  threshold?: boolean;
  /** An authentic way to see the skill: a short job-like task */
  showIt?: string;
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
  /** Programs, degrees or certificates the search named; left out because they aren't single courses (optional: older saved results lack it) */
  notCourses?: string[];
  notes: string;
  searchedAt: string;
  college: College;
  /** Skills whose courses came from saved results instead of a new search (optional) */
  reused?: { skills: string[]; oldest: string };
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
  sourceKind: SourceKind;
  /** The colleges to search (1–MAX_COLLEGES) */
  colleges: College[];
  /** Domain of the college whose detail is shown on the results step */
  activeCollege: string;
  /** The source text (job posting, test or problem) */
  jobText: string;
  jobTitle: string;
  employer: string;
  skills: JobSkill[];
  /** One entry per college searched, in the order of `colleges` */
  findings: Findings[];
  draft: DraftCourse | null;
}
