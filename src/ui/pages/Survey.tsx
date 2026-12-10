/** /survey: the research instrument, module by module, printable for the IRB packet and for review. */
import { useEffect } from "react";
import { SURVEY_MODULES, surveyUrl } from "@lib/survey/modules";
import "@ui/components/survey/survey.css";

export default function Survey() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
  return (
    <div className="va-page survey-page">
      <p style={{ maxWidth: "72ch", fontSize: 16, lineHeight: 1.6, margin: 0 }}>
        VARIA measures whether skill extraction and authentic assessment work with four short survey modules, one per
        audience, plus measures the app already records. Each module appears in VARIA at the moment that audience
        finishes the work it asks about. Answers are collected on the college's survey platform and linked only by a
        VARIA ID, never a name.
      </p>
      <div className="va-btn-row va-no-print">
        <button type="button" className="btn btn-secondary" onClick={() => window.print()}>Print all modules</button>
      </div>
      {SURVEY_MODULES.map((m) => {
        const live = !!surveyUrl(m.id, "x");
        return (
          <section key={m.id} id={`survey-${m.id}`} className="survey-mod">
            <h3 style={{ margin: 0 }}>Module {m.id}. {m.title}</h3>
            <dl className="survey-meta">
              <dt>Who</dt><dd>{m.audience}</dd>
              <dt>When</dt><dd>{m.when}</dd>
              <dt>Length</dt><dd>About {m.minutes} minutes</dd>
              <dt>Answers</dt><dd>{m.questions}</dd>
              <dt>Link</dt>
              <dd>{live ? "Switched on for this site." : <>Not set. Set <code>VITE_SURVEY_{m.id}</code> in Netlify to the college survey URL, then redeploy.</>}</dd>
            </dl>
            {m.scales.map((s) => (
              <div key={s.label}>
                <h4>{s.label}</h4>
                <div className="survey-src">{s.source} · {s.response}</div>
                <ol>{s.items.map((it) => <li key={it}>{it}</li>)}</ol>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
