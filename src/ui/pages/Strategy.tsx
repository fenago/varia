/* type-scale: applied */
import { Link } from "react-router-dom";
import { Blueprint } from "@ui/components";
import { GRANT_CONTEXT, OUTCOME_LENSES, type Outcome } from "@shared/outcomes";
import {
  OWNERS,
  PARTNER_NEEDS,
  PHASES,
  PHASE_LABEL,
  RISKS,
  STRATEGIES,
  THEORY_OF_CHANGE,
  type OutcomeStrategy,
} from "@shared/strategy";

const BY_ID = new Map(STRATEGIES.map((s) => [s.id, s]));

function OutcomeCard({ o, s }: { o: Outcome; s: OutcomeStrategy | undefined }) {
  return (
    <Blueprint className="va-strat-card">
      <div className="va-heading-16">{o.outcome}</div>
      <div className="text-muted" style={{ fontSize: 14, lineHeight: 1.45 }}>{o.metric}</div>
      {s ? (
        <dl className="va-strat-dl">
          <dt>How</dt>
          <dd>
            {s.levers.length ? (
              s.levers.map((l, i) => (
                <span key={l.label}>
                  {i > 0 ? " · " : ""}
                  {l.to ? <Link to={l.to}>{l.label}</Link> : l.label}
                </span>
              ))
            ) : (
              <span className="text-muted">Outside the app: college records</span>
            )}
          </dd>
          <dt>Owner</dt>
          <dd>{s.owner}</dd>
          <dt>Starts</dt>
          <dd>{PHASE_LABEL[s.phase]}</dd>
          <dt>Measured</dt>
          <dd>
            {s.measure}{" "}
            <span className={s.inApp ? "tag tag-accent" : "tag"} style={{ whiteSpace: "nowrap" }}>
              {s.inApp ? "Counted in the app" : "Outside the app"}
            </span>
          </dd>
        </dl>
      ) : null}
    </Blueprint>
  );
}

export default function Strategy() {
  return (
    <div className="va-page va-page-narrow" style={{ gap: 28 }}>
      {/* Theory of change */}
      <Blueprint className="va-dark" style={{ padding: "26px 28px" }}>
        <div className="va-kicker" style={{ color: "#b7c6d6" }}>How we get there</div>
        <h3 style={{ margin: "6px 0 14px", maxWidth: "34ch", color: "#fff" }}>
          One idea behind every outcome
        </h3>
        <ol className="va-toc-flow" aria-label="Theory of change">
          {THEORY_OF_CHANGE.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p style={{ margin: "14px 0 0", fontSize: 16.5, lineHeight: 1.6, maxWidth: "70ch", color: "#d5e0ea" }}>
          {THEORY_OF_CHANGE.line}
        </p>
        <div style={{ marginTop: 14, fontSize: 14.5, color: "#8fa8bf" }}>
          {GRANT_CONTEXT.term} (dates per the Statement of Work).{" "}
          <Link to="/outcomes" style={{ color: "#d5e0ea" }}>See the outcomes this plan serves →</Link>
        </div>
      </Blueprint>

      {/* Phases */}
      <section aria-labelledby="phases-h">
        <h5 id="phases-h" style={{ margin: "0 0 6px" }}>Four phases, in order</h5>
        <p className="text-muted" style={{ margin: "0 0 14px", fontSize: 15, maxWidth: "76ch" }}>
          A sequence, not a calendar. Each phase starts when the one before has shown it works. The
          grant term above is the outer bound.
        </p>
        <ol className="va-phase-grid">
          {PHASES.map((p) => (
            <li key={p.key}>
              <Blueprint className="va-phase-card">
                <span className="va-step-number">{String(p.n).padStart(2, "0")}</span>
                <div className="va-heading-16" style={{ marginTop: 6 }}>{p.title}</div>
                <p style={{ margin: "6px 0 0", fontSize: 15, lineHeight: 1.55 }}>{p.body}</p>
                <div className="va-muted-115" style={{ marginTop: "auto", paddingTop: 10 }}>{p.source}</div>
              </Blueprint>
            </li>
          ))}
        </ol>
      </section>

      {/* Owners */}
      <Blueprint style={{ padding: "20px 22px" }}>
        <h6 style={{ margin: "0 0 4px" }}>Who owns the work</h6>
        <p className="text-muted" style={{ margin: "0 0 12px", fontSize: 14.5 }}>
          Roles from the project team. The owner named on each outcome below is a proposed role, not a recorded assignment.
        </p>
        <dl className="va-owner-dl">
          {OWNERS.map((o) => (
            <div key={o.role}>
              <dt>{o.role}</dt>
              <dd>{o.who}</dd>
            </div>
          ))}
        </dl>
      </Blueprint>

      {/* Per outcome */}
      <section aria-labelledby="outcomes-h" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div>
          <h5 id="outcomes-h" style={{ margin: "0 0 6px" }}>Outcome by outcome</h5>
          <p className="text-muted" style={{ margin: 0, fontSize: 15, maxWidth: "76ch" }}>
            For each outcome in the grant report: the levers in VARIA that already exist, who owns it, when the
            work starts, and how progress is measured. Where the app does not produce the number, we say so.
          </p>
        </div>
        {OUTCOME_LENSES.map((lens) => (
          <div key={lens.key}>
            <div className="va-row-flex" style={{ justifyContent: "space-between", flexWrap: "wrap", marginBottom: 10 }}>
              <h6 style={{ margin: 0 }}>{lens.title}</h6>
              <span className="text-muted" style={{ fontSize: 14 }}>{lens.tally}</span>
            </div>
            <div className="va-two">
              {lens.outcomes.map((o) => (
                <OutcomeCard key={o.id} o={o} s={BY_ID.get(o.id)} />
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Partners */}
      <section aria-labelledby="needs-h">
        <h5 id="needs-h" style={{ margin: "0 0 12px" }}>What we need from partners</h5>
        <div className="va-two">
          {PARTNER_NEEDS.map((n) => (
            <Blueprint key={n.who} style={{ padding: "18px 20px" }}>
              <div className="va-heading-16" style={{ marginBottom: 8 }}>{n.who}</div>
              <ul style={{ margin: 0, paddingLeft: 20, fontSize: 15, lineHeight: 1.55, display: "flex", flexDirection: "column", gap: 4 }}>
                {n.asks.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </Blueprint>
          ))}
        </div>
      </section>

      {/* Risks */}
      <Blueprint style={{ padding: "22px 24px" }}>
        <h5 style={{ margin: "0 0 4px" }}>Risks, and what we do about them</h5>
        <p className="text-muted" style={{ margin: "0 0 12px", fontSize: 14.5, maxWidth: "76ch" }}>
          Most come from the limitations section of the VARIA paper (Lee, 2026, §7) and the honest gaps on the About page.
        </p>
        <div className="va-risk-list" role="list">
          <div className="va-risk-row va-risk-head" aria-hidden="true">
            <span>Risk</span>
            <span>Mitigation</span>
            <span>Source</span>
          </div>
          {RISKS.map((r) => (
            <div key={r.risk} className="va-risk-row" role="listitem">
              <strong>{r.risk}</strong>
              <span>{r.mitigation}</span>
              <span className="va-muted-115">{r.source}</span>
            </div>
          ))}
        </div>
      </Blueprint>
    </div>
  );
}
