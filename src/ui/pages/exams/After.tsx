/** After the exam: upload scores by version → did any version run harder? */
import { useState } from "react";
import { FileDrop } from "@ui/components/FileDrop";
import { downloadBlob } from "@lib/release/versionsZip";
import { useExams } from "../../../exams/store";
import { fairnessReport, parseScores, type FairnessReport, type ScoreRow } from "../../../exams/fairness";

function adjustedCsv(rows: ScoreRow[], r: FairnessReport): string {
  const adj = new Map(r.stats.map((s) => [s.version, s.adjust]));
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return ["student,version,score,adjustment,adjusted_score", ...rows.map((x) => [cell(x.student ?? ""), x.version, x.score, (adj.get(x.version) ?? 0).toFixed(2), (x.score + (adj.get(x.version) ?? 0)).toFixed(2)].join(","))].join("\n");
}

export function AfterStep() {
  const { exam, setAfter } = useExams();
  const total = exam?.questions.reduce((a, q) => a + q.points, 0) ?? 100;
  const [max, setMax] = useState(total);
  const [rows, setRows] = useState<ScoreRow[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [paste, setPaste] = useState("");
  const report = rows.length ? fairnessReport(rows, max) : null;
  const top = report ? Math.max(...report.stats.map((s) => s.mean), 1) : 1;

  const load = (csv: string) => {
    const r = parseScores(csv);
    setRows(r.rows);
    setProblems(r.problems);
  };

  return (
    <div className="ex-stack">
      <div className="ex-card">
        <h2 className="ex-h2">Was every version fair?</h2>
        <p className="text-muted">
          Upload the scores with each student's version. Use the "Scores sheet" from your Word download, or any spreadsheet saved as CSV with a <b>version</b> column and a <b>score</b> column. Scores stay in this browser.
        </p>
        <FileDrop heading="Drop the scores file (CSV)" text="One row per student: version and score (the student's name is optional)." accept=".csv,.txt" onFiles={async (f) => load(await f[0].text())} />
        <details className="ex-details">
          <summary>Or paste the scores</summary>
          <textarea className="input" rows={6} placeholder={"version,score\nA,82\nB,77\n…"} value={paste} onChange={(e) => setPaste(e.target.value)} />
          <button type="button" className="btn btn-secondary" disabled={!paste.trim()} onClick={() => load(paste)}>Use these scores</button>
        </details>
        <label className="field ex-narrow">
          <span>The exam is out of</span>
          <input className="input" type="number" min={1} value={max} onChange={(e) => setMax(Math.max(1, Number(e.target.value) || 1))} />
        </label>
        {problems.map((p) => <p key={p} className="ex-warn">{p}</p>)}
      </div>

      {report && (
        <>
          <div className={`ex-status ${report.verdict === "uneven" ? "is-look" : report.verdict === "fair" ? "is-ok" : ""}`} role="status">
            <span className="ex-status-icon" aria-hidden="true">{report.verdict === "fair" ? "✅" : report.verdict === "uneven" ? "⚠️" : "ℹ️"}</span>
            <div>
              <h2>{report.verdict === "fair" ? "The versions were fair" : report.verdict === "uneven" ? "One version ran harder" : "Not enough scores yet"}</h2>
              <p>{report.message}</p>
            </div>
          </div>
          <div className="ex-card">
            <h3 className="ex-h3">Average score by version</h3>
            <div className="ex-bars" role="img" aria-label="Average score by version">
              {report.stats.map((s) => (
                <div key={s.version} className="ex-barrow">
                  <span className="ex-barrow-k">Version {s.version}</span>
                  <span className="ex-barrow-bar"><i style={{ width: `${(100 * s.mean) / top}%` }} /></span>
                  <span className="ex-barrow-v">{s.mean.toFixed(1)} <span className="text-muted">(n = {s.n})</span></span>
                </div>
              ))}
            </div>
            <table className="ex-table">
              <thead>
                <tr><th>Version</th><th>Students</th><th>Average</th><th>Spread (SD)</th><th>Adjustment to match the overall average</th></tr>
              </thead>
              <tbody>
                {report.stats.map((s) => (
                  <tr key={s.version}><td>{s.version}</td><td>{s.n}</td><td>{s.mean.toFixed(1)}</td><td>{s.sd.toFixed(1)}</td><td>{s.adjust >= 0 ? "+" : ""}{s.adjust.toFixed(1)}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="text-muted ex-small">
              Overall average {report.overall.toFixed(1)} of {max} across {report.n} students. One-way ANOVA: F = {report.f.toFixed(2)}, p = {report.p < 0.001 ? "< 0.001" : report.p.toFixed(3)}. An adjustment is only suggested when a version differs by more than chance and by at least 3% of the exam; with small classes, use judgement.
            </p>
            {report.verdict === "uneven" && (
              <button type="button" className="btn btn-secondary" onClick={() => downloadBlob(new Blob([adjustedCsv(rows, report)], { type: "text/csv" }), "scores-with-adjustment.csv")}>
                Download scores with the suggested adjustment (CSV)
              </button>
            )}
          </div>
        </>
      )}
      <div className="ex-nav">
        <button type="button" className="btn btn-secondary" onClick={() => setAfter(false)}>← Back to the versions</button>
      </div>
    </div>
  );
}
