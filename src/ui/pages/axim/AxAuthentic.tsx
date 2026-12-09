/** /axim/authentic: idea 1, the authentic test from the paper. */
import { Link } from "react-router-dom";
import { NextUp, Status, useAxTitle } from "./AxShell";

const CHECKS = [
  { p: "P1", name: "Looks different", body: "No two versions share enough wording to copy from. Measured as text overlap between every pair of versions." },
  { p: "P2", name: "Tests the same skill", body: "Every version still assesses the same competency as the original. Judged against the blueprint's construct map." },
  { p: "P3", name: "One rubric fits all", body: "The same analytic rubric grades every version the same way, so no student is marked on a different bar." },
  { p: "P4", name: "Equally hard", body: "Reading difficulty stays within a narrow band across versions, so nobody gets the easier read." },
];

const FOUND = [
  { big: "600", small: "versions generated and scored in the pilot benchmark, across three applied AI and data analytics blueprints" },
  { big: "0.81–0.88", small: "joint score for frontier models across six prompting strategies: they can do it, but no strategy wins on all four checks" },
  { big: "Large gap", small: "between frontier and small models: a small open model wrote near-copies, and a tiny one drifted off the skill. Using a frontier model is the first decision" },
];

export default function AxAuthentic() {
  useAxTitle("The authentic test");
  return (
    <>
      <header className="ax-page-head">
        <p className="ax-kicker">Idea 1 of 3</p>
        <h1>The authentic test: one real task, a different version for every student</h1>
        <p className="ax-lede">
          Give students the kind of problem they would get in their first week on the job. Every student gets their own version, so they have to do their own thinking. Integrity comes from the design, not from surveillance.
        </p>
      </header>

      <section className="ax-section" aria-labelledby="ax-how">
        <h2 id="ax-how">How it works</h2>
        <ol className="ax-steps">
          <li>
            <b>An employer brings a real problem.</b> For example, in VARIA's sample library a grocer's director of e-commerce asks why subscribers are leaving and wants a test that proves the cause before spending money on a fix.
          </li>
          <li>
            <b>Faculty turn it into a blueprint.</b> The skills it assesses, the rubric, and what may change between versions (the business, the numbers, the setting) and what may not (the method, the reasoning, the bar).
          </li>
          <li>
            <b>VARIA writes a version for every student.</b> Same competencies, same rubric, a different business and different data. Copying a classmate's answer gives the wrong numbers.
          </li>
          <li>
            <b>Four checks gate the release.</b> A set of versions only goes out if it passes all four. The result is recorded, so anyone can see why it went out.
          </li>
          <li>
            <b>After the exam, real scores check fairness.</b> In the exam-versions tool, upload the scores by version and VARIA tests whether any version ran harder, with a suggested adjustment if one did.
          </li>
        </ol>
      </section>

      <section className="ax-section" aria-labelledby="ax-checks">
        <h2 id="ax-checks">The four checks, from the paper</h2>
        <p className="ax-sub">
          “Unique for every student” is only an integrity guarantee if the versions are also equivalent. Our benchmark makes that claim testable: a set must satisfy all four properties at once.
        </p>
        <div className="ax-checks">
          {CHECKS.map((c) => (
            <div key={c.p} className="ax-check">
              <span className="ax-check-p">{c.p}</span>
              <h3>{c.name}</h3>
              <p>{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="ax-section" aria-labelledby="ax-found">
        <h2 id="ax-found">What the research found</h2>
        <div className="ax-found">
          {FOUND.map((f) => (
            <div key={f.big}>
              <span className="ax-big">{f.big}</span>
              <p>{f.small}</p>
            </div>
          ))}
        </div>
        <p className="ax-small">
          Lee, <i>VARIA: Benchmarking Frontier LLMs on Construct-Equivalent Assessment Variant Generation</i>, Miami Dade College. Pilot regime N = 10 versions per condition. Grounded in authentic assessment (Wiggins), variation theory (Marton), automatic item generation and competency-based education. <Link to="/research">Research grounding →</Link>
        </p>
      </section>

      <section className="ax-section" aria-labelledby="ax-honest">
        <h2 id="ax-honest">What we can and can't claim yet</h2>
        <ul className="ax-honest">
          <li>
            <Status s="today" /> Versions are generated, checked on all four properties and released with a record of the checks.
          </li>
          <li>
            <Status s="today" /> After the exam, real scores show whether any version ran harder (one-way ANOVA, with a suggested adjustment).
          </li>
          <li>
            <Status s="partly" /> “Tests the same skill” (P2) is judged by an AI reviewer that has not yet been checked against human raters. That check is planned for the pilot.
          </li>
          <li>
            <Status s="partly" /> “One rubric fits all” (P3) uses a stand-in measure; the full protocol is pre-registered, not yet run.
          </li>
        </ul>
      </section>

      <section className="ax-section ax-try" aria-labelledby="ax-try">
        <h2 id="ax-try">Try it</h2>
        <div className="ax-trygrid">
          <a href="/exams" className="ax-trycard">
            <b>Make versions of your own exam →</b>
            <span>Upload an exam you already give. Fair versions in about five minutes, ready for Canvas or print.</span>
          </a>
          <Link to="/import" className="ax-trycard">
            <b>Build a task from an employer brief →</b>
            <span>The full instructor workflow: blueprint, versions, the four checks, release and grading.</span>
          </Link>
        </div>
      </section>

      <NextUp to="/axim/skills" label="Idea 2: Skill extraction" sub="Where the skills in the task come from: a job description turned into a skill map." />
    </>
  );
}
