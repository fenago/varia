/** /axim/partnerships: idea 3, the end-to-end workflow for colleges and employers, and the value for each. */
import { Link } from "react-router-dom";
import { Status, useAxTitle } from "./AxShell";

type Step = { n: number; who: string; title: string; body: string; out: string; to: string; go: string; s: "today" | "partly" | "next" };

const STEPS: Step[] = [
  { n: 1, who: "Employer + faculty", title: "Bring a real job or problem", body: "The employer shares a job posting or a problem from their own work. Faculty can also start from a test they already give.", out: "The source text", to: "/axim/skills", go: "Paste one", s: "today" },
  { n: 2, who: "Faculty", title: "Turn it into a skill map", body: "LearnGraph lists the skills with Bloom levels, difficulty and prerequisites, each citing its source line. Faculty edit anything that's off.", out: "A skill map, in LearnGraph's format", to: "/axim/skills", go: "Build a skill map", s: "today" },
  { n: 3, who: "Program leads", title: "Find which courses teach each skill", body: "VARIA reads each partner college's catalog and course outcomes, marks each skill taught, partly taught or a gap, and drafts a module for the gaps. Results are saved, so the next posting is faster. The mapping then gives course order, a gap report across postings, equivalent courses across colleges, where to assess, a student view and open-standard exports.", out: "Skill × course table, gaps, a draft module, the six reports", to: "/axim/insights", go: "What it tells you", s: "today" },
  { n: 4, who: "Faculty", title: "Build the authentic task", body: "The employer's real problem becomes a blueprint with a rubric, then a different version for every student. Four checks gate the release.", out: "Versions per student, an integrity record", to: "/import", go: "Build a task", s: "today" },
  { n: 5, who: "Employer", title: "Validate it once", body: "Through a review link, no account needed, the employer checks the task, the rubric and sample versions, signs off and answers a five-question survey. Every version inherits the sign-off.", out: "A validation record and satisfaction score", to: "/review", go: "Open the review page", s: "today" },
  { n: 6, who: "Students + faculty", title: "Do the work, grade the thinking", body: "Students do their own version; faculty grade on the shared rubric. After the exam, scores by version check that no version ran harder.", out: "Rubric scores by criterion, a fairness check", to: "/grade", go: "See grading", s: "partly" },
  { n: 7, who: "Student", title: "Own the evidence", body: "Graded work becomes a signed work sample with the skills, the rubric result and the employer's validation, exported as an Open Badges 3.0 credential with a verify link.", out: "A verifiable work sample", to: "/evidence", go: "See an evidence record", s: "partly" },
  { n: 8, who: "Employer", title: "Verify, endorse, hire", body: "Employers see only the work students choose to share, verify it themselves, endorse it, and log interviews and hires. What they learn goes back into step 1.", out: "Adoption, endorsements, hires", to: "/talent", go: "Open the talent view", s: "partly" },
];

const VALUE = [
  { who: "Students", items: ["Proof of skill in the form hiring managers use", "A task that looks like the job, not a recall test", "They decide which employers see their work"] },
  { who: "Employers", items: ["Shape the task and the rubric to their own bar", "Verify work themselves instead of trusting a grade", "A pipeline of candidates who have done their kind of work"] },
  { who: "Colleges", items: ["Integrity without proctoring or surveillance", "A map from employer needs to their own courses, with the gaps", "Evidence for program review and accreditation"] },
  { who: "The cohort and the field", items: ["Shared blueprints and skill maps in open formats", "One method across four very different institutions", "A model any college can adopt without starting over"] },
];

const MEASURES = [
  { m: "Assessments validated by employer partners (goal 75%)", how: "Validated blueprints ÷ blueprints, from the employer review sign-off (step 5)." },
  { m: "Employers adopt portable skill indicators (goal 50%)", how: "Partners that accept evidence records, and partners observed verifying one (steps 7–8)." },
  { m: "Employers satisfied with assessment outcomes", how: "Mean of the five-question survey each reviewer answers at sign-off (step 5)." },
  { m: "Graduates ramp faster; placement and promotion (optional)", how: "Hours-to-productive and interview, offer and hire events logged by the employer (step 8)." },
  { m: "Institutions using shared assets", how: "Blueprints and skill maps are portable files; course search works on any college's site (steps 2–4)." },
];

export default function AxPartnerships() {
  useAxTitle("The partnership workflow");
  return (
    <>
      <header className="ax-page-head">
        <p className="ax-kicker">Idea 3 of 3</p>
        <h1>One workflow for colleges and employers</h1>
        <p className="ax-lede">
          Eight steps from an employer's real need to a verified hire, and back into the curriculum. Every step is a working page you can open now. The skills from step 2 run through all of them.
        </p>
      </header>

      <section className="ax-section" aria-labelledby="ax-flow">
        <h2 id="ax-flow">The workflow</h2>
        <ol className="ax-flow">
          {STEPS.map((s) => (
            <li key={s.n} className="ax-flow-step">
              <span className="ax-flow-n" aria-hidden="true">
                {s.n}
              </span>
              <div className="ax-flow-body">
                <p className="ax-flow-who">{s.who}</p>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                <p className="ax-flow-out">
                  <b>Produces:</b> {s.out}
                </p>
              </div>
              <div className="ax-flow-side">
                <Status s={s.s} />
                <Link to={s.to} className="ax-flow-go">
                  {s.go} →
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="ax-section" aria-labelledby="ax-example">
        <h2 id="ax-example">A worked example across the cohort</h2>
        <div className="ax-example">
          <p>
            Say a logistics employer in Miami posts a <b>junior data analyst</b> job. Faculty paste it into step 2: LearnGraph finds about a dozen skills, from SQL queries (stage 1) to building on-time dashboards (a later stage, because it builds on SQL).
          </p>
          <p>
            In step 3 they search <b>Miami Dade College</b> and <b>Lorain County Community College</b> side by side. Say both teach SQL but one has no course for the dashboard skill: VARIA shows that gap and drafts a short module to close it.
          </p>
          <p>
            In step 4 the employer's real delivery-delay problem becomes the authentic task, one version per student. The employer signs off once, students do the work, and the best work samples reach the employer with a verify link.
          </p>
        </div>
        <div className="ax-row">
          <Link to="/axim/skills" className="btn btn-primary">
            Run it with the sample posting
          </Link>
        </div>
      </section>

      <section className="ax-section" aria-labelledby="ax-value2">
        <h2 id="ax-value2">The value, for each partner</h2>
        <div className="ax-value">
          {VALUE.map((v) => (
            <div key={v.who}>
              <h3>{v.who}</h3>
              <ul>
                {v.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="ax-section" aria-labelledby="ax-measures">
        <h2 id="ax-measures">Axim's outcome measures, built in</h2>
        <div className="ax-table-wrap">
          <table className="ax-table">
            <thead>
              <tr>
                <th scope="col">Outcome</th>
                <th scope="col">How VARIA measures it</th>
              </tr>
            </thead>
            <tbody>
              {MEASURES.map((m) => (
                <tr key={m.m}>
                  <th scope="row">{m.m}</th>
                  <td>{m.how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="ax-small">
          Learner satisfaction, self-efficacy, the "not a test" rate and employer confidence come from a four-module research survey that VARIA offers at the right moment to faculty, students and employers. <Link to="/survey">See the survey questions</Link>.
        </p>
      </section>

      <section className="ax-section" id="status" aria-labelledby="ax-status">
        <h2 id="ax-status">What works today, and what's next</h2>
        <ul className="ax-honest">
          <li>
            <Status s="today" /> Skill maps, course matching at any college's site, authentic tasks with the four checks, employer review and sign-off.
          </li>
          <li>
            <Status s="partly" /> Records live in the browser until shared. Institution-wide numbers need a college-held record store; work samples need a college-held signing key.
          </li>
          <li>
            <Status s="partly" /> Delivery to students is by Canvas export or print; there is no LMS plug-in yet.
          </li>
          <li>
            <Status s="next" /> Open edX export, so cohort partners on Open edX can run the same tasks.
          </li>
          <li>
            <Status s="next" /> In-task feedback for learners from LearnGraph's tutor, and a check of the AI reviewer against human raters.
          </li>
        </ul>
      </section>
    </>
  );
}
