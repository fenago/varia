/** Canvas download: Classic or New Quizzes, one quiz per version or one mixed quiz, with the import steps. */
import { useState } from "react";
import { downloadBlob } from "@lib/release/versionsZip";
import { buildCanvasQuizPackage, canvasQuizWarnings, type CanvasQuizMode } from "../../../exams/qti";
import { canvasQuizGuide } from "../../../exams/canvasQuizGuide";
import type { Exam, ExamVersion } from "../../../exams/types";

export function CanvasExport({ exam, versions }: { exam: Exam; versions: ExamVersion[] }) {
  const [kind, setKind] = useState<"classic" | "newQuizzes">("classic");
  const [mode, setMode] = useState<CanvasQuizMode>("per-version");
  const [shown, setShown] = useState(false);
  const warnings = canvasQuizWarnings(versions);
  const guide = canvasQuizGuide(mode);
  return (
    <div className="ex-dl">
      <b>Canvas quizzes</b>
      <p className="text-muted">A file you import into your Canvas course. Works with Classic Quizzes and New Quizzes.</p>
      <div className="ex-seg" role="radiogroup" aria-label="Canvas quiz type">
        <label className={kind === "classic" ? "is-on" : ""}><input type="radio" checked={kind === "classic"} onChange={() => setKind("classic")} /> Classic Quizzes</label>
        <label className={kind === "newQuizzes" ? "is-on" : ""}><input type="radio" checked={kind === "newQuizzes"} onChange={() => setKind("newQuizzes")} /> New Quizzes</label>
      </div>
      <div className="ex-seg" role="radiogroup" aria-label="How students get versions">
        <label className={mode === "per-version" ? "is-on" : ""}><input type="radio" checked={mode === "per-version"} onChange={() => setMode("per-version")} /> One quiz per version</label>
        <label className={mode === "mixed" ? "is-on" : ""}><input type="radio" checked={mode === "mixed"} onChange={() => setMode("mixed")} /> One quiz, mixed per student</label>
      </div>
      {warnings.length > 0 && <p className="ex-warn">{warnings.slice(0, 3).join(" ")}{warnings.length > 3 ? ` (+${warnings.length - 3} more)` : ""}</p>}
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => {
          const pkg = buildCanvasQuizPackage(exam, versions, { mode });
          downloadBlob(pkg.blob, pkg.filename);
          setShown(true);
        }}
      >
        Download for Canvas
      </button>
      <details className="ex-details" open={shown}>
        <summary>How to put it in Canvas ({kind === "classic" ? "Classic Quizzes" : "New Quizzes"})</summary>
        <ol className="ex-steps">
          {(kind === "classic" ? guide.classic : guide.newQuizzes).map((s) => <li key={s.title}><b>{s.title}.</b> {s.detail}</li>)}
        </ol>
        <p><b>{mode === "mixed" ? "Then: every student gets a random mix" : "Then: give each student their version"}</b></p>
        <ol className="ex-steps">
          {(kind === "classic" ? guide.assign.classic : guide.assign.newQuizzes).map((s) => <li key={s.title}><b>{s.title}.</b> {s.detail}</li>)}
        </ol>
        {guide.notes.length > 0 && <ul className="ex-notes">{guide.notes.map((n) => <li key={n} className="text-muted">{n}</li>)}</ul>}
        <p className="ex-small">{guide.links.map((l, i) => <span key={l.url}>{i ? " · " : ""}<a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a></span>)}</p>
      </details>
    </div>
  );
}
