/** Show one question compactly, and edit it in place (type, points, skill, text, answer key). */
import { useState } from "react";
import { QUESTION_TYPES, typeLabel, type ExamQuestion, type QuestionType } from "../../../exams/types";
import { structuralProblems } from "../../../exams/wire";

const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Change a question's format, keeping what still makes sense. */
export function retype(q: ExamQuestion, t: QuestionType): ExamQuestion {
  const out: ExamQuestion = { ...q, type: t };
  delete out.choices; delete out.pairs; delete out.answers; delete out.numeric;
  if (t === "true_false") out.choices = [{ text: "True", correct: true }, { text: "False", correct: false }];
  else if (t === "multiple_choice" || t === "multiple_answers") out.choices = q.choices?.length && q.type !== "true_false" ? q.choices : [{ text: "", correct: true }, { text: "", correct: false }, { text: "", correct: false }, { text: "", correct: false }];
  else if (t === "matching") out.pairs = q.pairs?.length ? q.pairs : [{ left: "", right: "" }, { left: "", right: "" }];
  else if (t === "fill_blank") out.answers = q.answers?.length ? q.answers : q.numeric ? [String(q.numeric.answer)] : [""];
  else if (t === "numeric") out.numeric = q.numeric ?? { answer: Number(q.answers?.[0]) || 0, tolerance: 0 };
  return out;
}

/** The question as students see it, plus the key. */
export function QuestionView({ q, showKey = true, compact = false }: { q: ExamQuestion; showKey?: boolean; compact?: boolean }) {
  return (
    <div className={`ex-q ${compact ? "is-compact" : ""}`}>
      <div className="ex-q-stem">{q.stem}</div>
      {q.choices && (
        <ol className="ex-q-choices">
          {q.choices.map((c, i) => (
            <li key={i} className={showKey && c.correct ? "is-key" : ""}>
              <span className="ex-q-letter">{L[i]}</span> {c.text}
              {showKey && c.correct && <span className="ex-q-tick" aria-label="correct answer"> ✓</span>}
            </li>
          ))}
        </ol>
      )}
      {q.pairs && (
        <table className="ex-q-pairs">
          <tbody>
            {q.pairs.map((p, i) => (
              <tr key={i}>
                <td>{p.left}</td>
                <td aria-hidden="true">→</td>
                <td>{showKey ? p.right : "…"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {showKey && q.type === "numeric" && q.numeric && (
        <div className="ex-q-key">Answer: <b>{q.numeric.answer}</b>{q.numeric.tolerance ? ` (± ${q.numeric.tolerance})` : ""}</div>
      )}
      {showKey && q.type === "fill_blank" && <div className="ex-q-key">Answer: <b>{(q.answers ?? []).join(" or ")}</b></div>}
      {showKey && q.modelAnswer && (
        <details className="ex-q-model">
          <summary>{["short_answer", "essay", "problem", "case"].includes(q.type) ? "What a full-credit answer includes" : "Worked solution"}</summary>
          <p>{q.modelAnswer}</p>
        </details>
      )}
    </div>
  );
}

/** Full editor. Calls onChange with the edited question; onDone closes. */
export function QuestionEditor({ q, onSave, onCancel, lockType = false }: { q: ExamQuestion; onSave: (q: ExamQuestion) => void; onCancel: () => void; lockType?: boolean }) {
  const [d, setD] = useState<ExamQuestion>(q);
  const problems = structuralProblems(d);
  const set = (patch: Partial<ExamQuestion>) => setD((x) => ({ ...x, ...patch }));
  const id = `qe-${q.id}`;
  return (
    <div className="ex-editor">
      <div className="ex-editor-row">
        {!lockType && (
          <label className="field">
            <span>Format</span>
            <select className="input" value={d.type} onChange={(e) => setD(retype(d, e.target.value as QuestionType))}>
              {QUESTION_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
        )}
        <label className="field ex-editor-points">
          <span>Points</span>
          <input className="input" type="number" min={0} step={0.5} value={d.points} onChange={(e) => set({ points: Math.max(0, Number(e.target.value) || 0) })} />
        </label>
        {!lockType && (
          <label className="field">
            <span>Difficulty</span>
            <select className="input" value={d.difficulty} onChange={(e) => set({ difficulty: e.target.value as ExamQuestion["difficulty"] })}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        )}
      </div>
      {!lockType && (
        <label className="field">
          <span>What it tests</span>
          <input className="input" value={d.skill} onChange={(e) => set({ skill: e.target.value })} />
        </label>
      )}
      <label className="field">
        <span>Question</span>
        <textarea className="input" rows={Math.min(10, 2 + Math.ceil(d.stem.length / 90))} value={d.stem} onChange={(e) => set({ stem: e.target.value })} />
      </label>
      {d.choices && (
        <fieldset className="ex-editor-choices">
          <legend>Answer choices · tick the correct {d.type === "multiple_answers" ? "ones" : "one"}</legend>
          {d.choices.map((c, i) => (
            <div key={i} className="ex-editor-choice">
              <input
                type={d.type === "multiple_answers" ? "checkbox" : "radio"}
                name={`${id}-key`}
                checked={c.correct}
                aria-label={`Choice ${L[i]} is correct`}
                onChange={() => set({ choices: d.choices!.map((x, j) => ({ ...x, correct: d.type === "multiple_answers" ? (j === i ? !x.correct : x.correct) : j === i })) })}
              />
              <span className="ex-q-letter">{L[i]}</span>
              <input className="input" value={c.text} disabled={d.type === "true_false"} onChange={(e) => set({ choices: d.choices!.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
              {d.type !== "true_false" && d.choices!.length > 2 && (
                <button type="button" className="btn btn-ghost" onClick={() => set({ choices: d.choices!.filter((_, j) => j !== i) })} aria-label={`Remove choice ${L[i]}`}>✕</button>
              )}
            </div>
          ))}
          {d.type !== "true_false" && d.choices.length < 8 && (
            <button type="button" className="btn btn-ghost" onClick={() => set({ choices: [...d.choices!, { text: "", correct: false }] })}>+ Add a choice</button>
          )}
        </fieldset>
      )}
      {d.pairs && (
        <fieldset className="ex-editor-choices">
          <legend>Pairs (left item and its correct match)</legend>
          {d.pairs.map((p, i) => (
            <div key={i} className="ex-editor-choice">
              <input className="input" value={p.left} aria-label={`Left item ${i + 1}`} onChange={(e) => set({ pairs: d.pairs!.map((x, j) => (j === i ? { ...x, left: e.target.value } : x)) })} />
              <span aria-hidden="true">→</span>
              <input className="input" value={p.right} aria-label={`Match for item ${i + 1}`} onChange={(e) => set({ pairs: d.pairs!.map((x, j) => (j === i ? { ...x, right: e.target.value } : x)) })} />
            </div>
          ))}
          <button type="button" className="btn btn-ghost" onClick={() => set({ pairs: [...d.pairs!, { left: "", right: "" }] })}>+ Add a pair</button>
        </fieldset>
      )}
      {d.type === "fill_blank" && (
        <label className="field">
          <span>Accepted answers (separate with |)</span>
          <input className="input" value={(d.answers ?? []).join(" | ")} onChange={(e) => set({ answers: e.target.value.split("|").map((s) => s.trim()) })} />
        </label>
      )}
      {d.type === "numeric" && d.numeric && (
        <div className="ex-editor-row">
          <label className="field">
            <span>Correct answer</span>
            <input className="input" type="number" step="any" value={d.numeric.answer} onChange={(e) => set({ numeric: { ...d.numeric!, answer: Number(e.target.value) } })} />
          </label>
          <label className="field">
            <span>Allowed margin (±)</span>
            <input className="input" type="number" step="any" min={0} value={d.numeric.tolerance} onChange={(e) => set({ numeric: { ...d.numeric!, tolerance: Math.abs(Number(e.target.value) || 0) } })} />
          </label>
        </div>
      )}
      <label className="field">
        <span>{["short_answer", "essay", "problem", "case"].includes(d.type) ? "What a full-credit answer includes" : "Explanation or worked solution (optional)"}</span>
        <textarea className="input" rows={3} value={d.modelAnswer ?? ""} onChange={(e) => set({ modelAnswer: e.target.value })} />
      </label>
      {problems.length > 0 && <p className="ex-warn" role="status">{problems.join(" ")}</p>}
      <div className="va-btn-row">
        <button type="button" className="btn btn-primary" onClick={() => onSave({ ...d, answers: d.answers?.filter(Boolean) })}>Save</button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <span className="text-muted ex-editor-type">{typeLabel(d.type)}</span>
      </div>
    </div>
  );
}
