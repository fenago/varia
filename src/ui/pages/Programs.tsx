/* Programs & departments (Phase 2 preview): common assessments across sections and campuses. */
import { Link } from "react-router-dom";
import { Blueprint } from "@ui/components";
import { usePageTitle } from "@ui/shell/PageTitleContext";
import { TeamDrawer } from "../../agents/ui/TeamDrawer";

const CYCLE = [
  { t: "Agree on the skills", d: "The program lead loads the course outcomes (for nursing, the competencies you already map to; for Gen Ed math, the course outcomes). Faculty agree a test plan: which skills, how much each weighs, at what difficulty." },
  { t: "Build a shared bank", d: "Faculty upload questions they already use. VARIA tags each with the skill it tests. Two faculty sign off before a question counts." },
  { t: "Make versions from the plan", d: "Every section, campus or student gets a different exam that follows the same test plan. Instructors can't change which skill a question tests, so sections stay comparable." },
  { t: "Hand out to sections", d: "Each instructor gets a ready packet: versions, answer keys and a Canvas import. Morning and evening sections get different versions, so answers can't travel." },
  { t: "Collect results", d: "Instructors upload a scores spreadsheet. VARIA shows which skills are weak college-wide, by campus, section and version, and whether any version ran harder." },
  { t: "Refresh each term", d: "Retire exposed questions and make fresh ones from the same plan. The evidence feeds program review and accreditation reports." },
];

const STARTERS = [
  {
    group: "Ask the team about programs",
    items: [
      { label: "How would this work for nursing?", q: "How would a common midterm for one nursing course, taught in many sections across campuses, work with VARIA? Who does what, step by step?" },
      { label: "How would a dean of math use this?", q: "I'm a dean of mathematics. How would I use VARIA for a common Gen Ed final (e.g. College Algebra) across campuses, with different versions for each student?" },
      { label: "What about accreditation evidence?", q: "How could VARIA's results help with program review and accreditation evidence (e.g. for nursing or Gen Ed assessment)? Be specific and honest about limits." },
      { label: "What do we need for a pilot?", q: "What would a one-term, file-based pilot of VARIA for a program look like: people, time, data, and what we'd learn?" },
    ],
  },
];

export default function Programs() {
  usePageTitle("Programs & departments", "Orientation");
  return (
    <div className="va-page" style={{ gap: 24, maxWidth: 1080 }}>
      <Blueprint className="va-dark" style={{ padding: "26px 28px" }}>
        <div className="va-kicker">For program leads, deans and course coordinators</div>
        <h2 style={{ margin: "8px 0 10px", color: "#fff", fontSize: 34, lineHeight: 1.1, maxWidth: "26ch" }}>The same skills, tested the same way, in every section</h2>
        <p style={{ margin: 0, color: "#d5e0ea", fontSize: 17, lineHeight: 1.6, maxWidth: "70ch" }}>
          A common midterm in Fundamentals of Nursing. A College Algebra final across campuses. A food-safety exam in Hospitality Management. Different versions for every section or student, so answers can't travel, and one shared test plan, so results are comparable.
        </p>
      </Blueprint>

      <section>
        <h3 className="va-heading-22">How it works: a yearly cycle</h3>
        <ol className="va-prog-cycle">
          {CYCLE.map((c, i) => (
            <li key={c.t}>
              <span className="va-prog-n">{i + 1}</span>
              <div><b>{c.t}</b><p>{c.d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="va-prog-two">
        <Blueprint style={{ padding: 20 }}>
          <h3 className="va-heading-19" style={{ marginTop: 0 }}>Who does what</h3>
          <ul className="va-prog-list">
            <li><b>Program lead or dean:</b> owns the test plan.</li>
            <li><b>Course coordinator:</b> approves questions.</li>
            <li><b>Section instructors:</b> download their packets, upload scores.</li>
            <li><b>Assessment office:</b> reads the results across sections.</li>
          </ul>
        </Blueprint>
        <Blueprint style={{ padding: 20 }}>
          <h3 className="va-heading-19" style={{ marginTop: 0 }}>The pilot: file-based, nothing stored</h3>
          <p style={{ marginTop: 0 }}>
            For the first term there are no accounts and no shared database. Files move between people (test plan, question bank, score sheets) and every report is built in the browser, so no student data is stored by VARIA.
          </p>
          <p className="text-muted" style={{ marginBottom: 0 }}>Shared accounts, roles and a college-wide dashboard come after the pilot, once the college decides where score data may live.</p>
        </Blueprint>
      </section>

      <Blueprint style={{ padding: 20 }}>
        <h3 className="va-heading-19" style={{ marginTop: 0 }}>Start today, one course at a time</h3>
        <p style={{ marginTop: 0 }}>
          Everything a section needs already works in <Link to="/exams">Exam versions</Link>: upload the common exam, make the versions, download Word files and Canvas quizzes, and check fairness from the scores afterwards. The program cycle above links those steps across sections.
        </p>
        <div className="va-btn-row">
          <Link to="/exams" className="btn btn-primary">Make versions of a common exam</Link>
          <Link to="/guides" className="btn btn-secondary">See the guides</Link>
        </div>
      </Blueprint>
      <TeamDrawer storeKey="programs" context={() => "Page: VARIA 'Programs & departments' (common assessments across sections and campuses; file-based pilot planned)."} starters={STARTERS} />
    </div>
  );
}
