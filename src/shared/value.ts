/**
 * Content for the Value page (/value): why VARIA matters to the college (CIOL)
 * and to employers. Kept as data so wording is reviewed in one place.
 *
 * Sources: src/shared/about.ts, src/shared/outcomes.ts, docs/team/context.md,
 * docs/team/varia-app.md, docs/team/decision-log.md, paper/paper_final.md, and
 * the skills managing-the-product-roadmap and integrating-with-canvas-lti.
 * Planned or pre-registered work is labelled as such.
 */

export interface LinkedPoint {
  title: string;
  body: string;
  link?: { label: string; to: string };
}

export const COLLEGE = {
  why: [
    {
      title: "Integrity without surveillance.",
      body: "Every student gets their own version of the task, checked to be equivalent. A classmate's answer does not fit your version, so integrity does not rest on proctoring or AI detection. Whether this deters copying in a real classroom is not yet tested; a classroom study is under design.",
    },
    {
      title: "Career-connected assessment.",
      body: "Employers supply the problem, the stakeholders and the scenarios. Students do the kind of work they will do in their first weeks on the job.",
    },
    {
      title: "Evidence employers can verify.",
      body: "Each graded piece of work can become a signed record that an employer checks at a verify page.",
      link: { label: "Verify a record", to: "/verify" },
    },
    {
      title: "Aligned with the AI Assessment Grant.",
      body: "The grant asks for dynamic, career-connected assessments and greater employer confidence in credentials. VARIA is built for exactly that, and its numbers feed the grant outcomes report.",
      link: { label: "Grant outcomes report", to: "/outcomes" },
    },
  ] as LinkedPoint[],
  scale: [
    {
      title: "One blueprint, a version per student.",
      body: "The competency, the rubric and the model answer are set once. VARIA writes a different-looking version for every student from that blueprint.",
    },
    {
      title: "Faculty start from what they already give.",
      body: "Upload the existing assignment. VARIA pulls out the blueprint for the instructor to check.",
      link: { label: "Load an assignment", to: "/import" },
    },
    {
      title: "Replicable for the cohort.",
      body: "Another institution adopts the blueprint, swaps in its own employers and scenarios, and runs it through the same process.",
    },
    {
      title: "Costs are per run, in API calls.",
      body: "The Generate page estimates the cost before each run. For scale: the paper's pilot made 600 versions for about US$10 in total.",
      link: { label: "Make the versions", to: "/generate" },
    },
  ] as LinkedPoint[],
  monitor: [
    { title: "Integrity report per run", body: "Four checks on every set: versions look different, measure the same skill, share one rubric, are equally hard to read.", link: { label: "Integrity report", to: "/report" } },
    { title: "Release gates", body: "A set releases only when P1, P2 and P4 each pass. P3 is advisory. Failing versions are named and can be regenerated.", link: { label: "Integrity report", to: "/report" } },
    { title: "Audit trail", body: "Releasing over a threshold needs a written reason, and it is logged. Threshold changes create a new version and never re-score released sets.", link: { label: "Compliance console", to: "/console" } },
    { title: "Compliance console", body: "Every released set across the institution, with flagged and awaiting-sign-off filters.", link: { label: "Compliance console", to: "/console" } },
    { title: "Employer validation status", body: "Which blueprints employers have validated, with reviewer and date, and the satisfaction survey.", link: { label: "Employer validation", to: "/employer" } },
    { title: "Grant outcomes report", body: "Every metric the pilot reports on, with a Pending slot until data arrives.", link: { label: "Grant outcomes report", to: "/outcomes" } },
  ] as LinkedPoint[],
  roadmap: [
    { group: "Pre-registered research follow-up (paper §7)", items: [
      "Rubric stability (P3) measured in full, with a human expert panel.",
      "Cross-family judging: Anthropic, OpenAI and Google judges, median score.",
      "A randomised classroom study of copy-resistance (under design).",
      "Larger sets: 35 and 100 versions, multiple runs.",
    ] },
    { group: "Product (planned, in order)", items: [
      "Canvas: export and per-student links now; an LTI 1.3 integration later, which needs a server and a decision first.",
      "A college-held signing key, a public college-hosted verify page and a durable record store (open decision).",
      "Outcomes instrumentation: engagement, time on task, persistence.",
    ] },
    { group: "People", items: [
      "Faculty development, toward the grant goal of 100+ faculty trained.",
      "The manual pilot in a live course comes first, before new tooling (decision log, 2026-05).",
    ] },
  ],
  steps: [
    { n: 1, label: "Load the assignment you already give", to: "/import" },
    { n: 2, label: "Check what we found", to: "/blueprint" },
    { n: 3, label: "Make the versions", to: "/generate" },
    { n: 4, label: "Check the versions", to: "/report" },
    { n: 5, label: "Release to students", to: "/roster" },
    { n: 6, label: "Grade the work", to: "/grade" },
  ],
};

export const EMPLOYERS = {
  why: [
    {
      title: "You shape the problem.",
      body: "Bring a real problem from your work. You co-design it with faculty and validate the rubric once. Every student's version inherits that validation.",
      link: { label: "Employer validation", to: "/employer" },
    },
    {
      title: "You get work samples you can verify.",
      body: "Each graded, validated piece of work can be issued as a signed Open Badges 3.0 credential. Anyone can check it at a verify page.",
      link: { label: "Verify a record", to: "/verify" },
    },
    {
      title: "You see candidates who did your kind of work.",
      body: "The talent view lists students whose work matches your problem, with rubric scores. You can read the work, endorse it and log what happens next.",
      link: { label: "Talent view", to: "/talent" },
    },
  ] as LinkedPoint[],
  honestNote:
    "In this prototype the signing key is a demonstration key and records live in the browser. A college-held key and a public verify page are planned.",
  compare: {
    head: ["", "Internship", "VARIA"],
    rows: [
      ["Reach", "A handful of interns", "Every student in a course"],
      ["Your time", "Weeks of supervision", "A co-design session and one rubric validation"],
      ["Evidence", "A reference letter", "A verified, rubric-scored work sample on your own problem"],
      ["Timing", "You learn about the person after you take the hiring risk", "You see the work before you decide"],
      ["Fairness", "Some students get the internship", "Every student gets an equivalent task"],
    ],
    note: "VARIA complements internships. It does not replace them.",
  },
  links: [
    { label: "Validate an assessment", to: "/review" },
    { label: "Employer validation", to: "/employer" },
    { label: "Talent view", to: "/talent" },
    { label: "Verify a record", to: "/verify" },
  ],
};

export const BRIDGE = {
  line: "VARIA is the bridge that closes the gap between the classroom and the workplace.",
  steps: [
    { who: "Employer", what: "brings a real problem" },
    { who: "Every student", what: "solves their own version" },
    { who: "Verified evidence", what: "flows back to the employer" },
  ],
};
