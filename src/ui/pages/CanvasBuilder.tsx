/* type-scale: applied */
/**
 * Build a Canvas assignment: talk (or type) to VARIA, which asks what it needs (points, due date,
 * how students submit, rubric…), then download one .imscc file and import it into Canvas.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Blueprint, BlueprintButton, Pill } from "@ui/components";
import { useWorkspace } from "@lib/store/workspace";
import { useSettings } from "@lib/store/settings";
import { EMPTY_SPEC, type CanvasAssignmentSpec, type SubmissionType } from "@lib/canvas/spec";
import { interviewTurn, type ChatTurn } from "@lib/canvas/interview";
import { buildCanvasPackage, packageFileName, validateSpec } from "@lib/canvas/cartridge";
import { CANVAS_IMPORT_STEPS, CANVAS_GUIDE_LINKS } from "@lib/canvas/importGuide";
import { MicButton } from "../../agents/ui/VoiceControls";

const STORE = "varia.canvas-builder";
const HELLO =
  "Hi! I'll help you build one assignment for Canvas. Tell me what students will do, or paste an assignment you already use. I'll ask about points, the due date, how they submit and a rubric, then you download one file and import it into your course.";

const SUBMIT_LABEL: Record<SubmissionType, string> = {
  online_text_entry: "Text entry",
  online_upload: "File upload",
  online_url: "Website URL",
  media_recording: "Media recording",
  on_paper: "On paper",
  none: "No submission",
};

function load(): { turns: ChatTurn[]; spec: CanvasAssignmentSpec; ready: boolean } {
  try {
    const v = JSON.parse(sessionStorage.getItem(STORE) || "null");
    if (v && Array.isArray(v.turns)) return v;
  } catch {
    /* storage unavailable */
  }
  return { turns: [], spec: { ...EMPTY_SPEC }, ready: false };
}

const fmtDate = (s: string | null) => {
  if (!s) return "—";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
};

export default function CanvasBuilder() {
  const initial = useMemo(load, []);
  const [turns, setTurns] = useState<ChatTurn[]>(initial.turns);
  const [spec, setSpec] = useState<CanvasAssignmentSpec>(initial.spec);
  const [ready, setReady] = useState(initial.ready);
  const [missing, setMissing] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState("");
  const abort = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const live = useSettings((s) => s.mode === "live");
  const ws = useWorkspace();
  const bp = ws.blueprints.find((b) => b.id === ws.activeBlueprintId) ?? null;

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ turns, spec, ready }));
    } catch {
      /* storage unavailable */
    }
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [turns, spec, ready]);

  async function send(message: string) {
    const m = message.trim();
    if (!m || busy) return;
    const next = [...turns, { role: "user" as const, content: m }];
    setTurns(next);
    setText("");
    setError("");
    setBusy(true);
    abort.current = new AbortController();
    try {
      const r = await interviewTurn(next, spec, abort.current.signal);
      setSpec(r.spec);
      setReady(r.ready);
      setMissing(r.missing);
      setTurns([...next, { role: "assistant", content: r.reply }]);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message || "Something went wrong. Try again.");
      setTurns(next);
    } finally {
      setBusy(false);
    }
  }

  function startFromVaria() {
    if (!bp) return;
    const rubric = bp.rubric.map((c) => `- ${c.name} (${c.points} points)${c.anchors ? `: top level "${c.anchors[3]}"` : ""}`).join("\n");
    void send(`Please build the Canvas assignment from the assignment I loaded in VARIA.\n\nTitle: ${bp.name}\n\nSkill it measures: ${bp.construct}\n\nTask as I wrote it:\n${bp.taskPrompt}\n\nRubric:\n${rubric}`);
  }

  function reset() {
    abort.current?.abort();
    setTurns([]);
    setSpec({ ...EMPTY_SPEC });
    setReady(false);
    setMissing([]);
    setDownloaded(false);
    setError("");
  }

  const problems = validateSpec(spec);
  const canDownload = !!spec.title.trim() && !!spec.instructionsMarkdown.trim();

  async function download() {
    const blob = await buildCanvasPackage(spec);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = packageFileName(spec);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setDownloaded(true);
    setTimeout(() => document.getElementById("canvas-steps")?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  }

  const rubricTotal = spec.rubric ? spec.rubric.criteria.reduce((a, c) => a + Math.max(0, ...c.ratings.map((r) => r.points)), 0) : 0;

  return (
    <div className="va-page" style={{ gap: 22 }}>
      <Blueprint className="va-dark" style={{ padding: "22px 26px" }}>
        <div className="va-kicker">Canvas</div>
        <h3 style={{ margin: "6px 0 8px" }}>Build a Canvas assignment by talking it through</h3>
        <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.6, maxWidth: "74ch" }}>
          Describe the assignment in your own words, or press the microphone and say it. VARIA asks what Canvas needs (points, due date, how students submit, a
          rubric), drafts the instructions for you, and gives you one file to import into your course. The steps to import it appear after you download.
        </p>
      </Blueprint>

      <div className="va-cb-grid">
        <Blueprint className="va-cb-chat" style={{ padding: 0 }}>
          <div className="va-cb-msgs" ref={scroller} aria-live="polite">
            <div className="va-cb-msg is-assistant"><ReactMarkdown remarkPlugins={[remarkGfm]}>{HELLO}</ReactMarkdown></div>
            {turns.length === 0 && (
              <div className="va-cb-starters">
                {bp && (
                  <button type="button" className="ag-starter" onClick={startFromVaria} disabled={busy || !live}>
                    Start from "{bp.name}" (loaded in VARIA)
                  </button>
                )}
                {["A 100-point case-study analysis, due in two weeks, Word or PDF upload", "A weekly reflection worth 10 points, text entry, every Friday"].map((q) => (
                  <button key={q} type="button" className="ag-starter" onClick={() => send(q)} disabled={busy || !live}>
                    {q}
                  </button>
                ))}
              </div>
            )}
            {turns.map((t, i) => (
              <div key={i} className={`va-cb-msg is-${t.role}`}>
                {t.role === "assistant" ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{t.content}</ReactMarkdown> : <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{t.content}</p>}
              </div>
            ))}
            {busy && <div className="va-cb-msg is-assistant va-cb-typing">Thinking…</div>}
            {error && <div className="va-cb-error" role="alert">{error}</div>}
            {!live && <div className="va-cb-error">Claude isn't connected on this site yet, so the builder can't run.</div>}
          </div>
          <form className="va-cb-composer" onSubmit={(e) => (e.preventDefault(), send(text))}>
            <MicButton persona="the Canvas builder" disabled={busy || !live} onMessage={(t) => setVoiceMsg(t)} onTranscript={(t) => send(t)} />
            <textarea
              className="input"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(text);
                }
              }}
              placeholder="Describe the assignment, answer a question, or paste an assignment… (Enter to send)"
              aria-label="Your message"
              disabled={!live}
            />
            {busy ? (
              <button type="button" className="btn btn-secondary" onClick={() => abort.current?.abort()}>Stop</button>
            ) : (
              <button type="submit" className="btn btn-primary" disabled={!text.trim() || !live}>Send</button>
            )}
          </form>
          {voiceMsg && <p className="va-cb-voice" role="status">{voiceMsg}</p>}
        </Blueprint>

        <div className="va-stack" style={{ gap: 16 }}>
          <Blueprint style={{ padding: "18px 20px" }}>
            <div className="va-row-flex" style={{ marginBottom: 8 }}>
              <h6 style={{ margin: 0 }}>Your assignment</h6>
              <span style={{ marginLeft: "auto" }}>{ready ? <Pill gate="pass">Ready</Pill> : <Pill gate="watch">{missing.length ? `Still needed: ${missing.slice(0, 3).join(", ")}` : "In progress"}</Pill>}</span>
            </div>
            <h5 style={{ margin: "0 0 10px" }}>{spec.title || <span className="text-muted">Untitled</span>}</h5>
            <dl className="va-cb-facts">
              <dt>Worth</dt><dd>{spec.gradingType === "points" ? `${spec.pointsPossible} points` : spec.gradingType.replace("_", " ")}</dd>
              <dt>Submit by</dt><dd>{spec.submissionTypes.map((t) => SUBMIT_LABEL[t]).join(", ")}{spec.allowedExtensions.length ? ` (${spec.allowedExtensions.join(", ")})` : ""}</dd>
              <dt>Due</dt><dd>{fmtDate(spec.dueAt)}</dd>
              {spec.unlockAt && (<><dt>Opens</dt><dd>{fmtDate(spec.unlockAt)}</dd></>)}
              {spec.lockAt && (<><dt>Closes</dt><dd>{fmtDate(spec.lockAt)}</dd></>)}
              <dt>Group</dt><dd>{spec.assignmentGroup}</dd>
              <dt>Attempts</dt><dd>{spec.allowedAttempts < 0 ? "Unlimited" : spec.allowedAttempts}</dd>
              <dt>Peer review</dt><dd>{spec.peerReviews ? "Yes" : "No"}</dd>
            </dl>
            {spec.instructionsMarkdown && (
              <details className="va-cb-details" open>
                <summary>Instructions students will see</summary>
                <div className="ag-md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{spec.instructionsMarkdown}</ReactMarkdown></div>
              </details>
            )}
            {spec.rubric && (
              <details className="va-cb-details">
                <summary>Rubric · {spec.rubric.criteria.length} criteria · {rubricTotal} points{spec.rubric.useForGrading ? " · used for grading" : ""}</summary>
                <div className="ag-table-wrap">
                  <table className="va-cb-rubric">
                    <tbody>
                      {spec.rubric.criteria.map((c, i) => (
                        <tr key={i}>
                          <th>{c.description}</th>
                          {c.ratings.map((r, k) => (
                            <td key={k}><b>{r.points}</b> {r.description}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
            {problems.length > 0 && canDownload && (
              <ul className="va-cb-problems">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
            )}
            <div className="va-btn-row" style={{ marginTop: 14 }}>
              <BlueprintButton onClick={download} disabled={!canDownload}>
                Download for Canvas
              </BlueprintButton>
              <button type="button" className="btn btn-ghost" onClick={reset}>Start over</button>
            </div>
            <p className="va-muted-12" style={{ margin: "8px 0 0" }}>
              One <span className="va-mono">.imscc</span> file (a Canvas import package) with the assignment, its settings and rubric, plus a how-to-import note inside.
            </p>
          </Blueprint>

          <Blueprint id="canvas-steps" style={{ padding: "18px 20px" }} className={downloaded ? "va-cb-steps is-highlight" : "va-cb-steps"}>
            <h6 style={{ margin: "0 0 10px" }}>{downloaded ? "Downloaded. Now import it into Canvas" : "How to put it in Canvas"}</h6>
            <ol className="va-cb-steplist">
              {CANVAS_IMPORT_STEPS.map((s, i) => (
                <li key={i}>
                  <b>{s.title}</b>
                  <span>{s.detail}</span>
                </li>
              ))}
            </ol>
            <p className="va-muted-12" style={{ margin: "10px 0 0" }}>
              Instructure's guides:{" "}
              {CANVAS_GUIDE_LINKS.map((l, i) => (
                <span key={l.url}>
                  {i > 0 && " · "}
                  <a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
                </span>
              ))}
            </p>
          </Blueprint>
        </div>
      </div>
    </div>
  );
}
