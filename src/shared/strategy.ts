/**
 * Content for the Strategy page (/strategy): how Miami Dade College intends to
 * reach each outcome in `outcomes.ts`. Kept as data so wording is reviewed in
 * one place.
 *
 * Every claim here traces to docs/team/context.md, docs/team/people.md,
 * docs/team/decision-log.md, docs/team/varia-app.md, src/shared/about.ts,
 * src/shared/outcomes.ts or paper/paper_final.md. Owners are proposed roles,
 * not assignments recorded in those documents. No dates beyond the ones in
 * outcomes.ts, no numbers beyond the ones in the sources, no employer names.
 */

export interface Lever {
  label: string;
  /** App route that already exists, or null when the lever lives outside the app. */
  to: string | null;
}

export type PhaseKey = "codesign" | "manual" | "tooling" | "share";

export interface OutcomeStrategy {
  /** Matches an `Outcome.id` in outcomes.ts. */
  id: string;
  levers: Lever[];
  owner: string;
  /** The phase in which work on this outcome starts. */
  phase: PhaseKey;
  /** How progress is measured, in the app's own terms where it can be. */
  measure: string;
  /** True when the app itself produces the number today. */
  inApp: boolean;
}

export const THEORY_OF_CHANGE = {
  steps: ["Classroom", "Verified evidence", "Employer trust"],
  line:
    "Students do real work on an employer's problem in class. That work becomes evidence the college can verify. Verified evidence is what earns an employer's trust.",
};

export const PHASES: { key: PhaseKey; n: number; title: string; body: string; source: string }[] = [
  {
    key: "codesign",
    n: 1,
    title: "First employer co-design session",
    body:
      "Employer partners bring a real problem and agree on what good work looks like. The rubric is built with them, so what earns the grade is what earns the job.",
    source: "context.md · Current status; decision log, 2026-05",
  },
  {
    key: "manual",
    n: 2,
    title: "Manual pilot in a live course",
    body:
      "No new technology. The model runs on the LMS the college already has and on faculty time. Goal: prove it works with students and employers, and start the baselines and surveys the outcomes report needs.",
    source: "context.md · Talking points; decision log, 2026-05",
  },
  {
    key: "tooling",
    n: 3,
    title: "Layer in tooling",
    body:
      "Only after the model is proven. The VARIA app already exists as a working prototype: one version per student, integrity checks, signed work samples. Next come Canvas integration, a college-held signing key and outcomes instrumentation.",
    source: "context.md · Technology framework; about.ts · Honest gaps",
  },
  {
    key: "share",
    n: 4,
    title: "Document as replicable assets",
    body:
      "Everything built is documented for the cohort and the field: blueprints, rubrics, task-design patterns. Other institutions swap in their own employers and scenarios. The architecture travels.",
    source: "context.md · Replication loop",
  },
];

export const PHASE_LABEL: Record<PhaseKey, string> = {
  codesign: "Phase 1 · Co-design",
  manual: "Phase 2 · Manual pilot",
  tooling: "Phase 3 · Tooling",
  share: "Phase 4 · Share",
};

/** The roles that own the work, from context.md and people.md. */
export const OWNERS: { role: string; who: string }[] = [
  { role: "Executive sponsor", who: "Antonio Delgado, VP of Innovation and Technology Partnerships" },
  { role: "Lead faculty", who: "Dr. Ernesto Lee, AI faculty; lead faculty member for MDC in the grant" },
  { role: "Faculty development (CIOL)", who: "Amy Crowley-Gonsoulin, Director of Faculty Development; institutional support from CIOL" },
  { role: "Instructional design", who: "Mariah Schuemann, Instructional Designer" },
  { role: "Employer partners", who: "Regional employers in healthcare, finance, logistics, technology, hospitality and the public sector. None is named as a VARIA partner yet." },
];

export const STRATEGIES: OutcomeStrategy[] = [
  // Students
  {
    id: "stu-engagement",
    levers: [
      { label: "Employer challenges", to: "/employer" },
      { label: "One version per student", to: "/generate" },
    ],
    owner: "Lead faculty and course faculty",
    phase: "manual",
    measure: "LMS interaction and time-on-task against a baseline. The app does not collect engagement data today.",
    inApp: false,
  },
  {
    id: "stu-satisfaction",
    levers: [{ label: "Student task page", to: "/task" }],
    owner: "Instructional design",
    phase: "manual",
    measure: "Learner satisfaction survey run in the course. Not collected by the app.",
    inApp: false,
  },
  {
    id: "stu-mastery",
    levers: [
      { label: "Rubric grading", to: "/grade" },
      { label: "Release and roster", to: "/roster" },
    ],
    owner: "Lead faculty and course faculty",
    phase: "manual",
    measure: "Share of students at mastery on the employer-built rubric, from the scores on Grade and Roster. Needs a baseline.",
    inApp: true,
  },
  {
    id: "stu-credentials",
    levers: [
      { label: "Evidence record", to: "/evidence" },
      { label: "Credential", to: "/credential" },
      { label: "Portfolio", to: "/portfolio" },
    ],
    owner: "Lead faculty",
    phase: "tooling",
    measure: "Count of evidence records issued (Employer page, Evidence records table). Each can export as an Open Badges 3.0 credential.",
    inApp: true,
  },
  {
    id: "stu-authentic",
    levers: [{ label: "Employer challenges", to: "/employer" }],
    owner: "Instructional design",
    phase: "manual",
    measure: "“Not a test” rate from the student survey. Not collected by the app.",
    inApp: false,
  },
  {
    id: "stu-efficacy",
    levers: [{ label: "Portfolio the student controls", to: "/portfolio" }],
    owner: "Instructional design",
    phase: "manual",
    measure: "Self-efficacy scale in the student survey. Not collected by the app.",
    inApp: false,
  },
  // Faculty
  {
    id: "fac-trained",
    levers: [
      { label: "Getting started", to: "/start" },
      { label: "Expert team", to: "/agents" },
    ],
    owner: "Faculty development (CIOL)",
    phase: "share",
    measure: "Number of faculty trained, from faculty development records. Not collected by the app.",
    inApp: false,
  },
  {
    id: "fac-process",
    levers: [{ label: "Blueprint and rubric", to: "/blueprint" }],
    owner: "Lead faculty and instructional design",
    phase: "codesign",
    measure: "Share of rubric points on process criteria (reasoning, evidence, decisions), read from each blueprint.",
    inApp: true,
  },
  {
    id: "fac-rubric",
    levers: [
      { label: "Employer review package", to: "/review" },
      { label: "Employer validation", to: "/employer" },
    ],
    owner: "Lead faculty with cohort partners",
    phase: "share",
    measure: "Validation records per blueprint on the Employer page; cross-institution validation reported to the cohort.",
    inApp: true,
  },
  {
    id: "fac-tasks",
    levers: [
      { label: "Load an assignment", to: "/import" },
      { label: "Blueprint", to: "/blueprint" },
    ],
    owner: "Instructional design",
    phase: "manual",
    measure: "Task-design pattern written up and checked by employer validation.",
    inApp: false,
  },
  {
    id: "fac-judgment",
    levers: [{ label: "Blueprint and rubric", to: "/blueprint" }],
    owner: "Faculty development (CIOL)",
    phase: "manual",
    measure: "AI-judgment practice documented from the manual pilot. Not collected by the app.",
    inApp: false,
  },
  // Institution
  {
    id: "inst-persistence",
    levers: [],
    owner: "Executive sponsor",
    phase: "manual",
    measure: "Retention and completion rates from college records, against a baseline. Not collected by the app.",
    inApp: false,
  },
  {
    id: "inst-correlation",
    levers: [],
    owner: "Executive sponsor with lead faculty",
    phase: "tooling",
    measure: "Correlation between engagement and persistence. Needs both series above first.",
    inApp: false,
  },
  {
    id: "inst-adoption",
    levers: [
      { label: "Review package (download)", to: "/employer" },
      { label: "Grant outcomes report", to: "/outcomes" },
    ],
    owner: "Executive sponsor",
    phase: "share",
    measure: "Number of institutions using the shared blueprints and framework, reported through the cohort.",
    inApp: false,
  },
  {
    id: "inst-growth",
    levers: [{ label: "Rubric grading", to: "/grade" }],
    owner: "Lead faculty",
    phase: "manual",
    measure: "Rubric scores against a baseline set in the manual pilot.",
    inApp: false,
  },
  {
    id: "inst-reputation",
    levers: [
      { label: "Talent view", to: "/talent" },
      { label: "Verify a record", to: "/verify" },
    ],
    owner: "Executive sponsor",
    phase: "tooling",
    measure: "Employer endorsements and record verifications logged in the app; recruitment signal from college records.",
    inApp: false,
  },
  {
    id: "inst-faculty-time",
    levers: [
      { label: "One rubric for every version", to: "/grade" },
      { label: "AI pre-score as a suggestion", to: "/grade" },
    ],
    owner: "Faculty development (CIOL)",
    phase: "tooling",
    measure: "Faculty time on grading before and after, from faculty logs. Not collected by the app.",
    inApp: false,
  },
  // Employers
  {
    id: "emp-validated",
    levers: [
      { label: "Employer review", to: "/review" },
      { label: "Employer validation", to: "/employer" },
    ],
    owner: "Lead faculty with employer partners",
    phase: "codesign",
    measure: "Validated blueprints ÷ all blueprints, shown on the Employer page and the compliance console. Goal 75%.",
    inApp: true,
  },
  {
    id: "emp-indicators",
    levers: [
      { label: "Verify a record", to: "/verify" },
      { label: "Talent view", to: "/talent" },
    ],
    owner: "Executive sponsor with employer partners",
    phase: "tooling",
    measure: "Partners who declare they accept evidence records ÷ all partners, plus observed verification events. Goal 50%.",
    inApp: true,
  },
  {
    id: "emp-satisfaction",
    levers: [{ label: "Five-question survey in the review", to: "/review" }],
    owner: "Lead faculty",
    phase: "codesign",
    measure: "Mean of the five-question employer survey (1–5, with n), on the Employer page and the console.",
    inApp: true,
  },
  {
    id: "emp-ramp",
    levers: [{ label: "Log an outcome in the talent view", to: "/talent" }],
    owner: "Employer partners",
    phase: "tooling",
    measure: "Onboarding hours logged by the employer with a “ramped” outcome.",
    inApp: true,
  },
  {
    id: "emp-employment",
    levers: [
      { label: "Talent view", to: "/talent" },
      { label: "Portfolio", to: "/portfolio" },
    ],
    owner: "Employer partners",
    phase: "tooling",
    measure: "Interviewed, offered and hired outcomes logged by employers or students. Salary and promotion are not collected by the app.",
    inApp: true,
  },
  {
    id: "emp-retention",
    levers: [],
    owner: "Employer partners",
    phase: "share",
    measure: "Retention and internal mobility from employer follow-up. Not collected by the app; long horizon.",
    inApp: false,
  },
];

export const PARTNER_NEEDS: { who: string; asks: string[] }[] = [
  {
    who: "Employer partners",
    asks: [
      "One real problem from your work, brought to a co-design session.",
      "Validate the rubric once: does it reflect what you hire or promote for?",
      "Answer a five-question survey when you validate.",
      "Read and endorse the work samples that match your problem, and log what happens next.",
    ],
  },
  {
    who: "Faculty",
    asks: [
      "A course with employer connections.",
      "The assignment you already give.",
      "Time in the manual pilot, on the LMS you already use.",
    ],
  },
  {
    who: "Faculty development (CIOL) and instructional design",
    asks: [
      "Training for faculty, toward the grant goal of 100+ trained.",
      "Student surveys: satisfaction, “not a test”, self-efficacy.",
      "Write up the task-design pattern so the cohort can reuse it.",
    ],
  },
  {
    who: "Executive sponsor",
    asks: [
      "Decide the open structural items: a college-held signing key, a public verify page and a durable record store.",
      "Canvas administrator approval when the LMS integration is ready.",
      "Access to retention and completion data for the baseline.",
    ],
  },
];

export const RISKS: { risk: string; mitigation: string; source: string }[] = [
  {
    risk: "Rubric stability (P3) is not yet measured.",
    mitigation:
      "The app shows P3 as an advisory proxy and never gates release on it. The full protocol (variant-specific model answers, blind rubric application, a human expert panel) is pre-registered for the follow-up.",
    source: "paper §7",
  },
  {
    risk: "Copy-resistance has not been tested in a classroom.",
    mitigation:
      "We do not claim it. A randomised classroom study is under design. The manual pilot gathers first observations.",
    source: "paper §7",
  },
  {
    risk: "The paper's pilot was small: one generation draw, 10 versions per cell.",
    mitigation:
      "The app checks every set it makes on its own numbers before release. Runs at 35 and 100 versions are pre-registered.",
    source: "paper §7; varia-app.md",
  },
  {
    risk: "Diversity is measured on words, not meaning.",
    mitigation:
      "The app also checks the most-similar pair. The paper's embedding check found no copy-in-different-words evasion on a sample; full-set checks are in the follow-up.",
    source: "paper §5, §7",
  },
  {
    risk: "The pilot's judge shared a model family with one generator.",
    mitigation: "The follow-up uses a cross-family judge panel and blinded human experts.",
    source: "paper §7",
  },
  {
    risk: "No employer partner is named yet.",
    mitigation:
      "The employer outcomes depend on recruiting partners. The first co-design session is the first step of the plan.",
    source: "people.md; context.md",
  },
  {
    risk: "Engagement, time on task and persistence are not collected by the app.",
    mitigation: "These come from the LMS and college records, with baselines set in the manual pilot.",
    source: "about.ts · Honest gaps",
  },
  {
    risk: "Credentials are signed with a demonstration key; records live in the browser.",
    mitigation:
      "A college-held key, a public college-hosted verify page and a durable record store are the open structural decision.",
    source: "about.ts · Honest gaps",
  },
  {
    risk: "Canvas integration is not built.",
    mitigation:
      "Students receive tasks through Canvas today, by download or per-student link. An LTI 1.3 integration needs a server and a decision first.",
    source: "about.ts · Honest gaps; integrating-with-canvas-lti",
  },
];
