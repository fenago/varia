/**
 * "Experience it yourself" guides: one PDF per course, built from a real run on varia.cloud
 * by scripts/guides/capture.mjs + build-pdf.mjs (files in public/guides/). Employers, people
 * and figures in the guides are invented for teaching.
 */
export interface Guide {
  slug: string;
  title: string;
  course: string;
  employer: string;
  problem: string;
  worry: string;
  /** The PDF and thumbnail are in public/guides/. */
  ready: boolean;
}

export const GUIDES: Guide[] = [
  {
    slug: "data-analytics",
    title: "Data Analytics",
    course: "Data Analytics Capstone · B.S. Data Analytics",
    employer: "Bayview Health Partners",
    problem: "Audit a hospital readmission dashboard: is the drop real or an artifact of the data?",
    worry: "Students copying from each other",
    ready: false,
  },
  {
    slug: "computer-science",
    title: "Computer Science",
    course: "Data Structures and Software Design · B.S. Applied AI",
    employer: "Coral Ledger Payments",
    problem: "Review a broken API rate limiter: diagnose it, redesign it, plan the tests.",
    worry: "Passing off someone else's answer",
    ready: false,
  },
  {
    slug: "applied-math",
    title: "Applied Mathematics",
    course: "Applied Mathematics for Operations · A.S. Business Intelligence",
    employer: "Biscayne Freight Logistics",
    problem: "Build and interpret a linear program for the cheapest truck mix out of the port.",
    worry: "Passing off someone else's answer",
    ready: false,
  },
  {
    slug: "history",
    title: "History",
    course: "United States History since 1877",
    employer: "Coral Coast Heritage Trust",
    problem: "Argue from primary sources: did the 1926 hurricane end Miami's land boom?",
    worry: "Passing off someone else's answer",
    ready: false,
  },
  {
    slug: "marketing",
    title: "Marketing",
    course: "Marketing Analytics · B.S. Data Analytics",
    employer: "Calle Market Hall",
    problem: "Attribute a food-hall launch campaign across channels and cut the budget 40%.",
    worry: "Students copying from each other",
    ready: false,
  },
];

export const PERSPECTIVES = [
  { who: "Instructor", what: "Load the assignment you already give, check the blueprint, make one version per student, check them, release, grade." },
  { who: "Student", what: "Open a private link to their own version, submit, and keep a signed record of the work." },
  { who: "Employer", what: "Validate the rubric once, verify a student's record in one click, and see candidates who did their kind of work." },
  { who: "College", what: "Monitor every release across courses in the compliance console." },
];
