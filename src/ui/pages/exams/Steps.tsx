/** Steps 1–3: upload the exam, check what VARIA understood, choose the versions. */
import { useRef, useState } from "react";
import { FileDrop } from "@ui/components/FileDrop";
import { useExams } from "../../../exams/store";
import { readExam } from "../../../exams/llm";
import { readExamFiles } from "../../../exams/readFile";
import { SAMPLE_EXAMS } from "../../../exams/samples";
import { isAutoGraded, MAX_VERSIONS, typeLabel, type ExamQuestion } from "../../../exams/types";
import { parseRoster, versionCount } from "../../../exams/versions";
import { structuralProblems } from "../../../exams/wire";
import { QuestionEditor, QuestionView } from "./QuestionEditor";

// ------------------------------------------------------------------ 1. upload
export function UploadStep() {
  const { setExam, busy, setBusy, error } = useExams();
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const abort = useRef<AbortController | null>(null);

  async function go(get: (signal: AbortSignal) => Promise<{ text: string; documents?: { base64: string; mediaType: "application/pdf"; name: string }[]; names: string }>) {
    abort.current = new AbortController();
    const signal = abort.current.signal;
    setBusy("reading");
    try {
      const src = await get(signal);
      if (!src.text && !src.documents?.length) throw new Error("That file has no readable text.");
      const { exam, notes } = await readExam({ text: src.text, documents: src.documents, signal });
      setBusy("");
      setExam(exam, src.names, notes);
    } catch (e) {
      setBusy("", signal.aborted ? "" : (e as Error).message);
    }
  }

  if (busy === "reading") {
    return (
      <div className="ex-card ex-center" role="status" aria-live="polite">
        <div className="ex-spinner" aria-hidden="true" />
        <h2>Reading your exam…</h2>
        <p className="text-muted">VARIA is finding each question, what it tests and its answer. This usually takes under a minute.</p>
        <button type="button" className="btn btn-secondary" onClick={() => { abort.current?.abort(); setBusy(""); }}>Stop</button>
      </div>
    );
  }

  return (
    <div className="ex-stack">
      <FileDrop
        heading="Drop your exam here"
        text="Word, PDF, plain text, or a Canvas quiz export (.zip). Include the answer key if you have it; if not, VARIA works it out and tells you."
        accept=".docx,.pdf,.txt,.md,.zip"
        onFiles={(files) => go((signal) => readExamFiles(files, signal))}
        actions={
          <button type="button" className="btn btn-ghost" onClick={() => setShowPaste((v) => !v)}>
            {showPaste ? "Hide the paste box" : "Or paste the questions"}
          </button>
        }
      />
      {showPaste && (
        <div className="ex-card">
          <label className="field">
            <span>Paste your exam (questions and, if you have it, the answer key)</span>
            <textarea className="input" rows={10} value={paste} onChange={(e) => setPaste(e.target.value)} />
          </label>
          <button type="button" className="btn btn-primary" disabled={paste.trim().length < 20} onClick={() => go(async () => ({ text: paste, names: "Pasted text" }))}>
            Read these questions
          </button>
        </div>
      )}
      {error && <p className="ex-error" role="alert">{error}</p>}
      <div className="ex-card">
        <h3 className="ex-h3">New here? Try a sample exam first</h3>
        <p className="text-muted">See the whole thing work in about a minute. Nothing to upload.</p>
        <div className="ex-samples">
          {SAMPLE_EXAMS.map((s) => (
            <button key={s.id} type="button" className="ex-sample" onClick={() => setExam(structuredClone(s.exam), `Sample: ${s.label}`)}>
              <b>{s.label}</b>
              <span className="text-muted">{s.blurb}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="text-muted ex-privacy">Your exam stays in this browser. It is sent to Claude (Anthropic) only to read and write questions, and is not used to train models.</p>
    </div>
  );
}

// ------------------------------------------------------------------ 2. check
function QuestionRow({ q, n }: { q: ExamQuestion; n: number }) {
  const { updateQuestion, removeQuestion } = useExams();
  const [editing, setEditing] = useState(false);
  const problems = structuralProblems(q);
  return (
    <li className={`ex-card ex-qrow ${problems.length ? "is-warn" : ""}`}>
      <div className="ex-qrow-head">
        <span className="ex-qnum">{n}</span>
        <div className="ex-qrow-meta">
          <b>{q.skill || "What does this test?"}</b>
          <span className="text-muted">{typeLabel(q.type)} · {q.points} pt{q.points === 1 ? "" : "s"} · {q.difficulty}</span>
        </div>
        {!editing && (
          <div className="ex-qrow-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>Edit</button>
            <button type="button" className="btn btn-ghost" onClick={() => removeQuestion(q.id)} aria-label={`Remove question ${n}`}>Remove</button>
          </div>
        )}
      </div>
      {editing ? (
        <QuestionEditor q={q} onSave={(x) => { updateQuestion(q.id, x); setEditing(false); }} onCancel={() => setEditing(false)} />
      ) : (
        <QuestionView q={q} />
      )}
      {problems.length > 0 && !editing && <p className="ex-warn">{problems.join(" ")} Press Edit to fix it.</p>}
    </li>
  );
}

export function CheckStep() {
  const { exam, readNotes, source, updateExam, setStep } = useExams();
  if (!exam) return null;
  const pts = exam.questions.reduce((a, q) => a + q.points, 0);
  const auto = exam.questions.filter((q) => isAutoGraded(q.type)).length;
  const broken = exam.questions.filter((q) => structuralProblems(q).length).length;
  return (
    <div className="ex-stack">
      <div className="ex-card">
        <div className="ex-editor-row">
          <label className="field ex-grow">
            <span>Exam title</span>
            <input className="input" value={exam.title} onChange={(e) => updateExam({ title: e.target.value })} />
          </label>
          <label className="field ex-grow">
            <span>Course</span>
            <input className="input" value={exam.course} onChange={(e) => updateExam({ course: e.target.value })} />
          </label>
        </div>
        <p className="ex-summary">
          <b>{exam.questions.length} questions</b> · {pts} points · {auto} graded automatically, {exam.questions.length - auto} by hand
          <span className="text-muted"> · from {source}</span>
        </p>
        {readNotes && <p className="ex-note"><b>Please check:</b> {readNotes}</p>}
      </div>
      <p className="text-muted">Each question shows what VARIA thinks it tests and its answer. Fix anything that's wrong; the versions will test exactly these skills.</p>
      <ol className="ex-qlist">
        {exam.questions.map((q, i) => <QuestionRow key={q.id} q={q} n={i + 1} />)}
      </ol>
      <div className="ex-nav">
        <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>← Upload a different exam</button>
        <button type="button" className="btn btn-primary" disabled={!exam.questions.length || broken > 0} onClick={() => setStep(3)}>
          {broken ? `Fix ${broken} question${broken === 1 ? "" : "s"} first` : "Looks right: next →"}
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 3. plan
function estimateMinutes(questions: number, versions: number, changes: boolean): string {
  if (!changes) return "a few seconds";
  const rounds = Math.ceil(questions / 4) * Math.ceil(versions / 6);
  const lo = Math.max(1, Math.round(rounds * 0.6));
  const hi = Math.max(2, Math.round(rounds * 1.3));
  return `about ${lo}–${hi} minutes`;
}

export function PlanStep() {
  const { exam, plan, setPlan, setStep, make } = useExams();
  const [rosterText, setRosterText] = useState(plan.roster.join("\n"));
  if (!exam) return null;
  const n = versionCount(plan);
  const changes = plan.change.numbers || plan.change.context || plan.change.wording;
  const perVersion = plan.mode === "rotate" ? Math.ceil(Math.max(plan.students, plan.roster.length) / n) : 1;
  const box = (k: keyof typeof plan.change, label: string, hint: string) => (
    <label className="ex-check">
      <input type="checkbox" checked={plan.change[k]} onChange={(e) => setPlan({ change: { ...plan.change, [k]: e.target.checked } })} />
      <span><b>{label}</b><span className="text-muted"> {hint}</span></span>
    </label>
  );
  return (
    <div className="ex-stack">
      <div className="ex-card">
        <h3 className="ex-h3">How many versions?</h3>
        <div className="ex-choice-grid" role="radiogroup" aria-label="How many versions">
          <label className={`ex-choice ${plan.mode === "rotate" ? "is-on" : ""}`}>
            <input type="radio" name="mode" checked={plan.mode === "rotate"} onChange={() => setPlan({ mode: "rotate" })} />
            <b>A few versions to hand around</b>
            <span className="text-muted">Neighbours get different versions. Easiest to print and grade.</span>
          </label>
          <label className={`ex-choice ${plan.mode === "per-student" ? "is-on" : ""}`}>
            <input type="radio" name="mode" checked={plan.mode === "per-student"} onChange={() => setPlan({ mode: "per-student" })} />
            <b>One for every student</b>
            <span className="text-muted">No two students share an exam. Best online or for take-home exams.</span>
          </label>
        </div>
        <div className="ex-editor-row">
          <label className="field">
            <span>Students</span>
            <input className="input" type="number" min={1} max={500} value={plan.students} onChange={(e) => setPlan({ students: Math.max(1, Math.min(500, Number(e.target.value) || 1)) })} />
          </label>
          {plan.mode === "rotate" && (
            <label className="field">
              <span>Versions</span>
              <input className="input" type="number" min={2} max={MAX_VERSIONS} value={plan.versions} onChange={(e) => setPlan({ versions: Math.max(2, Math.min(MAX_VERSIONS, Number(e.target.value) || 2)) })} />
            </label>
          )}
        </div>
        <p className="ex-summary">
          <b>{n} versions</b>
          {plan.mode === "rotate" ? <> · about {perVersion} students per version</> : <> · one each</>}
          {plan.mode === "per-student" && plan.students > MAX_VERSIONS && <span className="ex-warn-inline"> · VARIA makes up to {MAX_VERSIONS}; extra students reuse them, never next to each other.</span>}
        </p>
      </div>

      <div className="ex-card">
        <h3 className="ex-h3">What may change between versions?</h3>
        <p className="text-muted">The skill, the difficulty and the length always stay the same. That part is VARIA's job.</p>
        {box("numbers", "Numbers and values", "(answers are recalculated)")}
        {box("context", "Names, places and scenarios", "(a different patient, company or setting)")}
        {box("wording", "The wording of the question", "(rephrased, same meaning)")}
        {box("choiceOrder", "Order of the answer choices", "(\"All of the above\" stays last)")}
        {box("questionOrder", "Order of the questions", "")}
        <label className="ex-check ex-check-sep">
          <input type="checkbox" checked={plan.keepOriginalAsA} onChange={(e) => setPlan({ keepOriginalAsA: e.target.checked })} />
          <span><b>Keep my original as Version A</b></span>
        </label>
        {!changes && <p className="ex-note">Only the order changes, so the versions will have the same questions in a different order. Tick "Numbers" or "Names" for truly different questions.</p>}
      </div>

      <details className="ex-card ex-details">
        <summary><b>Class list</b> <span className="text-muted">(optional: get a sheet of who gets which version)</span></summary>
        <label className="field">
          <span>Paste names, one per line (or the first column of a spreadsheet)</span>
          <textarea className="input" rows={6} value={rosterText} onChange={(e) => setRosterText(e.target.value)} onBlur={() => { const roster = parseRoster(rosterText); setPlan({ roster, ...(roster.length ? { students: roster.length } : {}) }); }} />
        </label>
        {plan.roster.length > 0 && <p className="text-muted">{plan.roster.length} names.</p>}
      </details>

      <div className="ex-nav">
        <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>← Back to the questions</button>
        <button type="button" className="btn btn-primary btn-lg" onClick={() => void make()}>
          Make my {n} versions
        </button>
      </div>
      <p className="text-muted ex-right">{exam.questions.length} questions × {n} versions · {estimateMinutes(exam.questions.length, n, changes)}. You can leave this page; VARIA keeps your work.</p>
    </div>
  );
}
