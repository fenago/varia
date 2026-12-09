/** /axim: the story in one page. Problem → one thread → three ideas → value for each party → honest status. */
import { Link } from "react-router-dom";
import { HOME_VIDEO_URL } from "../../videos";
import { Status, useAxTitle } from "./AxShell";

const THREAD = [
  { n: "1", title: "A real job or test", body: "An employer's job posting, a licensure-style test or a real workplace problem." },
  { n: "2", title: "A skill map", body: "LearnGraph lists the skills it takes, how hard each is, and the order to learn them." },
  { n: "3", title: "An authentic task", body: "One employer-validated task becomes a different version for every student." },
  { n: "4", title: "Evidence employers trust", body: "Graded work becomes a signed work sample an employer can verify." },
  { n: "5", title: "Better courses", body: "The same skill map shows which courses teach each skill, and where the gaps are." },
];

const IDEAS = [
  {
    to: "/axim/authentic",
    n: "1",
    title: "The authentic test",
    claim: "Assess application, not recall: a real work task, a different version for every student, so copying is useless without surveillance.",
    proof: "Rooted in our published benchmark: four checks every set of versions must pass.",
  },
  {
    to: "/axim/skills",
    n: "2",
    title: "Skill extraction",
    claim: "Paste a job description, a test or a problem. LearnGraph turns it into a skill map with Bloom levels, difficulty and prerequisites.",
    proof: "Every skill cites the line it came from. Try it live in under a minute.",
  },
  {
    to: "/axim/partnerships",
    n: "3",
    title: "The partnership workflow",
    claim: "One loop for colleges and employers: job → skills → courses → task → evidence → hire, and back to the courses.",
    proof: "Each step is a working page you can open, with Axim's outcome measures built in.",
  },
];

const VALUE = [
  { who: "Students", what: "Proof of what they can do, in the form employers ask for, that they control and can share." },
  { who: "Employers", what: "Less hiring risk: they shape the task, validate the rubric once, and verify the work themselves." },
  { who: "Colleges", what: "Integrity without policing, and a clear map from employer needs to their own courses." },
  { who: "The cohort", what: "Shared, reusable blueprints and skill maps any institution can adopt, not four separate pilots." },
];

const ASKS: { ask: string; where: string; s: "today" | "partly" | "next" }[] = [
  { ask: "Applied tasks that reflect real-world problem-solving, not recall", where: "Every task is a performance task with an analytic rubric; there is no recall item type.", s: "today" },
  { ask: "Aligned to employer-validated competencies", where: "Skills come from the employer's own posting or problem; employers validate the task and rubric once, and every version inherits it.", s: "today" },
  { ask: "A continuum across courses and programs", where: "The skill map shows which courses at each college teach each skill, and drafts a module for the gaps.", s: "today" },
  { ask: "Grounded in learning science", where: "Bloom's taxonomy, prerequisite graphs (LearnGraph), variation theory and a published benchmark.", s: "today" },
  { ask: "Usable across institutions", where: "Course search works on any .edu site, including all four cohort colleges. Blueprints are portable files.", s: "partly" },
  { ask: "Real-time feedback to learners as they build skills", where: "Rubric scores after grading today. In-task hints and checkpoints, from LearnGraph's tutor, are next.", s: "next" },
  { ask: "Runs on Open edX", where: "Exports to Canvas and Word today. An Open edX export is the next integration.", s: "next" },
];

export default function AxLanding() {
  useAxTitle("Assess what learners can do");
  return (
    <>
      <section className="ax-hero">
        <p className="ax-kicker">Miami Dade College · Axim Collaborative cohort with WGU, Rio Salado and Lorain County CC</p>
        <h1>Assess what learners can actually do, and prove it to the people who hire them.</h1>
        <p className="ax-lede">
          Axim asks the cohort one question: <q>How can higher education build shared, trusted, scalable pathways to assess what learners can actually do?</q>{" "}
          VARIA answers it with three ideas that work as one workflow.
        </p>
        <figure className="ax-video">
          <div className="ax-video-frame">
            <iframe src={HOME_VIDEO_URL} title="Dr. Ernesto Lee explains VARIA" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;" allowFullScreen />
          </div>
          <figcaption>
            <b>Watch first · 7 minutes.</b> Dr. Lee explains VARIA: one employer problem becomes a fair version for every student, and four checks prove it.
          </figcaption>
        </figure>
        <div className="ax-cta">
          <Link to="/axim/skills" className="btn btn-primary btn-lg">
            Start from a job description
          </Link>
          <Link to="/axim/partnerships" className="btn btn-secondary btn-lg">
            See the whole workflow
          </Link>
        </div>
      </section>

      <section className="ax-section" aria-labelledby="ax-problem">
        <h2 id="ax-problem">The problem</h2>
        <div className="ax-cols">
          <p>Most assessment still measures recall. Generative AI has made recall tests easy to pass without learning, and proctoring answers that with surveillance, not better evidence.</p>
          <p>Credentials say what a student completed, not what they can do. Employers don't trust grades to predict the job, and working adults and first-generation learners pay the most for that gap.</p>
          <p>Colleges are piloting AI assessment one course at a time. Without a shared approach, the pilots stay small and the evidence doesn't travel between institutions.</p>
        </div>
      </section>

      <section className="ax-section" aria-labelledby="ax-thread">
        <h2 id="ax-thread">One thread from the job to the course</h2>
        <p className="ax-sub">The same skills run through every step, so what a student is graded on is what the employer hires for.</p>
        <ol className="ax-thread">
          {THREAD.map((t) => (
            <li key={t.n}>
              <span className="ax-thread-n">{t.n}</span>
              <b>{t.title}</b>
              <span>{t.body}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="ax-section" aria-labelledby="ax-ideas">
        <h2 id="ax-ideas">Three ideas</h2>
        <div className="ax-ideas">
          {IDEAS.map((i) => (
            <Link key={i.to} to={i.to} className="ax-idea">
              <span className="ax-idea-n">{i.n}</span>
              <h3>{i.title}</h3>
              <p>{i.claim}</p>
              <p className="ax-idea-proof">{i.proof}</p>
              <span className="ax-idea-go">Open →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="ax-section" aria-labelledby="ax-value">
        <h2 id="ax-value">Value for everyone at the table</h2>
        <div className="ax-value">
          {VALUE.map((v) => (
            <div key={v.who}>
              <h3>{v.who}</h3>
              <p>{v.what}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="ax-section" aria-labelledby="ax-asks">
        <h2 id="ax-asks">What Axim asks for, and where it is in VARIA</h2>
        <p className="ax-sub">
          Taken from Axim's description of the cohort's work. We mark what works today and what doesn't yet, so nobody has to ask.
        </p>
        <div className="ax-table-wrap">
          <table className="ax-table">
            <thead>
              <tr>
                <th scope="col">Axim asks for</th>
                <th scope="col">In VARIA</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {ASKS.map((a) => (
                <tr key={a.ask}>
                  <th scope="row">{a.ask}</th>
                  <td>{a.where}</td>
                  <td>
                    <Status s={a.s} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="ax-small">
          Source: <a href="https://www.axim.org/partnerships/assessments-in-the-age-of-ai" target="_blank" rel="noopener noreferrer">Axim Collaborative, “Building Dynamic, Career-Connected Assessments in the Age of AI”</a>.
        </p>
      </section>
    </>
  );
}
