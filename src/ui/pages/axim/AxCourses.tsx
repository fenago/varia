/** /axim/courses: the existing "Skills to courses" tool, inside the new layout, picking up the LearnGraph skills. */
import JobMatch from "../JobMatch";
import { Link } from "react-router-dom";
import { NextUp, useAxTitle } from "./AxShell";

export default function AxCourses() {
  useAxTitle("Which courses teach these skills");
  return (
    <>
      <header className="ax-page-head">
        <p className="ax-kicker">Partnership workflow · step 3</p>
        <h1>Which courses teach these skills, at each partner college?</h1>
        <p className="ax-lede">
          VARIA reads each college's own catalog and course outcomes, shows which courses teach each skill, and drafts a module for the gaps. Add any cohort college: Rio Salado, Lorain County CC and WGU are one click. <Link to="/axim/skills">Back to the skill map</Link>
        </p>
      </header>
      <div className="ax-embed">
        <JobMatch />
      </div>
      <NextUp to="/axim/partnerships" label="Back to the workflow" sub="From courses to the authentic task, the employer's sign-off and the evidence record." />
    </>
  );
}
