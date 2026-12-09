/* type-scale: applied */
/**
 * Skills to courses (/jobs): a job description, a test or a problem → Claude lists the skills it
 * needs (you edit them) → Claude searches each chosen college's website for real courses and their
 * learning outcomes → which courses teach each skill at each college, the gaps, and an optional
 * proposed course for the gaps.
 * One question per screen. Plain words. State is kept in localStorage (src/lib/jobs/store.ts).
 */
import { useEffect, useRef, useState } from "react";
import { Blueprint, BlueprintButton, FileDrop, Pill } from "@ui/components";
import { useSettings } from "@lib/store/settings";
import { parseFiles } from "@lib/ingest";
import { downloadBlob } from "@lib/release/versionsZip";
import { useJobs } from "@lib/jobs/store";
import { SAMPLE_JOB, SAMPLE_MARKETING, COLLEGE_PICKS, MAX_COLLEGES } from "@lib/jobs/sample";
import { normalizeDomain } from "@lib/jobs/tools";
import { acrossSentence, cellLevel, collegesCsv, courseLabel, coursesFor, fileStem, gapsEverywhere, orderedCourses, skillCoverage, summarize } from "@lib/jobs/coverage";
import { canSearchDomain, draftCourse, extractSkills, findCoursesAt, friendlyError, gapSkills, SOURCE_TEXT, type SearchProgress } from "@lib/jobs/claude";
import { jobReportDocx } from "@lib/jobs/report";
import { BLOOM, bloomName, hasGraph, learningStages } from "@lib/jobs/learngraph";
import type { College, CoverageLevel, Findings, JobSkill, SkillKind, SourceKind } from "@lib/jobs/types";
import { qtiZipToText } from "../../exams/readFile";
import { SAMPLE_EXAMS } from "../../exams/samples";
import type { Exam } from "../../exams/types";
import "../styles/jobs.css";
import { runId, saveRun } from "@lib/jobs/courseCache";

type Busy = null | "reading" | "skills" | "courses" | "draft";

const KIND_LABEL: Record<SkillKind, string> = { technical: "Technical skill", professional: "Professional skill", credential: "Credential or license" };
const LEVEL_TEXT: Record<CoverageLevel, string> = { strong: "Strong", partial: "Partial", none: "Not covered" };
const STEPS = [
  { key: "job", label: "Start from" },
  { key: "skills", label: "Skills and colleges" },
  { key: "results", label: "Matching courses" },
] as const;

const SOURCES: { kind: SourceKind; label: string; hint: string }[] = [
  { kind: "job", label: "A job description", hint: "Paste or upload the posting: what the person will do, what they need, what's preferred." },
  { kind: "exam", label: "A test or exam", hint: "Paste or upload the test: Word, PDF, text, or a Canvas quiz export (.zip). Include all the questions." },
  { kind: "problem", label: "A problem or assignment", hint: "Paste or upload the problem, case or assignment, with its rubric if it has one." },
];

/** Required/preferred wording differs by source. */
const REQ_LABEL: Record<SourceKind, [string, string]> = { job: ["Required", "Preferred"], exam: ["Assessed directly", "Supporting"], problem: ["Needed directly", "Supporting"] };

function examText(e: Exam): string {
  const L = "ABCDEFGHIJ";
  return [e.title, e.course, e.instructions, ...e.questions.map((q, i) => [`${i + 1}. ${q.stem}`, ...(q.choices ?? []).map((c, k) => `   ${L[k]}. ${c.text}`), ...(q.pairs ?? []).map((p) => `   ${p.left} — ${p.right}`)].join("\n"))].filter(Boolean).join("\n\n");
}

/** One-click examples: a source, the colleges to search, and everything else runs on its own. */
const EXAMPLES: { id: string; title: string; what: string; kind: SourceKind; text: () => string; colleges: string[] }[] = [
  { id: "nursing", title: "Nursing", what: "A nursing midterm test", kind: "exam", text: () => examText(SAMPLE_EXAMS.find((e) => e.id === "nursing")!.exam), colleges: ["mdc.edu", "broward.edu"] },
  { id: "data", title: "Data Analytics", what: "A junior data analyst job posting", kind: "job", text: () => SAMPLE_JOB, colleges: ["mdc.edu", "valenciacollege.edu"] },
  { id: "marketing", title: "Marketing", what: "A marketing class project: a café launch plan", kind: "problem", text: () => SAMPLE_MARKETING, colleges: ["mdc.edu", "fiu.edu"] },
];

type CollegeRun = { status: "searching"; progress: SearchProgress | null } | { status: "done" } | { status: "error"; error: string };

function LevelMark({ level }: { level: CoverageLevel }) {
  if (level === "none") return <span className="jm-none" aria-label="Not covered">–</span>;
  return (
    <span className={`jm-mark is-${level}`} title={LEVEL_TEXT[level]}>
      <span aria-hidden="true">{level === "strong" ? "●" : "◐"}</span> {LEVEL_TEXT[level]}
    </span>
  );
}

function useElapsed(running: boolean): number {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t0 = Date.now();
    setS(0);
    const id = setInterval(() => setS(Math.round((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
  }, [running]);
  return s;
}

export default function JobMatch() {
  const st = useJobs();
  const live = useSettings((s) => s.mode === "live");
  useSettings((s) => s.apiKey); // re-render when a key is pasted (canSearchDomain reads it)
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState("");
  const [runs, setRuns] = useState<Record<string, CollegeRun>>({});
  const [exampleRunning, setExampleRunning] = useState("");
  const [newName, setNewName] = useState("");
  const [newDomain, setNewDomain] = useState("");
  const abort = useRef<AbortController | null>(null);
  const elapsed = useElapsed(busy === "courses" || busy === "skills" || busy === "draft");

  useEffect(() => () => abort.current?.abort(), []);

  const blocked = st.colleges.filter((c) => !canSearchDomain(c.domain));
  const domainOk = st.colleges.length > 0 && blocked.length === 0;
  const stepIndex = STEPS.findIndex((s) => s.key === st.step);
  const src = SOURCE_TEXT[st.sourceKind];
  const req = REQ_LABEL[st.sourceKind];
  const active: College = st.colleges.find((c) => c.domain === st.activeCollege) ?? st.colleges[0] ?? { name: "", domain: "" };
  const activeFindings = st.findings.find((f) => f.college.domain === active.domain) ?? null;

  function begin(kind: Busy) {
    abort.current?.abort();
    abort.current = new AbortController();
    setBusy(kind);
    setError("");
    return abort.current.signal;
  }

  async function onFiles(files: File[]) {
    const signal = begin("reading");
    try {
      const zips = files.filter((f) => /\.zip$/i.test(f.name));
      const rest = files.filter((f) => !/\.zip$/i.test(f.name));
      let zipText = "";
      for (const z of zips) zipText += qtiZipToText(new Uint8Array(await z.arrayBuffer())) + "\n\n";
      const parsed = rest.length ? await parseFiles(rest, "jobs", { signal }) : { sources: [] as { text?: string }[] };
      const text = (zipText + parsed.sources
        .map((s) => s.text ?? "")
        .filter(Boolean)
        .join("\n\n"))
        .trim();
      if (!text) setError(`We couldn't read any text in that file. Try pasting the ${src.noun} instead.`);
      else st.set({ jobText: text });
    } catch (e) {
      setError(e instanceof Error && /quiz export/.test(e.message) ? e.message : "We couldn't read that file. Word, PDF, plain-text or a Canvas quiz export (.zip) work best, or paste the text instead.");
    } finally {
      setBusy(null);
    }
  }

  async function runSkills(): Promise<boolean> {
    const signal = begin("skills");
    const { jobText, sourceKind } = useJobs.getState();
    try {
      const r = await extractSkills(jobText, signal, sourceKind);
      st.set({ jobTitle: r.jobTitle, employer: r.employer, skills: r.skills, findings: [], draft: null, step: "skills" });
      return true;
    } catch (e) {
      setError(friendlyError(e));
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function runExample(ex: (typeof EXAMPLES)[number]) {
    const colleges = ex.colleges.map((d) => ({ ...COLLEGE_PICKS.find((c) => c.domain === d)! }));
    st.set({ step: "job", sourceKind: ex.kind, jobText: ex.text(), colleges, activeCollege: "", skills: [], findings: [], draft: null, jobTitle: "", employer: "" });
    setExampleRunning(ex.title);
    try {
      if (await runSkills()) await runCourses();
    } finally {
      setExampleRunning("");
    }
  }

  async function runCourses(only?: College[], fresh = false) {
    const st = useJobs.getState();
    const targets = only ?? st.colleges;
    const keep = only ? st.findings.filter((f) => !targets.some((c) => c.domain === f.college.domain)) : [];
    st.set({ step: "results", findings: keep, draft: null, activeCollege: targets.length === 1 && only ? targets[0].domain : st.colleges.length > 1 ? "" : st.colleges[0]?.domain ?? "" });
    const signal = begin("courses");
    setRuns(Object.fromEntries(targets.map((c) => [c.domain, { status: "searching", progress: null } as CollegeRun])));
    const order = (fs: Findings[]) => st.colleges.map((c) => fs.find((f) => f.college.domain === c.domain)).filter((f): f is Findings => !!f);
    try {
      await findCoursesAt(
        st.skills.filter((s) => s.name.trim()),
        targets,
        st.jobTitle,
        (domain, p) => setRuns((r) => ({ ...r, [domain]: { status: "searching", progress: p } })),
        (domain, res) => {
          if ("error" in res) setRuns((r) => ({ ...r, [domain]: { status: "error", error: res.error } }));
          else {
            setRuns((r) => ({ ...r, [domain]: { status: "done" } }));
            const cur = useJobs.getState().findings.filter((f) => f.college.domain !== domain);
            useJobs.getState().set({ findings: order([...cur, res]) });
            const now = useJobs.getState();
            const kept = now.skills.filter((k) => k.name.trim());
            void saveRun({ id: runId(now.jobTitle, kept), savedAt: new Date().toISOString(), jobTitle: now.jobTitle, employer: now.employer, sourceKind: now.sourceKind, skills: kept, findings: now.findings });
          }
        },
        signal,
        fresh,
      );
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  async function runDraft() {
    const gaps = activeFindings ? gapSkills(st.skills, activeFindings) : gapsEverywhere(st.skills, st.findings);
    if (!gaps.length) return;
    const signal = begin("draft");
    try {
      const d = await draftCourse(gaps, st.jobTitle, st.employer, activeFindings ? active : (st.colleges[0] ?? active), activeFindings, signal);
      st.set({ draft: d });
      setTimeout(() => document.getElementById("jm-draft")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  function stop() {
    abort.current?.abort();
  }

  function updateSkill(id: string, patch: Partial<JobSkill>) {
    st.set({ skills: st.skills.map((s) => (s.id === id ? { ...s, ...patch } : s)), findings: [], draft: null });
  }
  function addSkill() {
    const n = st.skills.reduce((m, s) => Math.max(m, Number(s.id.replace(/\D/g, "")) || 0), 0) + 1;
    st.set({ skills: [...st.skills, { id: `s${n}`, name: "", description: "", kind: "technical", required: true, quote: "" }], findings: [], draft: null });
    setTimeout(() => document.querySelector<HTMLInputElement>(`#jm-skill-s${n}`)?.focus(), 50);
  }

  const [collegeError, setCollegeError] = useState("");
  function addCollege(c: College) {
    if (st.colleges.length >= MAX_COLLEGES || st.colleges.some((x) => x.domain === c.domain)) return;
    st.set({ colleges: [...st.colleges, c], findings: [], draft: null });
  }
  function addTyped() {
    const d = normalizeDomain(newDomain);
    if (!d) return setCollegeError("Enter the college's website, e.g. broward.edu.");
    if (!canSearchDomain(d)) return setCollegeError(`On this site we can search college websites ending in .edu. To search ${d}, paste your own Claude key in Setup.`);
    setCollegeError("");
    addCollege({ name: newName.trim() || d, domain: d });
    setNewName("");
    setNewDomain("");
  }
  function removeCollege(domain: string) {
    st.set({ colleges: st.colleges.filter((c) => c.domain !== domain), findings: [], draft: null });
  }

  async function downloadDocx() {
    const blob = await jobReportDocx(st);
    downloadBlob(blob, `${fileStem(st.jobTitle, st.colleges)}.docx`);
  }
  function downloadCsv() {
    downloadBlob(new Blob(["﻿" + collegesCsv(st.skills, st.findings)], { type: "text/csv;charset=utf-8" }), `${fileStem(st.jobTitle, st.colleges)}.csv`);
  }

  const notConnected = !live ? (
    <p className="jm-error" role="status">
      Claude isn't connected on this site yet, so this can't run. Ask the site owner, or paste your own key in <a href="/settings">Setup</a>.
    </p>
  ) : null;
  const errorBox = error ? (
    <p className="jm-error" role="alert">
      {error}
    </p>
  ) : null;
  const working = (label: string) => (
    <div className="jm-working" role="status" aria-live="polite">
      <span className="jm-spinner" aria-hidden="true" />
      <span>
        {label}
        {elapsed > 2 ? <span className="jm-muted"> · {elapsed}s</span> : null}
      </span>
      <button type="button" className="btn btn-secondary" onClick={stop}>
        Stop
      </button>
    </div>
  );

  const validSkills = st.skills.filter((s) => s.name.trim());

  return (
    <div className="va-page jm-page">
      <Blueprint className="va-dark" style={{ padding: "20px 24px" }}>
        <div className="va-kicker">Employers & programs</div>
        <h3 style={{ margin: "6px 0 8px" }}>Skills to courses</h3>
        <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.6, maxWidth: "72ch" }}>
          Start from a job description, a test or a problem. We list the skills it takes, then look up real courses and their learning outcomes on each college's own website, and show
          which courses teach each skill and where the gaps are.
        </p>
      </Blueprint>

      <ol className="jm-steps" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s.key} className={i === stepIndex ? "is-current" : i < stepIndex ? "is-done" : ""} aria-current={i === stepIndex ? "step" : undefined}>
            <span className="jm-step-n">{i < stepIndex ? "✓" : i + 1}</span> {s.label}
          </li>
        ))}
      </ol>

      {st.step === "job" && (
        <section className="va-stack" style={{ gap: 16 }} aria-labelledby="jm-h-job">
          <div className="jm-examples" aria-labelledby="jm-h-ex">
            <h4 id="jm-h-ex" className="jm-h5" style={{ margin: 0 }}>
              Try an example: one click runs it all
            </h4>
            <div className="jm-example-grid">
              {EXAMPLES.map((ex) => (
                <button key={ex.id} type="button" className="jm-example" disabled={!live || !!busy} onClick={() => runExample(ex)}>
                  <b>{ex.title}</b>
                  <span>{ex.what}</span>
                  <span className="jm-muted">Courses at {ex.colleges.map((d) => COLLEGE_PICKS.find((c) => c.domain === d)!.name).join(" and ")}</span>
                </button>
              ))}
            </div>
            {exampleRunning && busy === "skills" ? (
              working(`${exampleRunning} example: reading ${src.the} and listing the skills it takes…`)
            ) : (
              <p className="jm-muted" style={{ margin: 0 }}>Takes two to four minutes. You'll see the skills, then each college being searched, then the results.</p>
            )}
            {exampleRunning ? null : errorBox}
          </div>
          <h4 id="jm-h-job" className="jm-q">
            Or start from your own
          </h4>
          <div className="jm-seg" role="radiogroup" aria-label="What are you starting from?">
            {SOURCES.map((o) => (
              <label key={o.kind} className={st.sourceKind === o.kind ? "is-on" : ""}>
                <input type="radio" name="jm-source" checked={st.sourceKind === o.kind} onChange={() => st.set({ sourceKind: o.kind, skills: [], findings: [], draft: null })} /> {o.label}
              </label>
            ))}
          </div>
          <FileDrop
            heading={`Drop the ${src.noun} here`}
            text={SOURCES.find((o) => o.kind === st.sourceKind)!.hint}
            accept={st.sourceKind === "exam" ? ".docx,.pdf,.txt,.md,.zip" : ".docx,.pdf,.txt,.md"}
            onFiles={onFiles}
            disabled={!!busy}
          />
          <label className="jm-label" htmlFor="jm-text">
            {src.noun[0].toUpperCase() + src.noun.slice(1)}
          </label>
          <textarea
            id="jm-text"
            className="input jm-textarea"
            rows={12}
            value={st.jobText}
            onChange={(e) => st.set({ jobText: e.target.value })}
            placeholder={SOURCES.find((o) => o.kind === st.sourceKind)!.hint}
          />
          {notConnected}
          {errorBox}
          {busy === "reading" ? (
            working("Reading the file…")
          ) : busy === "skills" && !exampleRunning ? (
            working(`Reading ${src.the} and listing the skills it takes…`)
          ) : (
            <div className="va-btn-row">
              <BlueprintButton onClick={runSkills} disabled={!live || st.jobText.trim().length < 80}>
                Find the skills
              </BlueprintButton>
              {st.skills.length > 0 && (
                <button type="button" className="btn btn-ghost" onClick={() => st.set({ step: "skills" })}>
                  Back to the skills I have
                </button>
              )}
              {st.jobText.trim().length > 0 && st.jobText.trim().length < 80 && <span className="jm-muted">Add a little more of the text first.</span>}
            </div>
          )}
        </section>
      )}

      {st.step === "skills" && (
        <section className="va-stack" style={{ gap: 14 }} aria-labelledby="jm-h-skills">
          <h4 id="jm-h-skills" className="jm-q">
            Are these the skills {src.the} {st.sourceKind === "job" ? "needs" : "assesses"}?
          </h4>
          <p className="jm-lede">
            {st.jobTitle ? <b>{st.jobTitle}</b> : `This ${st.sourceKind === "job" ? "job" : st.sourceKind === "exam" ? "test" : "problem"}`}
            {st.employer ? ` · ${st.employer}` : ""}. Change anything that's wrong, remove what doesn't matter, add what's missing. Then choose where to look for courses.
          </p>
          {hasGraph(st.skills) && <SkillMap skills={st.skills} />}
          <ul className="jm-skills">
            {st.skills.map((s) => (
              <li key={s.id}>
                <Blueprint className="jm-skill">
                  <div className="jm-skill-row">
                    <input id={`jm-skill-${s.id}`} className="input jm-skill-name" value={s.name} placeholder="Skill name" aria-label="Skill name" onChange={(e) => updateSkill(s.id, { name: e.target.value })} />
                    <button type="button" className="btn btn-ghost jm-remove" onClick={() => st.set({ skills: st.skills.filter((x) => x.id !== s.id), findings: [], draft: null })} aria-label={`Remove ${s.name || "this skill"}`}>
                      Remove
                    </button>
                  </div>
                  <input className="input" value={s.description} placeholder="What it looks like on the job" aria-label="Description" onChange={(e) => updateSkill(s.id, { description: e.target.value })} />
                  <div className="jm-skill-row">
                    <select className="input jm-select" value={s.kind} aria-label="Kind of skill" onChange={(e) => updateSkill(s.id, { kind: e.target.value as SkillKind })}>
                      {(Object.keys(KIND_LABEL) as SkillKind[]).map((k) => (
                        <option key={k} value={k}>
                          {KIND_LABEL[k]}
                        </option>
                      ))}
                    </select>
                    <select className="input jm-select" value={s.bloom ?? ""} aria-label="Bloom level" onChange={(e) => updateSkill(s.id, { bloom: e.target.value ? Number(e.target.value) : undefined })}>
                      <option value="">Bloom level…</option>
                      {BLOOM.map((b, i) => (
                        <option key={b} value={i + 1}>
                          {i + 1}. {b}
                        </option>
                      ))}
                    </select>
                    <select className="input jm-select" value={s.required ? "1" : "0"} aria-label={`${req[0]} or ${req[1].toLowerCase()}`} onChange={(e) => updateSkill(s.id, { required: e.target.value === "1" })}>
                      <option value="1">{req[0]}</option>
                      <option value="0">{req[1]}</option>
                    </select>
                  </div>
                  {s.quote && <p className="jm-quote">“{s.quote}”</p>}
                  {(s.threshold || s.prereqs?.length || s.showIt) && (
                    <div className="jm-graph">
                      {s.threshold && <span className="jm-chip jm-chip-key" title="A threshold concept: once grasped, it unlocks the rest">★ Threshold concept</span>}
                      {!!s.prereqs?.length && (
                        <span className="jm-muted">
                          Builds on: {s.prereqs.map((p) => st.skills.find((x) => x.id === p)?.name).filter(Boolean).join(", ")}
                        </span>
                      )}
                      {s.showIt && (
                        <span>
                          <b>Show it by:</b> {s.showIt}
                        </span>
                      )}
                    </div>
                  )}
                </Blueprint>
              </li>
            ))}
          </ul>
          <div>
            <button type="button" className="btn btn-secondary" onClick={addSkill}>
              + Add a skill
            </button>
          </div>
          <h4 className="jm-q" id="jm-h-colleges" style={{ marginTop: 18 }}>
            Which colleges should we look at?
          </h4>
          <p className="jm-lede">We search each college's own website, plus Florida's course numbering site, for courses and their learning outcomes. Up to {MAX_COLLEGES} colleges.</p>
          <ul className="jm-colleges" aria-labelledby="jm-h-colleges">
            {st.colleges.map((c) => (
              <li key={c.domain}>
                <span>
                  <b>{c.name}</b> <span className="jm-muted">{c.domain}</span>
                </span>
                <button type="button" className="btn btn-ghost jm-remove" onClick={() => removeCollege(c.domain)} aria-label={`Remove ${c.name}`}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          {st.colleges.length < MAX_COLLEGES && (
            <>
              <div className="jm-picks" aria-label="Add a college">
                {COLLEGE_PICKS.filter((c) => !st.colleges.some((x) => x.domain === c.domain)).map((c) => (
                  <button key={c.domain} type="button" className="btn btn-secondary jm-pick" onClick={() => addCollege({ ...c })}>
                    + {c.name}
                  </button>
                ))}
              </div>
              <div className="jm-college">
                <div>
                  <label className="jm-label" htmlFor="jm-new-name">
                    Another college
                  </label>
                  <input id="jm-new-name" className="input" value={newName} placeholder="e.g. Seminole State College" onChange={(e) => setNewName(e.target.value)} />
                </div>
                <div>
                  <label className="jm-label" htmlFor="jm-new-domain">
                    Its website
                  </label>
                  <input id="jm-new-domain" className="input" value={newDomain} placeholder="e.g. seminolestate.edu" inputMode="url" onChange={(e) => setNewDomain(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTyped()} />
                </div>
                <div style={{ alignSelf: "end" }}>
                  <button type="button" className="btn btn-secondary" onClick={addTyped} disabled={!newDomain.trim()}>
                    Add
                  </button>
                </div>
              </div>
              {collegeError && <p className="jm-warn" role="status">{collegeError}</p>}
            </>
          )}
          {blocked.length > 0 && (
            <p className="jm-warn" role="status">
              On this site we can only search college websites ending in .edu. To search {blocked.map((c) => c.domain).join(", ")}, remove it or paste your own Claude key in <a href="/settings">Setup</a>.
            </p>
          )}
          {notConnected}
          {errorBox}
          <div className="va-btn-row">
            <BlueprintButton onClick={() => runCourses()} disabled={!live || !validSkills.length || !domainOk}>
              {st.colleges.length === 1 ? `Find matching courses at ${st.colleges[0].name}` : `Find matching courses at ${st.colleges.length} colleges`}
            </BlueprintButton>
            <button type="button" className="btn btn-ghost" onClick={() => st.set({ step: "job" })}>
              Back
            </button>
            {st.findings.length > 0 && (
              <button type="button" className="btn btn-ghost" onClick={() => st.set({ step: "results" })}>
                See the last results
              </button>
            )}
          </div>
          <p className="jm-muted">Each college takes one to three minutes; we search two at a time.</p>
        </section>
      )}

      {st.step === "results" && (
        <Results busy={busy} runs={runs} elapsed={elapsed} error={errorBox} notConnected={notConnected} working={working} onRetry={runCourses} onDraft={runDraft} onCsv={downloadCsv} onDocx={downloadDocx} />
      )}

      <div className="jm-foot">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            if (window.confirm("Start over? This clears the text, the skills and the results.")) {
              stop();
              st.reset();
              setError("");
            }
          }}
        >
          Start over
        </button>
      </div>
    </div>
  );
}

function Results({
  busy,
  runs,
  elapsed,
  error,
  notConnected,
  working,
  onRetry,
  onDraft,
  onCsv,
  onDocx,
}: {
  busy: Busy;
  runs: Record<string, CollegeRun>;
  elapsed: number;
  error: React.ReactNode;
  notConnected: React.ReactNode;
  working: (label: string) => React.ReactNode;
  onRetry: (only?: College[], fresh?: boolean) => void;
  onDraft: () => void;
  onCsv: () => void;
  onDocx: () => void;
}) {
  const st = useJobs();
  const many = st.colleges.length > 1;
  const college = st.colleges.find((c) => c.domain === st.activeCollege) ?? (many ? null : st.colleges[0] ?? null);
  const f = college ? st.findings.find((x) => x.college.domain === college.domain) ?? null : null;
  const req = REQ_LABEL[st.sourceKind];
  const searching = busy === "courses";
  const failed = st.colleges.filter((c) => runs[c.domain]?.status === "error");

  const status = (searching || failed.length > 0) && (
    <Blueprint className="jm-progress">
      {searching && working(`Looking for courses at ${st.colleges.length === 1 ? st.colleges[0].name : `${st.colleges.length} colleges`}…`)}
      <ul className="jm-runs">
        {st.colleges.map((c) => {
          const r = runs[c.domain];
          if (!r) return null;
          return (
            <li key={c.domain}>
              <b>{c.name}</b>{" "}
              {r.status === "searching" ? (
                <span className="jm-muted">
                  {r.progress ? `${r.progress.message} (${r.progress.searches} search${r.progress.searches === 1 ? "" : "es"}, ${r.progress.pages} page${r.progress.pages === 1 ? "" : "s"})` : "Waiting its turn…"}
                </span>
              ) : r.status === "done" ? (
                <span>✓ done</span>
              ) : (
                <span className="jm-error-inline">
                  {r.error}{" "}
                  {!searching && (
                    <button type="button" className="btn btn-ghost" onClick={() => onRetry([c])}>
                      Try {c.name} again
                    </button>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {searching && <p className="jm-muted" style={{ margin: "10px 0 0" }}>Each college usually takes one to three minutes{elapsed > 240 ? "; it's taking longer than usual, but it's still working" : ""}.</p>}
    </Blueprint>
  );

  if (!st.findings.length) {
    return (
      <section className="va-stack" style={{ gap: 14 }} aria-labelledby="jm-h-search">
        <h4 id="jm-h-search" className="jm-q">
          {searching ? "Looking for courses" : "Find matching courses"}
        </h4>
        {status}
        {error}
        {notConnected}
        {!searching && (
          <div className="va-btn-row">
            <BlueprintButton onClick={() => onRetry()} disabled={!st.colleges.length || st.colleges.some((c) => !canSearchDomain(c.domain)) || !st.skills.length}>
              {error || failed.length ? "Try again" : "Search"}
            </BlueprintButton>
            <button type="button" className="btn btn-ghost" onClick={() => st.set({ step: "skills" })}>
              Back to the skills
            </button>
          </div>
        )}
      </section>
    );
  }

  const tabs = many && (
    <div className="jm-tabs" role="tablist" aria-label="Colleges">
      <button type="button" role="tab" aria-selected={!college} className={!college ? "is-on" : ""} onClick={() => st.set({ activeCollege: "" })}>
        All colleges
      </button>
      {st.colleges.map((c) => {
        const has = st.findings.some((x) => x.college.domain === c.domain);
        return (
          <button key={c.domain} type="button" role="tab" aria-selected={college?.domain === c.domain} className={college?.domain === c.domain ? "is-on" : ""} disabled={!has} onClick={() => st.set({ activeCollege: c.domain })}>
            {c.name}
          </button>
        );
      })}
    </div>
  );

  const header = (
    <Blueprint className="jm-summary">
      <div className="va-kicker">
        {st.jobTitle || "These skills"}
        {st.employer ? ` · ${st.employer}` : ""} · {st.colleges.map((c) => c.name).join(", ")}
      </div>
      <h4 id="jm-h-results" className="jm-sentence">
        {acrossSentence(st.skills, st.findings)}
      </h4>
      <div className="va-btn-row" style={{ marginTop: 14 }}>
        <BlueprintButton onClick={onDocx} disabled={searching}>
          Download Word report
        </BlueprintButton>
        <button type="button" className="btn btn-secondary" onClick={onCsv} disabled={searching}>
          Download table (CSV)
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => st.set({ step: "skills" })} disabled={searching}>
          Edit skills or colleges
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => onRetry(undefined, true)} disabled={!!busy} title="Search the college websites again instead of reusing saved results">
          Search again
        </button>
      </div>
    </Blueprint>
  );

  if (!college) {
    const gapsAll = gapsEverywhere(st.skills, st.findings);
    return (
      <section className="va-stack" style={{ gap: 18 }} aria-labelledby="jm-h-results">
        {header}
        {status}
        {error}
        {tabs}
        <h5 className="jm-h5">Which courses teach each skill</h5>
        <p className="jm-muted" style={{ marginTop: -6 }}>
          <span className="jm-mark is-strong">● Strong</span>: a course outcome teaches the skill directly. <span className="jm-mark is-partial">◐ Partial</span>: it touches the skill or covers part of it. Choose a college above
          for its courses, outcomes and source pages.
        </p>
        <div className="va-table-scroll">
          <table className="jm-matrix jm-across">
            <thead>
              <tr>
                <th scope="col">Skill</th>
                {st.findings.map((x) => (
                  <th key={x.college.domain} scope="col">
                    <button type="button" className="jm-linkbtn" onClick={() => st.set({ activeCollege: x.college.domain })}>
                      {x.college.name}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {st.skills.map((s) => (
                <tr key={s.id} className={gapsAll.includes(s) ? "is-gap" : undefined}>
                  <th scope="row">
                    {s.name}
                    {!s.required && <span className="jm-muted"> · {req[1].toLowerCase()}</span>}
                  </th>
                  {st.findings.map((x) => {
                    const cs = coursesFor(x, s.id);
                    return (
                      <td key={x.college.domain}>
                        {cs.length ? (
                          <ul className="jm-cell-courses">
                            {cs.map((c) => (
                              <li key={c.courseId} title={c.label}>
                                <span className={`jm-mark is-${c.level}`} aria-label={LEVEL_TEXT[c.level]}>
                                  {c.level === "strong" ? "●" : "◐"}
                                </span>{" "}
                                {c.code}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <LevelMark level="none" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {gapsAll.length > 0 && (
          <Blueprint className="jm-gapbox">
            <h5 className="jm-h5" style={{ marginTop: 0 }}>
              {gapsAll.length === 1 ? "1 skill isn't taught at any of these colleges" : `${gapsAll.length} skills aren't taught at any of these colleges`}
            </h5>
            <ul className="jm-gaplist">
              {gapsAll.map((g) => (
                <li key={g.id}>
                  <b>{g.name}</b>
                  {g.description && <span className="jm-muted"> — {g.description}</span>}
                </li>
              ))}
            </ul>
            {busy === "draft" ? (
              working("Drafting a course for the gaps…")
            ) : (
              <div className="va-btn-row">
                <BlueprintButton onClick={onDraft} disabled={!!busy}>
                  {st.draft ? "Draft it again" : "Define a course for the gaps"}
                </BlueprintButton>
              </div>
            )}
          </Blueprint>
        )}
        {st.draft && <DraftCard />}
      </section>
    );
  }

  if (!f) return <section className="va-stack">{header}{status}{tabs}</section>;
  const sum = summarize(st.skills, f);
  const courses = orderedCourses(f);
  const skillName = (id: string) => st.skills.find((s) => s.id === id)?.name ?? "";
  const gaps = sum.gaps;
  return (
    <section className="va-stack" style={{ gap: 18 }} aria-labelledby="jm-h-results">
      {header}
      {status}
      {error}
      {tabs}
      <p className="jm-lede" style={{ margin: 0 }}>
        <b>{college.name}:</b> {sum.sentence}
        {f.notes && <span className="jm-muted"> {f.notes}</span>}
      </p>

      {courses.length === 0 ? (
        <p className="jm-lede">No courses with a source page were found for these skills. Try searching again, or define a new course for the gaps below.</p>
      ) : (
        <>
          <h5 className="jm-h5">Which course covers which skill</h5>
          <p className="jm-muted" style={{ marginTop: -6 }}>
            <span className="jm-mark is-strong">● Strong</span>: a course outcome teaches the skill directly. <span className="jm-mark is-partial">◐ Partial</span>: it touches the skill or covers part of it.
          </p>
          <div className="va-table-scroll jm-matrix-wrap">
            <table className="jm-matrix">
              <thead>
                <tr>
                  <th scope="col">Skill</th>
                  {courses.map((c) => (
                    <th key={c.id} scope="col" title={courseLabel(c)}>
                      <a href={`#jm-course-${c.id}`}>{c.code || c.title}</a>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {st.skills.map((s) => (
                  <tr key={s.id} className={skillCoverage(f, s.id).level === "none" ? "is-gap" : undefined}>
                    <th scope="row">
                      {s.name}
                      {!s.required && <span className="jm-muted"> · preferred</span>}
                    </th>
                    {courses.map((c) => (
                      <td key={c.id}>
                        <LevelMark level={cellLevel(f, s.id, c.id)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phone layout: one card per skill */}
          <ul className="jm-cards" aria-label="Coverage by skill">
            {st.skills.map((s) => {
              const cov = skillCoverage(f, s.id);
              return (
                <li key={s.id} className={cov.level === "none" ? "is-gap" : undefined}>
                  <div className="jm-card-head">
                    <b>{s.name}</b>
                    <LevelMark level={cov.level} />
                  </div>
                  {cov.matches.length ? (
                    <ul>
                      {cov.matches.map((m) => {
                        const c = courses.find((x) => x.id === m.courseId)!;
                        return (
                          <li key={m.courseId}>
                            <a href={`#jm-course-${c.id}`}>{courseLabel(c)}</a> <span className="jm-muted">({LEVEL_TEXT[m.level].toLowerCase()})</span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="jm-muted" style={{ margin: "4px 0 0" }}>No course found for this skill.</p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {gaps.length > 0 && (
        <Blueprint className="jm-gapbox">
          <h5 className="jm-h5" style={{ marginTop: 0 }}>
            {gaps.length === 1 ? "1 skill isn't covered" : `${gaps.length} skills aren't covered`}
          </h5>
          <ul className="jm-gaplist">
            {gaps.map((g) => (
              <li key={g.id}>
                <b>{g.name}</b>
                {!g.required && <span className="jm-muted"> · preferred</span>}
                {g.description && <span className="jm-muted"> — {g.description}</span>}
              </li>
            ))}
          </ul>
          {busy === "draft" ? (
            working("Drafting a course for the gaps…")
          ) : (
            <div className="va-btn-row">
              <BlueprintButton onClick={onDraft} disabled={!!busy}>
                {st.draft ? "Draft it again" : "Define a course for the gaps"}
              </BlueprintButton>
              <span className="jm-muted">Claude drafts a proposed course or module with measurable outcomes and an assessment, for faculty to review.</span>
            </div>
          )}
        </Blueprint>
      )}

      {st.draft && <DraftCard />}

      {courses.length > 0 && (
        <>
          <h5 className="jm-h5">The courses we found</h5>
          <div className="jm-courses">
            {courses.map((c) => {
              const covers = f.matches.filter((m) => m.courseId === c.id);
              return (
                <Blueprint key={c.id} className="jm-course" id={`jm-course-${c.id}`}>
                  <h6 className="jm-course-title">
                    {c.code && <span className="va-mono">{c.code}</span>} {c.title}
                  </h6>
                  {c.description && <p className="jm-desc">{c.description}</p>}
                  {c.outcomesFound ? (
                    <details>
                      <summary>Learning outcomes ({c.outcomes.length})</summary>
                      <ul className="jm-outcomes">
                        {c.outcomes.map((o) => (
                          <li key={o.id}>{o.text}</li>
                        ))}
                      </ul>
                    </details>
                  ) : (
                    <p className="jm-warn">Learning outcomes weren't found on the pages searched. Check the course outline before relying on this match.</p>
                  )}
                  {covers.length > 0 && (
                    <ul className="jm-covers">
                      {covers.map((m) => (
                        <li key={m.skillId}>
                          <LevelMark level={m.level} /> <b>{skillName(m.skillId)}</b>
                          {m.evidence && <span className="jm-muted"> — “{m.evidence}”</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                  {c.note && <p className="jm-muted">{c.note}</p>}
                  {!c.codeSeenInSource && c.code && <p className="jm-muted">Confirm the course number on the college page.</p>}
                  <p className="jm-sources">
                    Source:{" "}
                    {c.sources.map((s, i) => (
                      <span key={s.url}>
                        {i > 0 && " · "}
                        <a href={s.url} target="_blank" rel="noopener noreferrer">
                          {s.title || s.url.replace(/^https?:\/\/(www\.)?/, "")}
                        </a>
                      </span>
                    ))}
                  </p>
                </Blueprint>
              );
            })}
          </div>
        </>
      )}

      {(f.dropped.length > 0 || (f.notCourses?.length ?? 0) > 0 || f.searches.length > 0) && (
        <details className="jm-how">
          <summary>How we searched</summary>
          {f.searches.length > 0 && (
            <ol>
              {f.searches.map((q, i) => (
                <li key={i}>{q.startsWith("Read ") ? q : `Searched: “${q}”`}</li>
              ))}
            </ol>
          )}
          {f.dropped.length > 0 && (
            <p>
              Left out because no page from the search backed them up: {f.dropped.join("; ")}. We only show courses we can link to.
            </p>
          )}
          {(f.notCourses?.length ?? 0) > 0 && <p>Left out because they are programs or degrees, not courses: {f.notCourses!.join("; ")}.</p>}
          <p className="jm-muted">Searched {new Date(f.searchedAt).toLocaleString("en-US")} on {f.college.domain} and flscns.fldoe.org.</p>
        </details>
      )}
    </section>
  );
}

function DraftCard() {
  const st = useJobs();
  if (!st.draft) return null;
  const skillName = (id: string) => st.skills.find((s) => s.id === id)?.name ?? "";
  return (

        <Blueprint className="jm-draft" id="jm-draft">
          <div className="jm-card-head">
            <Pill gate="watch">Proposal · not an approved {st.draft.kind}</Pill>
          </div>
          <h5 className="jm-h5">{st.draft.title}</h5>
          <p>{st.draft.description}</p>
          <h6>Learning outcomes</h6>
          <ol className="jm-outcomes">
            {st.draft.outcomes.map((o, i) => (
              <li key={i}>
                {o.text}
                {o.skillIds.length > 0 && <span className="jm-tags">{o.skillIds.map((id) => <span key={id} className="jm-tag">{skillName(id)}</span>)}</span>}
              </li>
            ))}
          </ol>
          <h6>Suggested assessment: {st.draft.assessment.title}</h6>
          <p>{st.draft.assessment.description}</p>
          <p className="jm-muted">{st.draft.rationale}</p>
        </Blueprint>
      
  );
}

/** LearnGraph view: the skills in learning order, by stage, with their Bloom level. */
function SkillMap({ skills }: { skills: JobSkill[] }) {
  const stages = learningStages(skills);
  return (
    <details className="jm-map" open>
      <summary>
        <b>Skill map</b> <span className="jm-muted">· LearnGraph: the order to learn them in, with each skill's Bloom level</span>
      </summary>
      <ol className="jm-stages">
        {stages.map((stage, i) => (
          <li key={i}>
            <span className="jm-stage-n">{i === 0 ? "Start with" : `Then, stage ${i + 1}`}</span>
            <span className="jm-stage-skills">
              {stage.map((s) => (
                <span key={s.id} className={`jm-chip ${s.threshold ? "jm-chip-key" : ""}`} title={s.description}>
                  {s.threshold ? "★ " : ""}
                  {s.name || "(unnamed)"}
                  {s.bloom ? <span className="jm-bloom"> · {bloomName(s.bloom)}</span> : null}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ol>
    </details>
  );
}
