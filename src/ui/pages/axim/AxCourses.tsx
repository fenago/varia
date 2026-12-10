/** /axim/courses: the existing "Skills to courses" tool, inside the new layout, picking up the LearnGraph skills. */
import JobMatch from "../JobMatch";
import { Link } from "react-router-dom";
import { NextUp, useAxTitle } from "./AxShell";
import { SurveyPrompt } from "@ui/components/survey/SurveyPrompt";

export default function AxCourses() {
  useAxTitle("Which courses teach these skills");
  return (
    <>
      <header className="ax-page-head">
        <p className="ax-kicker">Partnership workflow · step 3</p>
        <h1>Which Miami Dade College courses teach these skills?</h1>
        <p className="ax-lede">
          VARIA reads Miami Dade College's own catalog and course outcomes, shows which courses teach each skill, and drafts a module for the gaps. The search starts with MDC; to compare, add another college under "Which colleges should we look at?" (Rio Salado, Lorain County CC and WGU are one click). <Link to="/axim/skills">Back to the skill map</Link>
        </p>
      </header>
      <div className="ax-embed">
        <JobMatch />
      </div>
      <SurveyPrompt module="A" />
      <NextUp to="/axim/insights" label="What this mapping tells you" sub="Course order, a gap report across postings, equivalent courses across colleges, where to assess, a student view and open-standard exports." />
    </>
  );
}
