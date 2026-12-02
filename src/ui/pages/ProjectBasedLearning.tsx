/* type-scale: applied */
import { Fragment } from "react";
import { Link } from "react-router-dom";
import { Blueprint, Corners } from "@ui/components";
import {
  ACTORS,
  EXAMPLE,
  FIXES,
  FLOW,
  INTERNSHIP_COMPARE,
  NEXT_LINKS,
  ONE_MINUTE,
  PILOT,
  SAME_SKILL,
  SOURCES,
  SPONSOR,
  SUMMARY,
  WPI,
  type Actor,
  type Cited,
} from "@shared/pbl";
import "./pbl.css";

const SOURCE_NUMBER = new Map(SOURCES.map((s, i) => [s.id, i + 1]));

/** Superscript source numbers that jump to the Sources list. */
function Cite({ ids }: { ids?: string[] }) {
  if (!ids?.length) return null;
  return (
    <span className="va-pbl-cite">
      [
      {ids.map((id, i) => (
        <Fragment key={id}>
          {i > 0 ? ", " : ""}
          <a href={`#src-${id}`} aria-label={`Source ${SOURCE_NUMBER.get(id)}`}>
            {SOURCE_NUMBER.get(id)}
          </a>
        </Fragment>
      ))}
      ]
    </span>
  );
}

function CitedText({ c }: { c: Cited }) {
  return (
    <>
      {c.text}
      <Cite ids={c.sources} />
    </>
  );
}

function SectionHead({ id, kicker, title, sub }: { id: string; kicker: string; title: string; sub?: string }) {
  return (
    <header>
      <div className="va-kicker">{kicker}</div>
      <h4 id={id} style={{ margin: 0 }}>{title}</h4>
      {sub ? <p>{sub}</p> : null}
    </header>
  );
}

const actorClass = (a: Actor) => `va-pbl-actor-${a}`;

export default function ProjectBasedLearning() {
  return (
    <div className="va-page va-page-narrow" style={{ gap: 32 }}>
      {/* ── Executive summary ───────────────────────────────────────── */}
      <Blueprint className="va-dark" style={{ padding: "26px 28px" }}>
        <div className="va-kicker" style={{ color: "#b7c6d6" }}>{SUMMARY.kicker}</div>
        <h3 style={{ margin: "6px 0 10px", maxWidth: "36ch", color: "#fff" }}>{SUMMARY.headline}</h3>
        <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.6, maxWidth: "72ch", color: "#d5e0ea" }}>
          <CitedText c={SUMMARY.lede} />
        </p>
        <ul className="va-pbl-summary">
          {SUMMARY.points.map((p) => (
            <li key={p.title}>
              <strong>{p.title}</strong>
              {p.body}
            </li>
          ))}
        </ul>
        <nav className="va-pbl-toc" aria-label="On this page">
          <a href="#pbl-minute">In one minute</a>
          <a href="#pbl-wpi">How WPI does it</a>
          <a href="#pbl-fit">Where VARIA fits</a>
          <a href="#pbl-sponsor">What a sponsor does</a>
          <a href="#pbl-example">Worked example</a>
          <a href="#pbl-start">How to start</a>
          <a href="#pbl-sources">Sources</a>
        </nav>
      </Blueprint>

      {/* ── 1. In one minute ───────────────────────────────────────── */}
      <section className="va-pbl-section" aria-labelledby="pbl-minute">
        <SectionHead id="pbl-minute" kicker="1 · In one minute" title="What project-based learning is, and why employers care" />
        <p className="va-pbl-body">
          <CitedText c={ONE_MINUTE.what} />
        </p>
        <div className="va-grid-3">
          {ONE_MINUTE.why.map((w) => (
            <Blueprint key={w.title} className="va-pbl-card">
              <div className="va-heading-16">{w.title}</div>
              <p>
                <CitedText c={w.body} />
              </p>
            </Blueprint>
          ))}
        </div>
      </section>

      {/* ── 2. How WPI does it ─────────────────────────────────────── */}
      <section className="va-pbl-section" aria-labelledby="pbl-wpi">
        <SectionHead id="pbl-wpi" kicker="2 · A model that works at scale" title="How WPI does it" sub={WPI.note} />
        <p className="va-pbl-body">
          <CitedText c={WPI.intro} />
        </p>
        <ol className="va-pbl-stages">
          {WPI.stages.map((s) => (
            <li key={s.name}>
              <Blueprint className="va-pbl-card" style={{ width: "100%" }}>
                <div className="va-pbl-stage-when">{s.when}</div>
                <div className="va-heading-16">{s.name}</div>
                <p>
                  <CitedText c={s.what} />
                </p>
              </Blueprint>
            </li>
          ))}
        </ol>
        <div className="va-two">
          {WPI.more.map((m) => (
            <Blueprint key={m.title} className="va-pbl-card">
              <div className="va-heading-16">{m.title}</div>
              <p>
                <CitedText c={m.body} />
              </p>
            </Blueprint>
          ))}
        </div>
      </section>

      {/* ── 3. Where VARIA fits ────────────────────────────────────── */}
      <section className="va-pbl-section" aria-labelledby="pbl-fit">
        <SectionHead id="pbl-fit" kicker="3 · The core idea" title="Where VARIA fits" sub={FIXES.intro} />

        <Blueprint style={{ padding: "20px 22px" }}>
          <h6 style={{ margin: "0 0 12px" }}>The hard part of a team project is the grade</h6>
          <div className="va-pbl-fix" role="table" aria-label="Problems in grading team projects and what VARIA does">
            <div className="va-pbl-fix-row va-pbl-fix-head" role="row">
              <span role="columnheader">The problem</span>
              <span role="columnheader">What VARIA does</span>
            </div>
            {FIXES.rows.map((r) => (
              <div key={r.problem.text} className="va-pbl-fix-row" role="row">
                <span role="rowheader">
                  <em className="va-pbl-tag">The problem</em>
                  <strong>
                    <CitedText c={r.problem} />
                  </strong>
                </span>
                <span role="cell">
                  <em className="va-pbl-tag">What VARIA does</em>
                  {r.varia}
                </span>
              </div>
            ))}
          </div>
        </Blueprint>

        <Blueprint style={{ padding: "20px 22px" }}>
          <h6 style={{ margin: "0 0 4px" }}>From a sponsor's problem to a verifiable record</h6>
          <p className="text-muted" style={{ margin: "0 0 12px", fontSize: 14.5, maxWidth: "76ch" }}>
            Eight steps. The colour on each step shows who does it.
          </p>
          <ul className="va-pbl-legend" aria-label="Who does each step">
            {ACTORS.map((a) => (
              <li key={a.key}>
                <span className={`va-pbl-swatch ${actorClass(a.key)}`} aria-hidden="true" />
                {a.label}
              </li>
            ))}
          </ul>
          <ol className="va-pbl-flow" aria-label="Project-based learning with VARIA, step by step">
            {FLOW.map((f, i) => (
              <li key={f.title} className={actorClass(f.actor)}>
                <span className="va-pbl-flow-n" aria-hidden="true">{i + 1}</span>
                <span className="va-pbl-flow-title">{f.title}</span>
                <span className="va-pbl-flow-who">{ACTORS.find((a) => a.key === f.actor)?.label}</span>
                <span className="va-pbl-flow-what">{f.what}</span>
              </li>
            ))}
          </ol>
        </Blueprint>

        <Blueprint style={{ padding: "20px 22px" }}>
          <h6 style={{ margin: "0 0 4px" }}>{SAME_SKILL.title}</h6>
          <p className="text-muted" style={{ margin: "0 0 12px", fontSize: 14.5, maxWidth: "76ch" }}>{SAME_SKILL.sub}</p>
          <div className="va-quote" style={{ marginBottom: 12 }}>
            <strong>Same skill for every team:</strong> {SAME_SKILL.construct}
          </div>
          <div className="va-pbl-variants">
            {SAME_SKILL.variants.map((v) => (
              <div key={v.who} className="va-pbl-variant">
                <b>{v.who}</b>
                {v.surface}
              </div>
            ))}
          </div>
          <p style={{ margin: "12px 0 0", fontSize: 15, lineHeight: 1.55, maxWidth: "76ch" }}>{SAME_SKILL.after}</p>
        </Blueprint>
      </section>

      {/* ── 4. What a sponsor does ─────────────────────────────────── */}
      <section className="va-pbl-section" aria-labelledby="pbl-sponsor">
        <SectionHead id="pbl-sponsor" kicker="4 · For the employer" title="What a sponsor does, step by step" sub={SPONSOR.sub} />
        <div className="va-split" style={{ gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)" }}>
          <Blueprint style={{ padding: "20px 22px" }}>
            <h6 style={{ margin: "0 0 12px" }}>Your part</h6>
            <ol className="va-pbl-steps">
              {SPONSOR.steps.map((s, i) => (
                <li key={s.what}>
                  <span className="va-step-number" aria-hidden="true">{i + 1}</span>
                  <span>
                    <strong>{s.what}</strong> {s.detail}
                  </span>
                  <span className="va-pbl-time">{s.time}</span>
                </li>
              ))}
            </ol>
            <p className="text-muted" style={{ margin: "12px 0 0", fontSize: 14 }}>{SPONSOR.timeNote}</p>
          </Blueprint>
          <Blueprint className="va-pbl-card" style={{ padding: "20px 22px" }}>
            <h6 style={{ margin: "0 0 6px" }}>What you get</h6>
            <ul className="va-pbl-list">
              {SPONSOR.gets.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </Blueprint>
        </div>

        <Blueprint style={{ padding: "20px 22px" }}>
          <h6 style={{ margin: "0 0 4px" }}>How it differs from an internship</h6>
          <p className="text-muted" style={{ margin: "0 0 12px", fontSize: 14.5 }}>{INTERNSHIP_COMPARE.note}</p>
          <div className="va-pbl-compare" role="table" aria-label="Internship compared with a sponsored project assessed with VARIA">
            <div className="va-pbl-compare-row va-pbl-compare-head" role="row">
              {INTERNSHIP_COMPARE.head.map((h, i) => (
                <span key={i} role="columnheader">{h}</span>
              ))}
            </div>
            {INTERNSHIP_COMPARE.rows.map((r) => (
              <div key={r[0]} className="va-pbl-compare-row" role="row">
                <strong role="rowheader">{r[0]}</strong>
                <span role="cell">
                  <em className="va-compare-tag">Internship</em>
                  {r[1]}
                </span>
                <span role="cell">
                  <em className="va-compare-tag">Project + VARIA</em>
                  {r[2]}
                </span>
              </div>
            ))}
          </div>
        </Blueprint>
      </section>

      {/* ── 5. Worked example ──────────────────────────────────────── */}
      <section className="va-pbl-section" aria-labelledby="pbl-example">
        <SectionHead id="pbl-example" kicker="5 · Worked example" title={EXAMPLE.title} />
        <div>
          <span className="va-pbl-illustrative">Illustrative · fictional company</span>
          <p className="va-pbl-body" style={{ marginTop: 10 }}>{EXAMPLE.setup}</p>
        </div>
        <Blueprint style={{ padding: "20px 22px" }}>
          <div className="va-quote" style={{ marginBottom: 14 }}>
            <strong>The sponsor's problem:</strong> {EXAMPLE.problem}
          </div>
          <div className="va-two" style={{ gap: 16, marginBottom: 16 }}>
            <div>
              <div className="va-heading-16" style={{ marginBottom: 6 }}>The skill every team is graded on</div>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55 }}>{EXAMPLE.construct}</p>
            </div>
            <div>
              <div className="va-heading-16" style={{ marginBottom: 6 }}>Rubric the sponsor validated</div>
              <ul className="va-pbl-list">
                {EXAMPLE.rubric.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="va-heading-16" style={{ marginBottom: 4 }}>Six teams, six versions of the same problem</div>
          <table className="va-pbl-teams">
            <thead>
              <tr>
                <th scope="col">Team</th>
                <th scope="col">Their version (the surface)</th>
                <th scope="col">Individual checkpoint</th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLE.teams.map((t) => (
                <tr key={t.team}>
                  <th scope="row">{t.team}</th>
                  <td data-label="Version">{t.version}</td>
                  <td data-label="Checkpoint">{t.checkpoint}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Blueprint>
        <div className="va-two">
          <Blueprint className="va-pbl-card">
            <div className="va-heading-16">How the term runs</div>
            <ul className="va-pbl-list">
              {EXAMPLE.timeline.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </Blueprint>
          <Blueprint className="va-pbl-card">
            <div className="va-heading-16">What everyone ends up with</div>
            <ul className="va-pbl-list">
              {EXAMPLE.result.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </Blueprint>
        </div>
      </section>

      {/* ── 6. How to start ────────────────────────────────────────── */}
      <section className="va-pbl-section" aria-labelledby="pbl-start">
        <SectionHead id="pbl-start" kicker="6 · Next step" title="How to start: a pilot in one term" sub={PILOT.sub} />
        <ol className="va-phase-grid">
          {PILOT.phases.map((p, i) => (
            <li key={p.title}>
              <Blueprint className="va-phase-card">
                <span className="va-step-number">{String(i + 1).padStart(2, "0")}</span>
                <div className="va-pbl-stage-when" style={{ marginTop: 6 }}>{p.when}</div>
                <div className="va-heading-16" style={{ marginTop: 2 }}>{p.title}</div>
                <p style={{ margin: "6px 0 0", fontSize: 15, lineHeight: 1.55 }}>{p.body}</p>
              </Blueprint>
            </li>
          ))}
        </ol>
        <p className="text-muted" style={{ margin: 0, fontSize: 14.5, maxWidth: "76ch" }}>{PILOT.honest}</p>
        <div className="va-btn-row">
          {NEXT_LINKS.map((l, i) =>
            i === 0 ? (
              <Link key={l.to} to={l.to} className="btn btn-primary blueprint" style={{ textDecoration: "none" }}>
                <Corners />
                {l.label}
              </Link>
            ) : (
              <Link key={l.to} to={l.to} className="btn btn-secondary" style={{ textDecoration: "none" }}>
                {l.label}
              </Link>
            ),
          )}
        </div>
      </section>

      {/* ── 7. Sources ─────────────────────────────────────────────── */}
      <section className="va-pbl-section" aria-labelledby="pbl-sources">
        <SectionHead
          id="pbl-sources"
          kicker="7 · Sources"
          title="Sources"
          sub="Facts about WPI come from WPI's own pages and published research. Miami Dade College and WPI have no partnership; WPI is cited as a public example of the model."
        />
        <ol className="va-pbl-sources">
          {SOURCES.map((s) => (
            <li key={s.id} id={`src-${s.id}`}>
              {s.cite}{" "}
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.url.replace(/^https?:\/\//, "")}
              </a>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
