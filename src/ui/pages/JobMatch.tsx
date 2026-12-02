/* type-scale: applied */
/**
 * Match a job to courses (/jobs): paste or upload a job description → Claude lists the skills it
 * needs (you edit them) → Claude searches the college's website for real courses and their learning
 * outcomes → a coverage matrix, the gaps, and an optional proposed course for the gaps.
 * One question per screen. Plain words. State is kept in localStorage (src/lib/jobs/store.ts).
 */
import { useEffect, useRef, useState } from "react";
import { Blueprint, BlueprintButton, FileDrop, Pill } from "@ui/components";
import { useSettings } from "@lib/store/settings";
import { parseFiles } from "@lib/ingest";
import { downloadBlob } from "@lib/release/versionsZip";
import { useJobs } from "@lib/jobs/store";
import { SAMPLE_JOB, DEFAULT_COLLEGE } from "@lib/jobs/sample";
import { normalizeDomain } from "@lib/jobs/tools";
import { cellLevel, courseLabel, fileStem, matrixCsv, orderedCourses, skillCoverage, summarize } from "@lib/jobs/coverage";
import { canSearchDomain, draftCourse, extractSkills, findCourses, friendlyError, gapSkills, type SearchProgress } from "@lib/jobs/claude";
import { jobReportDocx } from "@lib/jobs/report";
import type { CoverageLevel, JobSkill, SkillKind } from "@lib/jobs/types";
import "../styles/jobs.css";

type Busy = null | "reading" | "skills" | "courses" | "draft";

const KIND_LABEL: Record<SkillKind, string> = { technical: "Technical skill", professional: "Professional skill", credential: "Credential or license" };
const LEVEL_TEXT: Record<CoverageLevel, string> = { strong: "Strong", partial: "Partial", none: "Not covered" };
const STEPS = [
  { key: "job", label: "The job" },
  { key: "skills", label: "Skills it needs" },
  { key: "results", label: "Matching courses" },
] as const;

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
  const [progress, setProgress] = useState<SearchProgress | null>(null);
  const [domainText, setDomainText] = useState(st.college.domain);
  const abort = useRef<AbortController | null>(null);
  const elapsed = useElapsed(busy === "courses" || busy === "skills" || busy === "draft");

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => setDomainText(st.college.domain), [st.college.domain]);

  const domainOk = canSearchDomain(st.college.domain);
  const stepIndex = STEPS.findIndex((s) => s.key === st.step);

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
      const parsed = await parseFiles(files, "jobs", { signal });
      const text = parsed.sources
        .map((s) => s.text ?? "")
        .filter(Boolean)
        .join("\n\n")
        .trim();
      if (!text) setError("We couldn't read any text in that file. Try pasting the job description instead.");
      else st.set({ jobText: text });
    } catch {
      setError("We couldn't read that file. Word, PDF or plain-text files work best, or paste the text instead.");
    } finally {
      setBusy(null);
    }
  }

  async function runSkills() {
    const signal = begin("skills");
    try {
      const r = await extractSkills(st.jobText, signal);
      st.set({ jobTitle: r.jobTitle, employer: r.employer, skills: r.skills, findings: null, draft: null, step: "skills" });
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  async function runCourses() {
    st.set({ step: "results", findings: null, draft: null });
    const signal = begin("courses");
    setProgress(null);
    try {
      const f = await findCourses(st.skills, st.college, st.jobTitle, setProgress, signal);
      st.set({ findings: f });
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(null);
      setProgress(null);
    }
  }

  async function runDraft() {
    const gaps = gapSkills(st.skills, st.findings);
    if (!gaps.length) return;
    const signal = begin("draft");
    try {
      const d = await draftCourse(gaps, st.jobTitle, st.employer, st.college, st.findings, signal);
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
    st.set({ skills: st.skills.map((s) => (s.id === id ? { ...s, ...patch } : s)), findings: null, draft: null });
  }
  function addSkill() {
    const n = st.skills.reduce((m, s) => Math.max(m, Number(s.id.replace(/\D/g, "")) || 0), 0) + 1;
    st.set({ skills: [...st.skills, { id: `s${n}`, name: "", description: "", kind: "technical", required: true, quote: "" }], findings: null, draft: null });
    setTimeout(() => document.querySelector<HTMLInputElement>(`#jm-skill-s${n}`)?.focus(), 50);
  }

  function commitDomain() {
    const d = normalizeDomain(domainText);
    if (d) st.set({ college: { ...st.college, domain: d } });
    else setDomainText(st.college.domain);
  }

  async function downloadDocx() {
    const blob = await jobReportDocx(st);
    downloadBlob(blob, `${fileStem(st.jobTitle, st.college)}.docx`);
  }
  function downloadCsv() {
    downloadBlob(new Blob(["﻿" + matrixCsv(st.skills, st.findings)], { type: "text/csv;charset=utf-8" }), `${fileStem(st.jobTitle, st.college)}.csv`);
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
        <h3 style={{ margin: "6px 0 8px" }}>Match a job to courses</h3>
        <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.6, maxWidth: "72ch" }}>
          Give us a job description. We list the skills the job needs, look up {st.college.name}'s courses and their learning outcomes on the college's own website, and show which skills
          are covered and which are gaps.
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
          <h4 id="jm-h-job" className="jm-q">
            Paste or upload the job description
          </h4>
          <FileDrop
            heading="Drop the job description here"
            text="Word, PDF or plain text. Or paste it in the box below."
            accept=".docx,.pdf,.txt,.md"
            onFiles={onFiles}
            disabled={!!busy}
            actions={
              <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => st.set({ jobText: SAMPLE_JOB, college: { ...DEFAULT_COLLEGE } })}>
                Try a sample job
              </button>
            }
          />
          <label className="jm-label" htmlFor="jm-text">
            Job description
          </label>
          <textarea
            id="jm-text"
            className="input jm-textarea"
            rows={12}
            value={st.jobText}
            onChange={(e) => st.set({ jobText: e.target.value })}
            placeholder="Paste the full job posting here: what the person will do, what they need, what's preferred."
          />
          <div className="jm-college">
            <div>
              <label className="jm-label" htmlFor="jm-college">
                College
              </label>
              <input id="jm-college" className="input" value={st.college.name} onChange={(e) => st.set({ college: { ...st.college, name: e.target.value } })} />
            </div>
            <div>
              <label className="jm-label" htmlFor="jm-domain">
                College website
              </label>
              <input id="jm-domain" className="input" value={domainText} onChange={(e) => setDomainText(e.target.value)} onBlur={commitDomain} inputMode="url" />
            </div>
          </div>
          {!domainOk && (
            <p className="jm-warn" role="status">
              On this site we can only search mdc.edu (and Florida's course numbering site). To search {st.college.domain}, paste your own Claude key in <a href="/settings">Setup</a>.
            </p>
          )}
          {notConnected}
          {errorBox}
          {busy === "reading" ? (
            working("Reading the file…")
          ) : busy === "skills" ? (
            working("Reading the job description and listing the skills it needs…")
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
              {st.jobText.trim().length > 0 && st.jobText.trim().length < 80 && <span className="jm-muted">Add a little more of the posting first.</span>}
            </div>
          )}
        </section>
      )}

      {st.step === "skills" && (
        <section className="va-stack" style={{ gap: 14 }} aria-labelledby="jm-h-skills">
          <h4 id="jm-h-skills" className="jm-q">
            Are these the skills the job needs?
          </h4>
          <p className="jm-lede">
            {st.jobTitle ? <b>{st.jobTitle}</b> : "This job"}
            {st.employer ? ` at ${st.employer}` : ""}. Change anything that's wrong, remove what doesn't matter, add what's missing. Then we'll look for courses.
          </p>
          <ul className="jm-skills">
            {st.skills.map((s) => (
              <li key={s.id}>
                <Blueprint className="jm-skill">
                  <div className="jm-skill-row">
                    <input id={`jm-skill-${s.id}`} className="input jm-skill-name" value={s.name} placeholder="Skill name" aria-label="Skill name" onChange={(e) => updateSkill(s.id, { name: e.target.value })} />
                    <button type="button" className="btn btn-ghost jm-remove" onClick={() => st.set({ skills: st.skills.filter((x) => x.id !== s.id), findings: null, draft: null })} aria-label={`Remove ${s.name || "this skill"}`}>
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
                    <select className="input jm-select" value={s.required ? "1" : "0"} aria-label="Required or preferred" onChange={(e) => updateSkill(s.id, { required: e.target.value === "1" })}>
                      <option value="1">Required</option>
                      <option value="0">Preferred</option>
                    </select>
                  </div>
                  {s.quote && <p className="jm-quote">“{s.quote}”</p>}
                </Blueprint>
              </li>
            ))}
          </ul>
          <div>
            <button type="button" className="btn btn-secondary" onClick={addSkill}>
              + Add a skill
            </button>
          </div>
          {!domainOk && (
            <p className="jm-warn" role="status">
              On this site we can only search mdc.edu. Go back to change the college, or paste your own Claude key in <a href="/settings">Setup</a>.
            </p>
          )}
          {notConnected}
          {errorBox}
          <div className="va-btn-row">
            <BlueprintButton onClick={runCourses} disabled={!live || !validSkills.length || !domainOk}>
              Find matching courses at {st.college.name}
            </BlueprintButton>
            <button type="button" className="btn btn-ghost" onClick={() => st.set({ step: "job" })}>
              Back to the job
            </button>
            {st.findings && (
              <button type="button" className="btn btn-ghost" onClick={() => st.set({ step: "results" })}>
                See the last results
              </button>
            )}
          </div>
          <p className="jm-muted">Searching takes one to three minutes. We only look at {st.college.domain} and Florida's course numbering site (flscns.fldoe.org).</p>
        </section>
      )}

      {st.step === "results" && <Results busy={busy} progress={progress} elapsed={elapsed} error={errorBox} notConnected={notConnected} working={working} onRetry={runCourses} onDraft={runDraft} onCsv={downloadCsv} onDocx={downloadDocx} />}

      <div className="jm-foot">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            if (window.confirm("Start over with a new job? This clears the skills and results.")) {
              stop();
              st.reset();
              setError("");
            }
          }}
        >
          Start over with a new job
        </button>
      </div>
    </div>
  );
}

function Results({
  busy,
  progress,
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
  progress: SearchProgress | null;
  elapsed: number;
  error: React.ReactNode;
  notConnected: React.ReactNode;
  working: (label: string) => React.ReactNode;
  onRetry: () => void;
  onDraft: () => void;
  onCsv: () => void;
  onDocx: () => void;
}) {
  const st = useJobs();
  const f = st.findings;
  const sum = summarize(st.skills, f);
  const courses = orderedCourses(f);
  const skillName = (id: string) => st.skills.find((s) => s.id === id)?.name ?? "";

  if (busy === "courses") {
    return (
      <section className="va-stack" style={{ gap: 14 }} aria-labelledby="jm-h-search">
        <h4 id="jm-h-search" className="jm-q">
          Looking for courses at {st.college.name}
        </h4>
        <Blueprint className="jm-progress">
          {working(progress?.message ?? `Searching ${st.college.domain} for courses…`)}
          <p className="jm-muted" style={{ margin: "10px 0 0" }}>
            {progress ? `${progress.searches} search${progress.searches === 1 ? "" : "es"} so far, ${progress.pages} page${progress.pages === 1 ? "" : "s"} found. ` : ""}
            This usually takes one to three minutes{elapsed > 180 ? "; it's taking longer than usual, but it's still working" : ""}.
          </p>
        </Blueprint>
      </section>
    );
  }

  if (!f) {
    return (
      <section className="va-stack" style={{ gap: 14 }}>
        <h4 className="jm-q">Find matching courses</h4>
        {error}
        {notConnected}
        <div className="va-btn-row">
          <BlueprintButton onClick={onRetry} disabled={!canSearchDomain(st.college.domain) || !st.skills.length}>
            {error ? "Try again" : `Search ${st.college.domain}`}
          </BlueprintButton>
          <button type="button" className="btn btn-ghost" onClick={() => st.set({ step: "skills" })}>
            Back to the skills
          </button>
        </div>
      </section>
    );
  }

  const gaps = sum.gaps;
  return (
    <section className="va-stack" style={{ gap: 18 }} aria-labelledby="jm-h-results">
      <Blueprint className="jm-summary">
        <div className="va-kicker">{st.jobTitle || "This job"}{st.employer ? ` · ${st.employer}` : ""} · {st.college.name}</div>
        <h4 id="jm-h-results" className="jm-sentence">{sum.sentence}</h4>
        {gaps.length > 0 && (
          <p className="jm-gaps-line">
            <b>Gaps:</b> {gaps.map((g) => g.name).join(", ")}
          </p>
        )}
        {f.notes && <p className="jm-muted" style={{ margin: "6px 0 0" }}>{f.notes}</p>}
        <div className="va-btn-row" style={{ marginTop: 14 }}>
          <BlueprintButton onClick={onDocx}>Download Word report</BlueprintButton>
          <button type="button" className="btn btn-secondary" onClick={onCsv}>
            Download matrix (CSV)
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => st.set({ step: "skills" })}>
            Edit the skills
          </button>
          <button type="button" className="btn btn-ghost" onClick={onRetry} disabled={!!busy}>
            Search again
          </button>
        </div>
      </Blueprint>
      {error}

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

      {st.draft && (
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
      )}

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

      {(f.dropped.length > 0 || f.searches.length > 0) && (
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
          <p className="jm-muted">Searched {new Date(f.searchedAt).toLocaleString("en-US")} on {f.college.domain} and flscns.fldoe.org.</p>
        </details>
      )}
    </section>
  );
}
