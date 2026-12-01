---
name: engineering-learning-analytics
description: "Designs VARIA's Data Pipeline layer: the competency growth map, equity analytics disaggregated by entry pathway, opt-in employer reporting, the research export, event standards (xAPI vs Caliper), small-cell suppression and a metric definition template, all grounded in the data the app already stores. Use for dashboards, indicators, grant or research data sets, equity breakdowns, employer reports, or any question about what VARIA can measure about students."
---

# Engineering learning analytics

Target: the **Data Pipeline** layer, feeding four places after grading: competency growth map, equity analytics by entry pathway, employer reporting module (student opt-in), and the framework version-up loop (`docs/team/context.md`, walkthrough "After grading"). Today the app has no shared store, so every analytic below is computed per browser workspace until an ADR adds one (`architecting-varia`).

## What data exists today (`src/shared/types.ts`)

| Data | Type | Use |
|---|---|---|
| Rubric levels 0–3 per criterion, total, who graded, `basis` (instructor or AI suggestion) | `Grade` | Competency scores; exclude `basis: "suggested"` from analytics |
| Criterion → skills | `Criterion.skillKeys`, `SkillTag` (may carry an O*NET or partner code) | Growth map axes |
| Per-version metrics and flags | `Variant.metrics`, `IntegrityReport` | Fairness of the versions themselves |
| Evidence records, endorsements (1–5, meets bar), outcomes (interviewed, offered, hired, ramped) | `EvidenceRecord`, `Endorsement`, `OutcomeEvent` | Employer reporting, RQ3 |
| Consent | `PortfolioShare`, `submissionIncluded` | Gate for any employer-facing data |
| Employer goals | `EMPLOYER_GOALS` in `src/shared/thresholds.ts` (validated 75%, adopted 50%, satisfaction mean 1–5) | Outcomes and Console tiles |

**Not stored anywhere yet:** entry pathway, demographics, prior credits. Equity analytics needs a new field, a lawful source (institutional research data, not self-report inside VARIA by default), and IRB or governance approval. Hand off: `privacy-compliance-counsel`, `dbr-methodologist`.

## The four products

1. **Competency growth map (student-facing).** Per skill key, level over time across blueprints. Show levels, not percentiles. Only instructor-saved grades.
2. **Equity analytics (RQ4).** Disaggregate rubric outcomes and appeal rates by entry pathway (and approved groups), plus a version-level check: did students in a group receive harder versions (reading ease, P4 outliers)? Report gaps with counts and intervals, not just means. Method: `analyzing-equity-gaps`.
3. **Employer reporting (opt-in only).** Only records a student shared (`PortfolioShare` not revoked, organisation matches or public). Aggregates to partners must still pass suppression.
4. **Research export.** De-identified table: pseudonymous learner ID (`learnerIdFor` in `src/lib/store/employer.ts`), blueprint, strategy, version metrics, criterion levels, approved group fields. No names, emails or submission text unless consented and IRB-approved.

## Small-cell suppression

- Set a minimum cell size with MDC Institutional Research and the IRB (verify MDC policy); do not pick one ad hoc.
- Suppress any cell below it, and **complementary-suppress** so a hidden cell cannot be recovered from totals.
- Apply to every audience: dashboards, employer reports, grant reports, exports.
- Combine pathways or terms rather than show unstable numbers; say "too few students to report" in plain words.

## Event standards (general; verify current versions)

| | xAPI | Caliper |
|---|---|---|
| Steward | ADL (Advanced Distributed Learning) | 1EdTech |
| Shape | actor–verb–object statements, stored in a Learning Record Store (LRS) | typed events in metric profiles, sent from a sensor to an endpoint |
| Fit | Flexible; common outside the LMS | Canvas can emit Caliper events (verify Canvas Live Events support) |

Default: do **not** adopt an event standard in Phase 1; export tables. Choose later based on what MDC's data warehouse already ingests. An event stream implies a server (ADR).

## Metric definition template

```markdown
### <Metric name>
- Question it answers:
- Audience: student / instructor / institution / employer / research
- Formula: numerator, denominator, aggregation, time window
- Source fields: types.ts fields and file paths
- Inclusions and exclusions: (e.g. instructor-saved grades only; revoked shares excluded)
- Disaggregation: groups allowed; minimum cell size; suppression rule
- Consent and approval: opt-in required? IRB? governance sign-off?
- Target or comparison: (cite source, or "none set")
- Known limits: (e.g. P3 is a proxy; judge ceiling near 0.97)
- Owner and review date:
```

## Checklist

- [ ] Every number traces to a stored field and a formula
- [ ] AI-suggested grades excluded
- [ ] Consent checked before anything leaves the instructor's view
- [ ] Suppression applied, including complementary cells
- [ ] New fields or shared storage routed through an ADR and privacy review
