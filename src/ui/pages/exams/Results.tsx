/** Step 4: the versions, one plain status, every question side by side, and the downloads. */
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useExams } from "../../../exams/store";
import { assemble, neighbourProof, questionStatus, SAME_SKILL_BAR } from "../../../exams/versions";
import { buildWordZip, assignmentCsv } from "../../../exams/wordExport";
import { typeLabel, type ExamQuestion, type ExamVersion } from "../../../exams/types";
import { downloadBlob } from "@lib/release/versionsZip";
import { QuestionEditor, QuestionView } from "./QuestionEditor";
import { CanvasExport } from "./CanvasExport";
import { SurveyPrompt } from "@ui/components/survey/SurveyPrompt";

export function useVersions(): ExamVersion[] {
  const { exam, result, runPlan } = useExams();
  return useMemo(() => (exam && result && runPlan ? assemble(exam.questions, result.copies, result.checks, runPlan) : []), [exam, result, runPlan]);
}

function Running() {
  const { progress, cancel } = useExams();
  const pct = progress && progress.total ? Math.round((100 * progress.done) / progress.total) : 0;
  return (
    <div className="ex-card ex-center" role="status" aria-live="polite">
      <div className="ex-spinner" aria-hidden="true" />
      <h2>Making your versions…</h2>
      <p className="text-muted">For each question VARIA writes the new versions, then a second AI checks each one: same skill, same difficulty, correct answer. Anything flagged is rewritten once automatically.</p>
      <div className="ex-bar" aria-hidden="true"><div style={{ width: `${Math.max(4, pct)}%` }} /></div>
      <p><b>{progress?.label ?? "Starting"}</b></p>
      <p className="text-muted">You can leave this tab open and do something else.</p>
      <button type="button" className="btn btn-secondary" onClick={cancel}>Stop</button>
    </div>
  );
}

function CheckBadge({ v, qid }: { v: ExamVersion; qid: string }) {
  const c = v.checks[qid];
  if (!c) return <span className="ex-badge">original</span>;
  const ok = c.answerCorrect && c.sameSkill >= SAME_SKILL_BAR && c.difficulty === "same";
  return (
    <span className={`ex-badge ${ok ? "is-ok" : "is-look"}`} title={c.issue || undefined}>
      {ok ? "✓ checked" : "needs a look"} · same skill {Math.round(c.sameSkill * 100)}%
    </span>
  );
}

function QuestionAcross({ q, n, versions }: { q: ExamQuestion; n: number; versions: ExamVersion[] }) {
  const { redo, editCopy, busy, result, runPlan } = useExams();
  const status = questionStatus(q, versions);
  const [open, setOpen] = useState(status.light === "look");
  const [editing, setEditing] = useState<number | null>(null);
  const err = result?.errors[q.id];
  return (
    <li className={`ex-card ex-across ${status.light === "look" || err ? "is-warn" : ""}`}>
      <button type="button" className="ex-across-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className={`ex-light ${status.light === "ok" && !err ? "is-ok" : "is-look"}`} aria-hidden="true" />
        <span className="ex-qnum">{n}</span>
        <span className="ex-across-title">
          <b>{q.skill}</b>
          <span className="text-muted">{typeLabel(q.type)} · {q.points} pt{q.points === 1 ? "" : "s"}</span>
        </span>
        <span className="ex-across-state">{err ? "couldn't be varied" : status.light === "ok" ? "ready" : `${status.reasons.length} to look at`}</span>
        <span className="ex-chev" aria-hidden="true">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="ex-across-body">
          {(status.reasons.length > 0 || err) && (
            <ul className="ex-reasons">
              {err && <li>{err}</li>}
              {status.reasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
          )}
          <div className="ex-versions-grid">
            {versions.map((v, k) => {
              const vq = v.questions.find((x) => x.id === q.id)!;
              const pos = v.questions.indexOf(vq) + 1;
              const copyIndex = k; // copies are indexed by version
              return (
                <div key={v.label} className="ex-vcard">
                  <div className="ex-vcard-head">
                    <b>Version {v.label}</b>
                    {runPlan?.change.questionOrder && <span className="text-muted">question {pos}</span>}
                    <CheckBadge v={v} qid={q.id} />
                  </div>
                  {editing === k ? (
                    <QuestionEditor q={result!.copies[q.id][copyIndex]} lockType onCancel={() => setEditing(null)} onSave={(x) => { setEditing(null); void editCopy(q.id, copyIndex, x); }} />
                  ) : (
                    <>
                      <QuestionView q={vq} compact />
                      {v.checks[q.id]?.issue && <p className="ex-issue">{v.checks[q.id].issue}</p>}
                      <div className="ex-vcard-actions">
                        <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => setEditing(k)}>Edit</button>
                        {result!.copies[q.id][copyIndex] !== q && (
                          <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => void editCopy(q.id, copyIndex, q)} title="Use the original question in this version">Use original</button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <div className="va-btn-row">
            <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => void redo(q.id)}>
              {busy === "redoing" ? "Working…" : "Write new versions of this question"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export function ResultsStep() {
  const { exam, busy, error, runPlan, setStep, make } = useExams();
  const versions = useVersions();
  const [wordBusy, setWordBusy] = useState(false);
  if (!exam) return null;
  if (busy === "making") return <Running />;
  if (!versions.length) {
    return (
      <div className="ex-card ex-center">
        {error && <p className="ex-error" role="alert">{error}</p>}
        <p>No versions yet.</p>
        <button type="button" className="btn btn-primary" onClick={() => void make()}>Make the versions</button>
        <button type="button" className="btn btn-ghost" onClick={() => setStep(3)}>← Back</button>
      </div>
    );
  }
  const statuses = exam.questions.map((q) => questionStatus(q, versions));
  const look = statuses.filter((s) => s.light === "look").length + exam.questions.filter((q) => useExams.getState().result?.errors[q.id]).length;
  const proof = neighbourProof(versions);
  const checks = versions.flatMap((v) => Object.values(v.checks));
  const keyOk = checks.filter((c) => c.answerCorrect).length;
  const skillOk = checks.filter((c) => c.sameSkill >= SAME_SKILL_BAR).length;
  const sameDiff = checks.filter((c) => c.difficulty === "same").length;

  return (
    <div className="ex-stack">
      <div className={`ex-status ${look ? "is-look" : "is-ok"}`} role="status">
        <span className="ex-status-icon" aria-hidden="true">{look ? "⚠️" : "✅"}</span>
        <div>
          <h2>{look ? `${look} question${look === 1 ? "" : "s"} need${look === 1 ? "s" : ""} a look` : `Ready: ${versions.length} versions, same skills, same difficulty`}</h2>
          <p className="text-muted">
            {look ? "Open the amber questions below. You can edit a version, use the original, or have VARIA write new ones." : "Every version was checked by a second AI. Download below."}
          </p>
        </div>
      </div>
      {busy === "redoing" && <p className="ex-note" role="status">Working on it…</p>}
      {error && <p className="ex-error" role="alert">{error}</p>}

      <details className="ex-card ex-details">
        <summary><b>Why VARIA says this</b> <span className="text-muted">(the four fairness checks)</span></summary>
        <ul className="ex-why">
          <li><b>Same skill tested:</b> {checks.length ? `${skillOk} of ${checks.length} new questions scored ${Math.round(SAME_SKILL_BAR * 100)}% or more` : "no new questions (only the order changed)"}.</li>
          <li><b>Same difficulty:</b> {checks.length ? `${sameDiff} of ${checks.length} judged as hard as the original` : "unchanged questions"}.</li>
          <li><b>Answer key correct:</b> {checks.length ? `${keyOk} of ${checks.length} keys confirmed by a second AI solving them independently` : "your original keys"}.</li>
          <li><b>A neighbour's answers don't work:</b> {proof ? `on ${Math.round(proof.share * 100)}% of auto-graded questions, the answer (or its position) differs between neighbouring versions` : "not applicable"}.</li>
          <li><b>Same reading level:</b> versions that read noticeably harder or easier are flagged above.</li>
        </ul>
        <p className="text-muted">These follow the checks in Dr. Lee's VARIA paper, adapted for exams. <Link to="/research">The research →</Link></p>
      </details>

      <h3 className="ex-h3">Every question, every version</h3>
      <ol className="ex-qlist">
        {exam.questions.map((q, i) => <QuestionAcross key={q.id} q={q} n={i + 1} versions={versions} />)}
      </ol>

      <div className="ex-card ex-downloads" id="downloads">
        <h3 className="ex-h3">Download</h3>
        <div className="ex-dl-grid">
          <div className="ex-dl">
            <b>Word files to print</b>
            <p className="text-muted">One file per version, the answer keys, who gets which version, and a scores sheet for after the exam.</p>
            <button
              type="button"
              className="btn btn-primary"
              disabled={wordBusy}
              onClick={async () => {
                setWordBusy(true);
                try {
                  const z = await buildWordZip(exam, versions, runPlan!);
                  downloadBlob(z.blob, z.filename);
                } finally {
                  setWordBusy(false);
                }
              }}
            >
              {wordBusy ? "Preparing…" : `Download ${versions.length} versions (Word)`}
            </button>
          </div>
          <CanvasExport exam={exam} versions={versions} />
          <div className="ex-dl">
            <b>Who gets which version</b>
            <p className="text-muted">A list you can print or upload. Neighbours get different versions.</p>
            <button type="button" className="btn btn-secondary" onClick={() => downloadBlob(new Blob([assignmentCsv(runPlan!, versions)], { type: "text/csv" }), "who-gets-which-version.csv")}>
              Download the list (CSV)
            </button>
          </div>
        </div>
      </div>

      <div className="ex-card">
        <h3 className="ex-h3">After the exam</h3>
        <p className="text-muted">Upload the scores and VARIA tells you whether any version ran harder, and by how much. It's the proof that the versions were fair.</p>
        <button type="button" className="btn btn-secondary" onClick={() => useExams.getState().setAfter(true)}>Check fairness after the exam →</button>
      </div>

      <SurveyPrompt module="B1" />

      <div className="ex-nav">
        <button type="button" className="btn btn-secondary" onClick={() => setStep(3)}>← Change the plan</button>
        <button type="button" className="btn btn-ghost" onClick={() => void make()}>Make them again from scratch</button>
      </div>
    </div>
  );
}
