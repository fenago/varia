/* type-scale: applied */
import { Link } from "react-router-dom";
import { Blueprint, Corners } from "@ui/components";
import { BRIDGE, COLLEGE, EMPLOYERS, type LinkedPoint } from "@shared/value";

function PointCard({ p }: { p: LinkedPoint }) {
  return (
    <Blueprint style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 6 }}>
      <div className="va-heading-16">{p.title}</div>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, flex: 1 }}>{p.body}</p>
      {p.link ? (
        <Link to={p.link.to} className="va-value-link">
          {p.link.label} →
        </Link>
      ) : null}
    </Blueprint>
  );
}

function SubHead({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div style={{ margin: "0 0 12px" }}>
      <h6 style={{ margin: 0 }}>{children}</h6>
      {sub ? <p className="text-muted" style={{ margin: "4px 0 0", fontSize: 14.5, maxWidth: "76ch" }}>{sub}</p> : null}
    </div>
  );
}

export default function Value() {
  return (
    <div className="va-page va-page-narrow" style={{ gap: 28 }}>
      <Blueprint className="va-dark" style={{ padding: "26px 28px" }}>
        <div className="va-kicker" style={{ color: "#b7c6d6" }}>Why it matters</div>
        <h3 style={{ margin: "6px 0 10px", maxWidth: "34ch", color: "#fff" }}>
          One assessment. Value on both sides.
        </h3>
        <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.6, maxWidth: "70ch", color: "#d5e0ea" }}>
          The college gets assessment it can defend. Employers get evidence they can check. Read the half that is yours.
        </p>
        <nav className="va-btn-row" style={{ marginTop: 18 }} aria-label="Jump to an audience">
          <a href="#college" className="btn btn-primary blueprint" style={{ textDecoration: "none" }}>
            <Corners />
            For the college (CIOL)
          </a>
          <a href="#employers" className="btn va-btn-onDark" style={{ textDecoration: "none" }}>
            For employers
          </a>
        </nav>
      </Blueprint>

      {/* ── For the college ─────────────────────────────────────────── */}
      <section id="college" className="va-audience" aria-labelledby="college-h">
        <header className="va-audience-head">
          <div className="va-kicker">Half one</div>
          <h4 id="college-h" style={{ margin: 0 }}>For the college (CIOL)</h4>
        </header>

        <div>
          <SubHead>Why it is valuable</SubHead>
          <div className="va-two">
            {COLLEGE.why.map((p) => <PointCard key={p.title} p={p} />)}
          </div>
        </div>

        <div>
          <SubHead>How it scales</SubHead>
          <div className="va-two">
            {COLLEGE.scale.map((p) => <PointCard key={p.title} p={p} />)}
          </div>
        </div>

        <div>
          <SubHead sub="Everything an oversight role needs is already a page in the app.">How you monitor it</SubHead>
          <div className="va-grid-3">
            {COLLEGE.monitor.map((p) => <PointCard key={p.title} p={p} />)}
          </div>
        </div>

        <div>
          <SubHead sub="Nothing here is built yet. Research items are pre-registered in the paper; product items come from the roadmap and the honest gaps.">What is next</SubHead>
          <div className="va-grid-3">
            {COLLEGE.roadmap.map((g) => (
              <Blueprint key={g.group} style={{ padding: "18px 20px" }}>
                <div className="va-heading-16" style={{ marginBottom: 8 }}>{g.group}</div>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: 15, lineHeight: 1.55, display: "flex", flexDirection: "column", gap: 4 }}>
                  {g.items.map((it) => <li key={it}>{it}</li>)}
                </ul>
              </Blueprint>
            ))}
          </div>
        </div>

        <Blueprint style={{ padding: "20px 22px" }}>
          <SubHead sub="Six steps for an instructor. Each one is a page.">How to use it</SubHead>
          <ol className="va-six-steps">
            {COLLEGE.steps.map((s) => (
              <li key={s.n}>
                <Link to={s.to}>
                  <span className="va-step-number">{s.n}</span>
                  <span>{s.label}</span>
                </Link>
              </li>
            ))}
          </ol>
          <div className="va-btn-row" style={{ marginTop: 16 }}>
            <Link to="/start" className="btn btn-primary blueprint" style={{ textDecoration: "none" }}>
              <Corners />
              Getting started
            </Link>
            <Link to="/import" className="btn btn-secondary" style={{ textDecoration: "none" }}>Load an assignment</Link>
            <Link to="/agents" className="btn btn-secondary" style={{ textDecoration: "none" }}>Ask the expert team</Link>
            <Link to="/guides" className="btn btn-secondary" style={{ textDecoration: "none" }}>Guides</Link>
          </div>
        </Blueprint>
      </section>

      {/* ── For employers ───────────────────────────────────────────── */}
      <section id="employers" className="va-audience" aria-labelledby="employers-h">
        <header className="va-audience-head">
          <div className="va-kicker">Half two</div>
          <h4 id="employers-h" style={{ margin: 0 }}>For employers</h4>
        </header>

        <div>
          <SubHead>Why it is valuable</SubHead>
          <div className="va-grid-3">
            {EMPLOYERS.why.map((p) => <PointCard key={p.title} p={p} />)}
          </div>
          <p className="text-muted" style={{ margin: "10px 0 0", fontSize: 14, maxWidth: "76ch" }}>{EMPLOYERS.honestNote}</p>
        </div>

        <Blueprint style={{ padding: "20px 22px" }}>
          <SubHead sub={EMPLOYERS.compare.note}>How it differs from an internship</SubHead>
          <div className="va-compare" role="table" aria-label="Internship compared with VARIA">
            <div className="va-compare-row va-compare-head" role="row">
              {EMPLOYERS.compare.head.map((h, i) => (
                <span key={i} role="columnheader">{h}</span>
              ))}
            </div>
            {EMPLOYERS.compare.rows.map((r) => (
              <div key={r[0]} className="va-compare-row" role="row">
                <strong role="rowheader">{r[0]}</strong>
                <span role="cell"><em className="va-compare-tag">Internship</em>{r[1]}</span>
                <span role="cell"><em className="va-compare-tag">VARIA</em>{r[2]}</span>
              </div>
            ))}
          </div>
        </Blueprint>

        <Blueprint style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 6 }}>
          <div className="va-heading-16">Sponsor a team project</div>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, maxWidth: "76ch" }}>
            Bring a problem for a whole course section to work on, the way Worcester Polytechnic Institute's
            project-based degree does. VARIA makes each team's version equivalent and gives every student an
            individual record you can verify.
          </p>
          <Link to="/pbl" className="va-value-link">
            Project-based learning with employers →
          </Link>
        </Blueprint>

        <div className="va-btn-row">
          {EMPLOYERS.links.map((l, i) =>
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

      {/* ── Closing band ────────────────────────────────────────────── */}
      <Blueprint className="va-dark" style={{ padding: "26px 28px" }}>
        <h3 style={{ margin: "0 0 16px", maxWidth: "40ch", color: "#fff" }}>{BRIDGE.line}</h3>
        <ol className="va-bridge-steps">
          {BRIDGE.steps.map((s, i) => (
            <li key={s.who}>
              <span className="va-bridge-n">{i + 1}</span>
              <span>
                <strong>{s.who}</strong> {s.what}
              </span>
            </li>
          ))}
        </ol>
      </Blueprint>
    </div>
  );
}
