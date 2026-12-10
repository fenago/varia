/**
 * The VARIA effectiveness instrument: one module per audience, shown at the moment that audience
 * finishes the work it measures. Responses are collected on the college's survey platform (never
 * stored by VARIA); VARIA only links there with an ID, never a name.
 *
 * Links are site-wide build settings (Netlify environment variables), because students and
 * employers answer in their own browsers:
 *   VITE_SURVEY_A, VITE_SURVEY_B1, VITE_SURVEY_B2, VITE_SURVEY_B3
 * Each is a URL; "{id}" in it is replaced by the respondent's VARIA ID (else ?vid= is appended).
 * Full item wording, sources and validation plan: the "VARIA effectiveness instrument" document.
 */

export type ModuleId = "A" | "B1" | "B2" | "B3";

export interface SurveyScale {
  label: string;
  source: string;
  response: string;
  items: string[];
}

export interface SurveyModule {
  id: ModuleId;
  title: string;
  audience: string;
  when: string;
  minutes: number;
  questions: string;
  /** Shown to faculty-facing audiences even before a link is set (as a preview). */
  facultyFacing: boolean;
  scales: SurveyScale[];
}

const SUS: SurveyScale = {
  label: "Usability (System Usability Scale)",
  source: "Brooke (1996)",
  response: "1 = strongly disagree to 5 = strongly agree",
  items: [
    "I think that I would like to use this system frequently.",
    "I found the system unnecessarily complex.",
    "I thought the system was easy to use.",
    "I think that I would need the support of a technical person to be able to use this system.",
    "I found the various functions in this system were well integrated.",
    "I thought there was too much inconsistency in this system.",
    "I would imagine that most people would learn to use this system very quickly.",
    "I found the system very cumbersome to use.",
    "I felt very confident using the system.",
    "I needed to learn a lot of things before I could get going with this system.",
  ],
};

const USEFUL: SurveyScale = {
  label: "Perceived usefulness",
  source: "Davis (1989), adapted",
  response: "1 = strongly disagree to 7 = strongly agree",
  items: [
    "Using this tool would enable me to accomplish my work more quickly.",
    "Using this tool would improve my performance in my work.",
    "Using this tool would increase my productivity.",
    "Using this tool would enhance my effectiveness in my work.",
    "Using this tool would make it easier to do my work.",
    "I would find this tool useful in my work.",
  ],
};

const TRUST: SurveyScale = {
  label: "Trust in the output",
  source: "Jian, Bisantz and Drury (2000); items 1 to 5 reverse-scored",
  response: "1 = not at all to 7 = extremely",
  items: [
    "The system is deceptive.",
    "The system behaves in an underhanded manner.",
    "I am suspicious of the system's intent, action, or outputs.",
    "I am wary of the system.",
    "The system's actions will have a harmful or injurious outcome.",
    "I am confident in the system.",
    "The system provides security.",
    "The system has integrity.",
    "The system is dependable.",
    "The system is reliable.",
    "I can trust the system.",
    "I am familiar with the system.",
  ],
};

export const SURVEY_MODULES: SurveyModule[] = [
  {
    id: "A",
    title: "Skill extraction and course mapping",
    audience: "Faculty, program leads and advisors who map a job posting to courses",
    when: "Right after the first skill map and course search; again after 60 days",
    minutes: 10,
    questions: "Accuracy and usefulness of the skill evidence",
    facultyFacing: true,
    scales: [
      SUS,
      USEFUL,
      TRUST,
      {
        label: "Time and use",
        source: "New items",
        response: "Number; select all that apply",
        items: [
          "Roughly how many hours would it have taken you to map this posting to your courses by hand?",
          "Have you used this output for: a course or program review; a curriculum committee; advising a student; an employer conversation; an assessment design; none yet?",
        ],
      },
    ],
  },
  {
    id: "B1",
    title: "Authentic assessment: faculty",
    audience: "Faculty who make and grade versions",
    when: "Before the term (baseline) and after grading",
    minutes: 12,
    questions: "RQ1 process evidence, RQ2 AI integration",
    facultyFacing: true,
    scales: [
      SUS,
      TRUST,
      {
        label: "Version equivalence and evidence quality",
        source: "New items (validate before publishing)",
        response: "1 = strongly disagree to 7 = strongly agree",
        items: [
          "The versions my students received tested the same skills.",
          "The versions were about equally difficult.",
          "The same rubric could be applied fairly to every version.",
          "Grading this task told me more about what each student can do than my usual assessment does.",
          "Student work on this task showed differences in skill level that my usual assessment would have missed.",
          "Students' process (drafts, decisions, AI use) was visible enough to grade.",
          "I was confident that the work I graded was the student's own reasoning.",
          "I would use this kind of task again in this course.",
        ],
      },
      {
        label: "Workload (NASA-TLX, raw)",
        source: "Hart and Staveland (1988)",
        response: "0 to 100 in steps of 5",
        items: ["Mental demand", "Physical demand", "Temporal demand", "Performance (0 = perfect, 100 = failure)", "Effort", "Frustration"],
      },
    ],
  },
  {
    id: "B2",
    title: "Authentic assessment: students",
    audience: "Students in VARIA sections and in comparison sections",
    when: "Short self-efficacy check before the task; the rest right after it",
    minutes: 10,
    questions: "RQ1, RQ2, RQ4; Axim's learner satisfaction, self-efficacy and \"not a test\" outcomes",
    facultyFacing: false,
    scales: [
      {
        label: "Task self-efficacy, before and after",
        source: "Bandura (2006) guide; one can-do item per rubric skill",
        response: "0 (cannot do at all) to 100 (highly certain can do)",
        items: ["One item per skill in the task's rubric, e.g. \"Write a SQL query that summarizes data by group.\""],
      },
      {
        label: "Satisfaction with the assessment experience",
        source: "New items, aligned with Axim's required learner satisfaction outcome",
        response: "1 = strongly disagree to 7 = strongly agree",
        items: [
          "Overall, I was satisfied with this assessment.",
          "This assessment was a good use of my time.",
          "I would like more of my courses to assess me this way.",
          "I would recommend a course that uses this kind of assessment to a friend.",
        ],
      },
      {
        label: "Perceived authenticity",
        source: "Built on Gulikers, Bastiaens and Kirschner (2004); adapted",
        response: "1 = strongly disagree to 5 = strongly agree",
        items: [
          "This task looked like work people do in this job.",
          "The problem in this task was one a real employer would care about.",
          "I had the kinds of tools and information I would have at work.",
          "The time I had was realistic for this kind of work.",
          "The task asked me to work and communicate the way people do in this job.",
          "I was writing for a realistic audience, such as a manager or a client.",
          "What I produced is something a workplace would actually use.",
          "I could show this work to an employer as evidence of what I can do.",
          "The rubric reflected what matters in the job.",
          "I knew before I started what good work would look like.",
        ],
      },
      {
        label: "Fairness",
        source: "Colquitt (2001), adapted; version items are new",
        response: "1 = to a very small extent to 5 = to a very large extent; version items 1 to 7 agreement",
        items: [
          "Have these procedures been applied consistently?",
          "Have these procedures been free of bias?",
          "Have these procedures been based on accurate information?",
          "Have you been able to appeal the outcome of these procedures?",
          "Have these procedures upheld ethical and moral standards?",
          "My version was about as difficult as other students' versions. (VARIA section)",
          "Getting a different version from my classmates was fair. (VARIA section)",
        ],
      },
      {
        label: "AI use and experience",
        source: "New items",
        response: "Yes / No / Not allowed; select all; 1 to 7 agreement; hours",
        items: [
          "Did you use an AI tool during this task?",
          "What did you use it for?",
          "I could tell when the AI's output was wrong.",
          "This felt more like real work than a test.",
          "About how many hours did you spend on this task?",
        ],
      },
    ],
  },
  {
    id: "B3",
    title: "Authentic assessment: employers",
    audience: "Employer partners who validate a task or review work samples",
    when: "At sign-off, and after reviewing work samples",
    minutes: 10,
    questions: "RQ3 employer confidence; Axim's employer satisfaction and adoption outcomes",
    facultyFacing: false,
    scales: [
      {
        label: "Confidence in the evidence",
        source: "New items (validate before publishing)",
        response: "1 = strongly disagree to 7 = strongly agree",
        items: [
          "This work sample shows what the candidate can actually do on the job.",
          "I could judge the candidate's skill level from this work sample.",
          "The rubric scores match how I would rate the work.",
          "I trust that the work is the candidate's own.",
          "I would accept this work sample in place of one of our own screening steps.",
          "This evidence is more useful to me than a transcript or a grade.",
        ],
      },
      TRUST,
      {
        label: "Hiring-confidence experiment",
        source: "Randomized profiles with and without a VARIA work sample",
        response: "0 to 100; checklist",
        items: [
          "How likely would you be to interview this candidate?",
          "How confident are you in that judgment?",
          "Which skills do you believe this candidate has?",
        ],
      },
    ],
  },
];

const ENV: Record<ModuleId, string | undefined> = {
  A: import.meta.env.VITE_SURVEY_A,
  B1: import.meta.env.VITE_SURVEY_B1,
  B2: import.meta.env.VITE_SURVEY_B2,
  B3: import.meta.env.VITE_SURVEY_B3,
};

export function surveyModule(id: ModuleId): SurveyModule {
  return SURVEY_MODULES.find((m) => m.id === id)!;
}

/** The college survey link for a module with the respondent's VARIA ID filled in, or null when not set. */
export function surveyUrl(id: ModuleId, respondentId: string, links: Partial<Record<ModuleId, string | undefined>> = ENV): string | null {
  const raw = links[id]?.trim();
  if (!raw || !/^https:\/\//i.test(raw)) return null;
  const vid = encodeURIComponent(respondentId);
  if (raw.includes("{id}")) return raw.split("{id}").join(vid);
  return `${raw}${raw.includes("?") ? "&" : "?"}vid=${vid}`;
}

/** A stable, anonymous respondent ID for this browser ("R-" + 10 hex), used when no learner ID applies. */
export function respondentId(): string {
  const KEY = "varia.survey.rid";
  try {
    const have = localStorage.getItem(KEY);
    if (have) return have;
    const bytes = crypto.getRandomValues(new Uint8Array(5));
    const id = "R-" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return "R-anonymous";
  }
}

const DISMISS = "varia.survey.dismissed";
export function isDismissed(id: ModuleId): boolean {
  try {
    return (JSON.parse(localStorage.getItem(DISMISS) || "{}") as Record<string, boolean>)[id] === true;
  } catch {
    return false;
  }
}
export function dismiss(id: ModuleId): void {
  try {
    const m = JSON.parse(localStorage.getItem(DISMISS) || "{}") as Record<string, boolean>;
    m[id] = true;
    localStorage.setItem(DISMISS, JSON.stringify(m));
  } catch {
    /* private mode: the prompt just shows again */
  }
}
