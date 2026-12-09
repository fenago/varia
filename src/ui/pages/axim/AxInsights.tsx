/** /axim/insights: what the skill-to-course mapping tells you. Six uses, all computed in this browser from saved results. */
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useJobs } from "@lib/jobs/store";
import { downloadBlob } from "@lib/release/versionsZip";
import { DEFAULT_COLLEGE } from "@lib/jobs/sample";
import { courseLabel } from "@lib/jobs/coverage";
import { cacheStats, clearSaved, deleteRun, listRuns, type SavedRun } from "@lib/jobs/courseCache";
import { advising, assessPlan, courseSequence, equivalents, gapReport, gapReportCsv, taskBrief, toCasePackage, toRsdCollection } from "@lib/jobs/insights";
import type { CoverageLevel, Findings } from "@lib/jobs/types";
import { NextUp, useAxTitle } from "./AxShell";

const JUMP = [
  { id: "ax-order", label: "1 · Course order" },
  { id: "ax-gaps", label: "2 · Gap report" },
  { id: "ax-across", label: "3 · Across colleges" },
  { id: "ax-assess", label: "4 · Where to assess" },
  { id: "ax-advise", label: "5 · For students" },
  { id: "ax-export", label: "6 · Open formats" },
];
const COV: Record<CoverageLevel, { t: string; c: string }> = { strong: { t: "Taught", c: "is-today" }, partial: { t: "Partly taught", c: "is-partly" }, none: { t: "Gap", c: "is-gap" } };
const json = (o: object, name: string) => downloadBlob(new Blob([JSON.stringify(o, null, 2)], { type: "application/json" }), name);
const stem = (t: string) => (t || "skills").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "skills";

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}

export default function AxInsights() {
  useAxTitle("What the mapping tells you");
  const st = useJobs();
  const [runs, setRuns] = useState<SavedRun[] | null>(null);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof cacheStats>> | null>(null);
  const refresh = () => {
    void listRuns().then(setRuns);
    void cacheStats().then(setStats);
  };
  useEffect(refresh, [st.findings]);

  // Colleges with results: the current posting's, then any saved; Miami Dade College first.
  const colleges = useMemo(() => {
    const m = new Map<string, string>([[DEFAULT_COLLEGE.domain, DEFAULT_COLLEGE.name]]);
    for (const f of st.findings) m.set(f.college.domain, f.college.name);
    for (const r of runs ?? []) for (const f of r.findings) m.set(f.college.domain, f.college.name);
    return [...m.entries()].map(([domain, name]) => ({ domain, name }));
  }, [st.findings, runs]);
  const [domain, setDomain] = useState<string>(DEFAULT_COLLEGE.domain);
  const college = colleges.find((c) => c.domain === domain) ?? colleges[0];
  const current: Findings | null = st.findings.find((f) => f.college.domain === domain) ?? null;
  const skills = st.skills.filter((s) => s.name.trim());
  const hasCurrent = skills.length > 0 && st.findings.length > 0;

  return (
    <>
      <header className="ax-page-head">
        <p className="ax-kicker">Partnership workflow · after step 3</p>
        <h1>What the skill-to-course mapping tells you</h1>
        <p className="ax-lede">
          Once VARIA knows which courses teach which skills, the same data answers six questions a college and its employers ask. Everything here is computed in this browser from results you've already found; nothing new is searched.
        </p>
        <nav className="ax-jump" aria-label="On this page">
          {JUMP.map((j) => (
            <a key={j.id} href={`#${j.id}`}>
              {j.label}
            </a>
          ))}
        </nav>
        <div className="ax-row ax-college-pick">
          <label htmlFor="ax-college">College</label>
          <select id="ax-college" className="input" value={college.domain} onChange={(e) => setDomain(e.target.value)}>
            {colleges.map((c) => (
              <option key={c.domain} value={c.domain}>
                {c.name}
              </option>
            ))}
          </select>
          <span className="ax-muted">
            {hasCurrent ? <>Current posting: <b>{st.jobTitle || "untitled"}</b>. </> : null}
            {runs ? `${runs.length} posting${runs.length === 1 ? "" : "s"} saved in this browser.` : ""}
          </span>
        </div>
      </header>

      {!hasCurrent && runs && runs.length === 0 && (
        <p className="ax-warn">
          Nothing to show yet. <Link to="/axim/skills">Build a skill map</Link>, then find the courses that teach it; each finished search is saved here.
        </p>
      )}

      <Order skills={skills} f={current} college={college.name} has={hasCurrent} />
      <Gaps runs={runs} domain={college.domain} college={college.name} onChange={refresh} />
      <Across runs={runs} />
      <Assess skills={skills} f={current} college={college.name} jobTitle={st.jobTitle} employer={st.employer} has={hasCurrent} />
      <Advise runs={runs} domain={college.domain} college={college.name} />
      <Export skills={skills} findings={st.findings} jobTitle={st.jobTitle} employer={st.employer} has={hasCurrent} />

      <section className="ax-section" aria-labelledby="ax-saved">
        <h2 id="ax-saved">Saved results</h2>
        <p className="ax-sub">
          Course results are saved per college and per skill, so a new posting only searches the skills nobody has looked up yet. Saved results expire after 120 days, since catalogs change; "Search again" on the courses page always searches fresh.
        </p>
        {stats && (
          <p>
            {stats.skills} skill result{stats.skills === 1 ? "" : "s"} saved{stats.colleges.length ? ` across ${stats.colleges.join(", ")}` : ""}
            {stats.oldest ? `, oldest from ${new Date(stats.oldest).toLocaleDateString()}` : ""}; {stats.runs} posting{stats.runs === 1 ? "" : "s"}.
          </p>
        )}
        <div className="ax-row">
          <button type="button" className="btn btn-secondary" disabled={!stats?.skills} onClick={() => void clearSaved("skills").then(refresh)}>
            Clear saved course results
          </button>
          <button type="button" className="btn btn-ghost" disabled={!stats?.runs} onClick={() => void clearSaved("runs").then(refresh)}>
            Clear saved postings
          </button>
        </div>
      </section>

      <NextUp to="/axim/partnerships" label="Back to the workflow" sub="From courses to the authentic task, the employer's sign-off and the evidence record." />
    </>
  );
}

function NeedCurrent() {
  return (
    <p className="ax-muted">
      Needs a posting with course results. <Link to="/axim/skills">Build a skill map</Link>, then click "Find courses".
    </p>
  );
}

function Order({ skills, f, college, has }: { skills: ReturnType<typeof useJobs.getState>["skills"]; f: Findings | null; college: string; has: boolean }) {
  const seq = useMemo(() => courseSequence(skills, f), [skills, f]);
  const hasPrereqs = skills.some((s) => s.prereqs?.length);
  return (
    <section className="ax-section" id="ax-order" aria-labelledby="ax-order-h">
      <h2 id="ax-order-h">1. Course order from the prerequisites</h2>
      <p className="ax-sub">The skill map knows which skills build on which. Put that together with the courses, and you get the order to take them in, and a check on the program's own order.</p>
      {!has || !f ? (
        <NeedCurrent />
      ) : !seq.steps.length ? (
        <p className="ax-muted">No {college} courses were matched to this posting.</p>
      ) : (
        <>
          {!hasPrereqs && <p className="ax-warn">These skills have no prerequisites recorded, so the order follows course levels only. Skills from the skill map carry prerequisites.</p>}
          {seq.flags.length > 0 && (
            <div className="ax-flags" role="note">
              <b>Worth a look</b>
              <ul>
                {seq.flags.map((x, i) => (
                  <li key={i}>
                    <span className={`ax-status ${x.kind === "order" ? "is-partly" : "is-gap"}`}>{x.kind === "order" ? "Order" : "Missing first step"}</span> {x.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <ol className="ax-seq">
            {seq.steps.map((s) => (
              <li key={s.course.id}>
                <div className="ax-seq-course">
                  <b>{courseLabel(s.course)}</b>
                  {s.level !== null && <span className="ax-chip">{s.level}000-level</span>}
                </div>
                <p>
                  Teaches{" "}
                  {s.skills.map((x, i) => (
                    <span key={x.skill.id}>
                      {i ? ", " : ""}
                      {x.skill.name}
                      {x.level === "partial" ? " (partly)" : ""}
                    </span>
                  ))}
                  .
                </p>
                {s.after.length > 0 && (
                  <p className="ax-muted">
                    After{" "}
                    {[...new Map(s.after.map((a) => [a.course.id, a])).values()].map((a, i) => (
                      <span key={a.course.id}>
                        {i ? "; " : ""}
                        {a.course.code || a.course.title} (for {a.prereq.name}, which {a.skill.name} builds on)
                      </span>
                    ))}
                  </p>
                )}
              </li>
            ))}
          </ol>
          {seq.untaught.length > 0 && <p className="ax-small">Not taught in any course found: {seq.untaught.map((s) => s.name).join(", ")}. The courses page can draft a module for these.</p>}
        </>
      )}
    </section>
  );
}

function Gaps({ runs, domain, college, onChange }: { runs: SavedRun[] | null; domain: string; college: string; onChange: () => void }) {
  const rep = useMemo(() => gapReport(runs ?? [], domain), [runs, domain]);
  const gaps = rep.rows.filter((r) => r.coverage === "none");
  const mine = (runs ?? []).filter((r) => r.findings.some((f) => f.college.domain === domain));
  return (
    <section className="ax-section" id="ax-gaps" aria-labelledby="ax-gaps-h">
      <h2 id="ax-gaps-h">2. Gap report across postings</h2>
      <p className="ax-sub">
        Every posting you run is saved. Across all of them: which skills employers keep asking for, and whether {college} teaches them. Run 20 to 50 real postings and this becomes evidence a curriculum committee or program review can act on.
      </p>
      {!rep.postings ? (
        <p className="ax-muted">No saved postings with {college} results yet.</p>
      ) : (
        <>
          <p>
            <b>{rep.postings}</b> posting{rep.postings === 1 ? "" : "s"}, <b>{rep.rows.length}</b> distinct skills, <b>{gaps.length}</b> not taught at {college}.
          </p>
          <div className="ax-table-wrap">
            <table className="ax-table">
              <thead>
                <tr>
                  <th scope="col">Skill</th>
                  <th scope="col">Postings</th>
                  <th scope="col">Required in</th>
                  <th scope="col">At {college}</th>
                  <th scope="col">Courses</th>
                </tr>
              </thead>
              <tbody>
                {rep.rows.map((r) => (
                  <tr key={r.skill}>
                    <th scope="row">
                      {r.skill}
                      {r.names.length > 1 && <div className="ax-small">Also: {r.names.filter((n) => n !== r.skill).join(", ")}</div>}
                    </th>
                    <td>{r.postings}</td>
                    <td>{r.required}</td>
                    <td>
                      <span className={`ax-status ${COV[r.coverage].c}`}>{COV[r.coverage].t}</span>
                    </td>
                    <td className="ax-small">{r.courses.join("; ") || "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ax-row ax-actions">
            <button type="button" className="btn btn-secondary" onClick={() => downloadBlob(new Blob(["﻿" + gapReportCsv(rep.rows, college)], { type: "text/csv;charset=utf-8" }), `gap-report-${domain}.csv`)}>
              Download the gap report (CSV)
            </button>
            <Link to="/axim/skills" className="btn btn-ghost">
              Add another posting
            </Link>
          </div>
          <details className="ax-cited">
            <summary>Saved postings ({mine.length})</summary>
            <ul className="ax-runs">
              {mine.map((r) => (
                <li key={r.id}>
                  <b>{r.jobTitle || "Untitled"}</b>
                  {r.employer ? ` · ${r.employer}` : ""} · {r.skills.length} skills · {new Date(r.savedAt).toLocaleDateString()}{" "}
                  <button type="button" className="btn btn-ghost" onClick={() => void deleteRun(r.id).then(onChange)} aria-label={`Remove ${r.jobTitle || "posting"}`}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}

function Across({ runs }: { runs: SavedRun[] | null }) {
  const eq = useMemo(() => equivalents(runs ?? []), [runs]);
  const multi = new Set((runs ?? []).flatMap((r) => r.findings.map((f) => f.college.domain))).size > 1;
  return (
    <section className="ax-section" id="ax-across" aria-labelledby="ax-across-h">
      <h2 id="ax-across-h">3. Equivalent courses across colleges</h2>
      <p className="ax-sub">Two courses at different colleges that teach the same employer skills are likely equivalents. That is a starting point for transfer agreements and for sharing one authentic task across the cohort. Faculty confirm; this only reads catalog outcomes.</p>
      {!multi ? (
        <p className="ax-muted">
          Needs results from two or more colleges. On the <Link to="/axim/courses">courses page</Link>, add a second college (Rio Salado, Lorain County CC and WGU are one click) and search.
        </p>
      ) : !eq.length ? (
        <p className="ax-muted">No course pairs share two or more skills yet.</p>
      ) : (
        <div className="ax-table-wrap">
          <table className="ax-table">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Course</th>
                <th scope="col">Same skills</th>
                <th scope="col">Match</th>
              </tr>
            </thead>
            <tbody>
              {eq.slice(0, 40).map((e, i) => (
                <tr key={i}>
                  <td>
                    <b>{e.a.course}</b>
                    <div className="ax-small">{e.a.college}</div>
                  </td>
                  <td>
                    <b>{e.b.course}</b>
                    <div className="ax-small">{e.b.college}</div>
                  </td>
                  <td>
                    {e.shared.join(", ")}
                    {(e.onlyA.length > 0 || e.onlyB.length > 0) && (
                      <div className="ax-small">
                        {e.onlyA.length > 0 && `Only the first: ${e.onlyA.join(", ")}. `}
                        {e.onlyB.length > 0 && `Only the second: ${e.onlyB.join(", ")}.`}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`ax-status ${e.label === "Likely equivalent" ? "is-today" : "is-partly"}`}>{e.label}</span>
                    <div className="ax-small">{Math.round(e.overlap * 100)}% overlap</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Assess({ skills, f, college, jobTitle, employer, has }: { skills: ReturnType<typeof useJobs.getState>["skills"]; f: Findings | null; college: string; jobTitle: string; employer: string; has: boolean }) {
  const plan = useMemo(() => assessPlan(skills, f), [skills, f]);
  const [copied, setCopied] = useState("");
  return (
    <section className="ax-section" id="ax-assess" aria-labelledby="ax-assess-h">
      <h2 id="ax-assess-h">4. Where to assess each skill</h2>
      <p className="ax-sub">The fewest courses in which one authentic task can assess every skill that's fully taught. Each gets a task brief built from the employer's words and the course outcomes, ready for VARIA's task builder (idea 1).</p>
      {!has || !f ? (
        <NeedCurrent />
      ) : (
        <>
          {plan.bundles.length === 0 && <p className="ax-muted">No skill is fully taught by a {college} course yet.</p>}
          <div className="ax-bundles">
            {plan.bundles.map((b) => (
              <div key={b.course.id} className="ax-bundle">
                <h3>{courseLabel(b.course)}</h3>
                <p className="ax-small">
                  One task here assesses {b.skills.length} skill{b.skills.length === 1 ? "" : "s"}:
                </p>
                <ul>
                  {b.skills.map((x) => (
                    <li key={x.skill.id}>
                      <b>{x.skill.name}</b>
                      <div className="ax-small">Outcome: {x.evidence}</div>
                    </li>
                  ))}
                </ul>
                <div className="ax-row">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      void copy(taskBrief(b, jobTitle, employer, college)).then((ok) => {
                        setCopied(ok ? b.course.id : "");
                        setTimeout(() => setCopied(""), 2500);
                      })
                    }
                  >
                    {copied === b.course.id ? "Copied" : "Copy the task brief"}
                  </button>
                  <Link to="/import" className="btn btn-ghost">
                    Open the task builder →
                  </Link>
                </div>
              </div>
            ))}
          </div>
          {plan.partialOnly.length > 0 && (
            <p className="ax-small">
              Only partly taught (assess with care, or strengthen the course): {plan.partialOnly.map((x) => `${x.skill.name} (${x.courses.map((c) => c.code || c.title).join(", ")})`).join("; ")}.
            </p>
          )}
          {plan.gaps.length > 0 && <p className="ax-small">Not taught anywhere yet, so assess them in the new module the courses page drafts: {plan.gaps.map((s) => s.name).join(", ")}.</p>}
          <span role="status" className="ax-sr">
            {copied ? "Task brief copied" : ""}
          </span>
        </>
      )}
    </section>
  );
}

function Advise({ runs, domain, college }: { runs: SavedRun[] | null; domain: string; college: string }) {
  const list = useMemo(() => advising(runs ?? [], domain), [runs, domain]);
  const [q, setQ] = useState("");
  const shown = list.filter((c) => !q.trim() || `${c.course} ${c.skills.join(" ")} ${c.jobs.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <section className="ax-section" id="ax-advise" aria-labelledby="ax-advise-h">
      <h2 id="ax-advise-h">5. For students: what each course leads to</h2>
      <p className="ax-sub">The same data, written for students and advisors: this course builds these skills, for these jobs. It grows with every posting you run.</p>
      {!list.length ? (
        <p className="ax-muted">No saved postings with {college} results yet.</p>
      ) : (
        <>
          <div className="ax-row no-print">
            <label htmlFor="ax-adv-q" className="ax-label">
              Find a course, skill or job
            </label>
            <input id="ax-adv-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. SQL, nurse, CAP 2761C" />
            <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
              Print
            </button>
          </div>
          <div className="ax-advise">
            {shown.map((c) => (
              <article key={c.course} className="ax-advise-card">
                <h3>{c.url ? <a href={c.url} target="_blank" rel="noreferrer">{c.course}</a> : c.course}</h3>
                <p>
                  <b>Builds:</b> {c.skills.join(", ")}
                </p>
                <p>
                  <b>Asked for in:</b> {c.jobs.join(", ")}
                </p>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Export({ skills, findings, jobTitle, employer, has }: { skills: ReturnType<typeof useJobs.getState>["skills"]; findings: Findings[]; jobTitle: string; employer: string; has: boolean }) {
  const meta = { jobTitle, employer, creator: findings.length === 1 ? findings[0].college.name : "VARIA" };
  return (
    <section className="ax-section" id="ax-export" aria-labelledby="ax-export-h">
      <h2 id="ax-export-h">6. Export in open standards</h2>
      <p className="ax-sub">Skills and course alignments in formats other systems read, so partners can use them without VARIA. Exports are drafts for faculty review and list the courses that fully teach each skill.</p>
      {!has ? (
        <NeedCurrent />
      ) : (
        <div className="ax-trygrid">
          <button type="button" className="ax-trycard" onClick={() => json(toRsdCollection(skills, findings, meta), `${stem(jobTitle)}.rsd.json`)}>
            <b>Open Skills: Rich Skill Descriptors (JSON-LD)</b>
            <span>The Open Skills Network format, in the shape of WGU's open-source OSMT. Each skill with its statement, and the courses that teach it as alignments.</span>
          </button>
          <button type="button" className="ax-trycard" onClick={() => json(toCasePackage(skills, findings, meta), `${stem(jobTitle)}.case.json`)}>
            <b>1EdTech CASE package (JSON)</b>
            <span>Competencies and Academic Standards Exchange: skills and courses as items, prerequisites as "precedes", course links as "isRelatedTo".</span>
          </button>
        </div>
      )}
    </section>
  );
}
