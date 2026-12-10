/**
 * "Help us measure whether this works": a short, dismissible invitation to the research survey,
 * shown at the moment an audience finishes the work the module measures.
 * With a college survey link set, it opens that survey with an ID (never a name). Without one,
 * faculty-facing modules show a preview link to /survey; student and employer modules stay hidden.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { dismiss, isDismissed, respondentId, surveyModule, surveyUrl, type ModuleId } from "@lib/survey/modules";
import "./survey.css";

export function SurveyPrompt({ module, id }: { module: ModuleId; id?: string }) {
  const m = surveyModule(module);
  const [hidden, setHidden] = useState(() => isDismissed(module));
  const url = surveyUrl(module, id || respondentId());
  if (hidden || (!url && !m.facultyFacing)) return null;
  const close = () => {
    dismiss(module);
    setHidden(true);
  };
  return (
    <aside className="survey-prompt va-no-print" aria-label="Research survey">
      <div className="survey-prompt-text">
        <b>Help us measure whether this works</b>
        <span>
          {url
            ? `A ${m.minutes}-minute research survey about ${m.title.toLowerCase()}. Taking part is voluntary, and your answers are linked only to an ID, not your name.`
            : `The ${m.minutes}-minute research survey for this step (${m.title.toLowerCase()}) is not switched on for this site yet.`}
        </span>
      </div>
      <div className="survey-prompt-actions">
        {url ? (
          <a className="btn btn-primary" href={url} target="_blank" rel="noopener noreferrer">
            Take the survey
          </a>
        ) : (
          <Link className="btn btn-secondary" to={`/survey#survey-${module}`}>
            See the questions
          </Link>
        )}
        <button type="button" className="btn btn-ghost" onClick={close}>
          Not now
        </button>
      </div>
    </aside>
  );
}
