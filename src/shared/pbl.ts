/**
 * Content for the Project-based learning page (/pbl): how employer-sponsored
 * project-based learning (as practised at Worcester Polytechnic Institute)
 * fits VARIA. Kept as data so wording is reviewed in one place.
 *
 * Every fact about WPI or about project-based learning outcomes carries the
 * id of a source in SOURCES, and the page prints those as numbered citations.
 * Facts were checked against the linked pages on 2026-12-01. Miami Dade
 * College and WPI have no partnership; WPI is cited only as a public example.
 * The worked example is fictional and is labelled as such on the page.
 */

/** A sentence plus the ids of the sources that support it. */
export interface Cited {
  text: string;
  sources?: string[];
}

export interface Source {
  id: string;
  /** Author / publisher, title, year, in plain citation form. */
  cite: string;
  url: string;
}

export const SOURCES: Source[] = [
  {
    id: "wpi-plan50",
    cite: "WPI Journal. “The WPI Plan Turns 50.” Worcester Polytechnic Institute, 2020.",
    url: "https://wp.wpi.edu/journal/articles/the-wpi-plan-turns-50/",
  },
  {
    id: "wpi-glossary",
    cite: "Worcester Polytechnic Institute. “Glossary” (WPI Plan, IQP, Center for Project-Based Learning).",
    url: "https://www.wpi.edu/glossary",
  },
  {
    id: "wpi-gps",
    cite: "Worcester Polytechnic Institute. “Great Problems Seminar.”",
    url: "https://www.wpi.edu/project-based-learning/project-based-education/great-problems-seminar",
  },
  {
    id: "wpi-iqp",
    cite: "Worcester Polytechnic Institute. “Interactive Qualifying Project.”",
    url: "https://www.wpi.edu/project-based-learning/project-based-education/interactive-qualifying-project",
  },
  {
    id: "wpi-mqp",
    cite: "Worcester Polytechnic Institute. “Major Qualifying Project.”",
    url: "https://www.wpi.edu/project-based-learning/project-based-education/major-qualifying-project",
  },
  {
    id: "wpi-gpp",
    cite: "Worcester Polytechnic Institute. “Global Projects Program” (figures for the 2025–26 academic year).",
    url: "https://www.wpi.edu/project-based-learning/project-based-education/global-project-program",
  },
  {
    id: "wpi-sponsor",
    cite: "WPI Office of Corporate Partnerships. “Sponsor a Student Project.”",
    url: "https://www.wpi.edu/offices/external-relations/corporate-relations/employers-partners/sponsor-student-project",
  },
  {
    id: "wpi-ipbl10",
    cite: "WPI News. “Lots to Celebrate as Institute on Project-Based Learning Turns 10.” April 2024.",
    url: "https://www.wpi.edu/news/lots-celebrate-institute-project-based-learning-turns-10",
  },
  {
    id: "wpi-ipbl",
    cite: "WPI Center for Project-Based Learning. “Institute on Project-Based Learning.”",
    url: "https://wp.wpi.edu/projectbasedlearning/offerings/institute-on-pbl/",
  },
  {
    id: "wpi-alumni2024",
    cite: "WPI News. “WPI Alumni Survey Confirms Value of Project-Based Learning in Higher Education.” 2024.",
    url: "https://www.wpi.edu/news/wpi-alumni-survey-confirms-value-project-based-learning-higher-education",
  },
  {
    id: "asee2013",
    cite: "Heinricher, A., Quinn, P., Vaz, R., & Rissmiller, K. (2013). “Long-term Impacts of Project-Based Learning in Science and Engineering.” ASEE Annual Conference.",
    url: "https://peer.asee.org/long-term-impacts-of-project-based-learning-in-science-and-engineering",
  },
  {
    id: "chen-yang",
    cite: "Chen, C.-H., & Yang, Y.-C. (2019). “Revisiting the effects of project-based learning on students’ academic achievement: A meta-analysis.” Educational Research Review, 26, 71–81.",
    url: "https://doi.org/10.1016/j.edurev.2018.11.001",
  },
  {
    id: "babai-jalili",
    cite: "BabaiShishavan, H., & Jalili, M. (2020). “Responding to student feedback: Individualising teamwork scores based on peer assessment.” International Journal of Educational Research Open, 1, 100019.",
    url: "https://doi.org/10.1016/j.ijedro.2020.100019",
  },
];

export const SUMMARY = {
  kicker: "Employers · Project-based learning",
  headline: "Bring us a real problem. Get back work you can verify.",
  lede: {
    text:
      "In project-based learning, an employer brings a real problem and student teams work on it for a term. Worcester Polytechnic Institute (WPI) has built its whole undergraduate degree this way since 1970. The weak spot in most programs is the grade: who on the team learned what? VARIA fixes that part. It gives each team or student an equivalent version of the sponsor's problem, grades everyone on one sponsor-validated rubric, and issues each student a record the sponsor can check.",
    sources: ["wpi-plan50", "wpi-glossary"],
  } as Cited,
  points: [
    { title: "For the sponsor", body: "A few hours across one term: brief the problem, check the rubric, see the final work. You get fresh ideas and an early look at future hires." },
    { title: "For students", body: "Real work on a real problem, and an individual, verifiable record of what they did, not just a team grade." },
    { title: "For the college", body: "Team projects that are fair to grade, hard to fake with AI, and consistent across many different teams." },
  ],
};

export const ONE_MINUTE = {
  what: {
    text:
      "Project-based learning (PBL) means students learn by doing a substantial project, usually in a team, rather than only by lectures and exams. In the employer version, a company or public agency brings a problem it actually has. A faculty member scopes it, student teams work on it for a term, and the sponsor sees the results. A meta-analysis of 30 studies (12,585 students) found that PBL raised academic achievement compared with traditional teaching, with an average effect size of 0.71.",
    sources: ["chen-yang"],
  } as Cited,
  why: [
    {
      title: "You see people work before you hire",
      body: { text: "Sponsoring a project is a chance to screen future talent on your own problem, not on a résumé.", sources: ["wpi-sponsor"] },
    },
    {
      title: "Graduates arrive ready",
      body: {
        text: "In WPI's 2024 alumni survey (more than 2,200 alumni), 95% said their project work prepared them for their current career and 93% said it improved their teamwork.",
        sources: ["wpi-alumni2024"],
      },
    },
    {
      title: "A fresh look at your problem",
      body: { text: "A team of students and a faculty adviser focuses on a problem you choose, usually one that explores new ideas rather than one your business depends on.", sources: ["wpi-sponsor"] },
    },
  ],
};

export const WPI = {
  note: "Public facts from WPI's own pages. There is no partnership between Miami Dade College and WPI.",
  intro: {
    text:
      "WPI's faculty approved the WPI Plan on May 12, 1970: an undergraduate curriculum built around team projects and seven-week terms. Every undergraduate must complete three major projects to graduate, including the IQP and the MQP. For employers, the path runs through three stages.",
    sources: ["wpi-plan50", "wpi-glossary", "wpi-alumni2024"],
  } as Cited,
  stages: [
    {
      when: "First year",
      name: "Great Problems Seminar (GPS)",
      what: {
        text: "A two-term course that brings first-year students into university-level research on a problem of global importance, taught by a STEM professor paired with a social science or humanities professor. It ends with a poster day.",
        sources: ["wpi-gps", "wpi-ipbl10"],
      } as Cited,
    },
    {
      when: "Usually third year",
      name: "Interactive Qualifying Project (IQP)",
      what: {
        text: "A nine-credit-hour project, done in a team with students outside your major, on a problem where science and technology meet society. It is often done at one of WPI's project centers around the world.",
        sources: ["wpi-iqp", "wpi-glossary"],
      } as Cited,
    },
    {
      when: "Senior year",
      name: "Major Qualifying Project (MQP)",
      what: {
        text: "A professional-level design or research project in the student's major, often sponsored by a company or other outside organisation. Teams of 2–4 seniors work with a faculty adviser; each student's share equals three full-time courses.",
        sources: ["wpi-mqp", "wpi-sponsor"],
      } as Cited,
    },
  ],
  more: [
    {
      title: "How a sponsor takes part",
      body: {
        text: "A sponsor proposes a problem through WPI's Office of Corporate Partnerships. The project must not be mission-critical. The sponsor pays a negotiated fee per project (plus any materials or travel), and WPI's contract administrator sets out confidentiality, intellectual property and publication terms up front. Teams finish with a written report and a presentation.",
        sources: ["wpi-sponsor"],
      } as Cited,
    },
    {
      title: "Projects around the world",
      body: {
        text: "WPI's Global Projects Program runs more than 50 project centers in 31 countries; 1,269 students did a global project in 2025–26. WPI says nearly 90% of undergraduates take part.",
        sources: ["wpi-gpp"],
      } as Cited,
    },
    {
      title: "Helping other colleges adopt it",
      body: {
        text: "WPI's Center for Project-Based Learning (founded 2016) helps faculty and leaders at other colleges adopt PBL. Its Institute on Project-Based Learning is a three-day program for campus teams, with WPI faculty coaches; more than 1,000 people from 142 schools in 9 countries had taken part by 2024. The next one runs June 1–4, 2027.",
        sources: ["wpi-glossary", "wpi-ipbl10", "wpi-ipbl"],
      } as Cited,
    },
    {
      title: "What alumni say decades later",
      body: {
        text: "A 2013 study surveyed 2,526 WPI alumni (classes of 1974–2011) about the long-term effects of their projects. In WPI's 2024 alumni survey, 94% said project work improved their ability to develop ideas and 95% said it prepared them for their career. These are self-reports, not controlled studies.",
        sources: ["asee2013", "wpi-alumni2024"],
      } as Cited,
    },
  ],
};

export const FIXES = {
  intro:
    "Project-based learning is good for students and employers. The weak point is assessment: one report, one team, one grade. VARIA is built to make that part fair, individual and verifiable.",
  rows: [
    {
      problem: { text: "Who learned what? A team hands in one report and everyone gets one mark, whatever they contributed.", sources: ["babai-jalili"] } as Cited,
      varia: "Alongside the team deliverable, each student completes short individual checkpoints on their own version of a sub-task. The team grade and the individual evidence are kept separate.",
    },
    {
      problem: { text: "Free-riding. Students complain about teammates who do little; one engineering program saw those complaints fall from 26% to 7% only after it individualised scores.", sources: ["babai-jalili"] } as Cited,
      varia: "Every student's individual checkpoint is scored on the rubric, so a strong team cannot carry a student who did not do the work.",
    },
    {
      problem: { text: "Every team's project is different, so grades are hard to compare across teams and sections." },
      varia: "VARIA makes the versions from one blueprint and checks them: they must measure the same skill and be equally hard to read. Every team is graded on the same rubric.",
    },
    {
      problem: { text: "AI makes a polished report easy to produce, and copying another team's work is easy when the tasks are the same." },
      varia: "Each team's version has different details (site, data, stakeholders), so another team's answer does not fit. Individual checkpoints ask students to apply the skill to their own case.",
    },
    {
      problem: { text: "The sponsor sees a final presentation but cannot check any one student's work later." },
      varia: "Each graded piece becomes an evidence record: the task, the work, the rubric scores and who validated the rubric. The sponsor can verify it on the verify page.",
    },
  ],
};

export type Actor = "sponsor" | "faculty" | "varia" | "students";

export const ACTORS: { key: Actor; label: string }[] = [
  { key: "sponsor", label: "Sponsor" },
  { key: "faculty", label: "Faculty" },
  { key: "varia", label: "VARIA" },
  { key: "students", label: "Students" },
];

export const FLOW: { actor: Actor; title: string; what: string }[] = [
  { actor: "sponsor", title: "Sponsor brings a problem", what: "Written up the way you would brief a new hire. In VARIA this is a challenge." },
  { actor: "faculty", title: "Faculty scope it", what: "Turn it into a skill to assess, a rubric and a model answer (the blueprint). The sponsor approves the rubric." },
  { actor: "varia", title: "VARIA makes versions", what: "One equivalent version per team or student: same skill, different surface." },
  { actor: "varia", title: "Four checks", what: "Versions look different, measure the same skill, share one rubric, and read equally hard." },
  { actor: "students", title: "Students do the work", what: "Teams work on their version; each student also completes individual checkpoints." },
  { actor: "faculty", title: "Graded on one rubric", what: "Every team and every checkpoint is scored against the same criteria." },
  { actor: "sponsor", title: "Sponsor validates", what: "You review graded work against the rubric you approved and endorse what you would hire for." },
  { actor: "students", title: "Verifiable record", what: "Each student leaves with an evidence record anyone can check." },
];

export const SAME_SKILL = {
  title: "Same skill, different surface",
  sub: "What “construct-equivalent” means in practice: the thinking required is the same; the details that would let one team copy another are not.",
  construct: "Use operational data to find the cause of a delay and recommend a fix, with costs and risks.",
  variants: [
    { who: "Team A", surface: "A refrigerated warehouse near the airport; late outbound trucks; the operations manager is the client." },
    { who: "Team B", surface: "A cross-dock near the seaport; missed container cut-offs; the client is a customer-service lead." },
    { who: "Team C", surface: "A last-mile delivery depot; failed first-attempt deliveries; the client is a regional dispatcher." },
  ],
  after:
    "VARIA keeps the rubric, the model answer and the skill fixed, and varies the setting, the data and the stakeholders. Then it checks the set before anyone sees it.",
};

export const SPONSOR = {
  sub: "Estimated time for one course section. The college and faculty do the rest.",
  steps: [
    { what: "Describe the problem.", detail: "One page: the situation, what a good result looks like, what data you can share. Nothing mission-critical.", time: "about 1 hour" },
    { what: "Co-design session.", detail: "Meet the instructor to agree on the skill being assessed and what good work looks like.", time: "about 1 hour" },
    { what: "Validate the rubric.", detail: "Review the rubric once in VARIA's employer review page. Every version inherits that validation.", time: "30–60 minutes" },
    { what: "Answer questions mid-term.", detail: "One check-in with the teams, in person or online, so they hear from the real client.", time: "about 1 hour" },
    { what: "See the final work.", detail: "Attend the presentations or read the top reports, and endorse the work you would hire for.", time: "1–2 hours" },
  ],
  timeNote: "These times are planning estimates for a pilot, not measured figures.",
  gets: [
    "Several independent takes on your problem, from teams working on comparable versions of it.",
    "A rubric that reflects your job, checked by you, used for every student.",
    "Evidence records for each student that you can verify, so you know who did what.",
    "A shortlist of students you have already seen work, through the talent view.",
    "A role in shaping the course, without weeks of supervision.",
  ],
};

export const INTERNSHIP_COMPARE = {
  note: "Sponsored projects complement internships. They do not replace them.",
  head: ["", "Internship", "Sponsored project + VARIA"],
  rows: [
    ["Who takes part", "A few students, chosen by you", "A whole course section, in teams"],
    ["Your time", "Weeks of day-to-day supervision", "A few hours across the term"],
    ["The work", "Whatever needs doing that week", "One problem you chose, scoped by faculty"],
    ["Fairness", "Some students get the opportunity", "Every student gets an equivalent version"],
    ["What you learn about each person", "A supervisor's impression", "Individual, rubric-scored work you can verify"],
  ] as [string, string, string][],
};

export const EXAMPLE = {
  title: "A Miami logistics problem across six teams",
  setup:
    "Bayline Freight is a fictional Miami logistics company, used here only to show how a term could run. It is not a real sponsor, and no MDC course has run this project.",
  problem:
    "“Our outbound trucks leave late too often. We have three months of dock and scan data. Tell us why, and what we should change first.”",
  construct:
    "Analyse operational data to find the root cause of a performance problem, and recommend a change with its expected cost, benefit and risks, written for a non-technical manager.",
  rubric: [
    "Frames the problem and the measure of success",
    "Cleans and analyses the data correctly",
    "Identifies a root cause supported by evidence",
    "Recommends a change with cost, benefit and risk",
    "Communicates clearly to the stakeholder named in the version",
  ],
  teams: [
    { team: "Team 1", version: "Refrigerated warehouse, airport cargo area; perishable loads miss departure windows.", checkpoint: "Explain one chart from your data to the operations manager." },
    { team: "Team 2", version: "Seaport cross-dock; containers miss vessel cut-off times.", checkpoint: "Estimate the cost of one hour of delay." },
    { team: "Team 3", version: "Last-mile depot in Doral; first-attempt deliveries fail.", checkpoint: "Name the most likely cause and the evidence for it." },
    { team: "Team 4", version: "Hotel supply distributor on Miami Beach; morning deliveries arrive after check-out rush.", checkpoint: "Rank three fixes by cost and benefit." },
    { team: "Team 5", version: "Cruise-provisioning warehouse; ship orders are loaded incomplete.", checkpoint: "Write a short risk note for one recommendation." },
    { team: "Team 6", version: "Medical-supply hub near a hospital district; urgent orders wait behind routine ones.", checkpoint: "Draft the one-paragraph summary for the client." },
  ],
  timeline: [
    "Weeks 1–2: Bayline sends the problem; the instructor and Bayline agree the skill and rubric; VARIA makes six team versions and passes the four checks.",
    "Weeks 3–12: teams work on their version; each student completes three individual checkpoints on their own version of a sub-task.",
    "Week 8: a Bayline manager joins one online session to answer questions.",
    "Weeks 13–15: teams present; the instructor grades the team reports and every checkpoint on the same rubric.",
    "Week 16: Bayline validates the rubric results it reviewed and endorses the work it would hire for.",
  ],
  result: [
    "Bayline: six comparable analyses of its problem and a shortlist of students whose work it has seen.",
    "Each student: a team grade plus individual evidence records, one per checkpoint, that Bayline can verify.",
    "The instructor: grades that mean the same thing across six different projects, and a record of who did what.",
    "The college: a repeatable model for the next sponsor and the next section.",
  ],
};

export const PILOT = {
  sub: "One sponsor, one course section, one term. Start small and measure before scaling.",
  phases: [
    { when: "Before term", title: "Find one sponsor and one course", body: "Pick a course whose outcomes match a real employer problem. Agree the problem and the time the sponsor can give." },
    { when: "Weeks 1–3", title: "Build and check the versions", body: "Load the problem as a challenge, set the blueprint, have the sponsor validate the rubric, and make one version per team." },
    { when: "Weeks 4–14", title: "Run the project", body: "Teams work on their versions; individual checkpoints run through VARIA; the sponsor checks in once." },
    { when: "Weeks 15–16", title: "Grade, validate, issue records", body: "Grade on the one rubric, collect the sponsor's endorsement and satisfaction rating, and issue evidence records." },
  ],
  honest:
    "What exists today: VARIA makes one version per name on the roster, so a team can be entered as one row and individual checkpoints run as their own VARIA assignment. Employer validation, evidence records and verification are working pages. Team-aware rosters and a college-held signing key are not built yet.",
};

export const NEXT_LINKS: { label: string; to: string }[] = [
  { label: "Employer validation", to: "/employer" },
  { label: "Value for college & employers", to: "/value" },
  { label: "Guides", to: "/guides" },
  { label: "Verify a record", to: "/verify" },
];
