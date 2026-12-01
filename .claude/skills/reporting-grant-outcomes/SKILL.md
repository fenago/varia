---
name: reporting-grant-outcomes
description: "Prepares honest progress and outcomes reports for the AI Assessment Grant and the WGU-led cohort, grounded in src/shared/outcomes.ts and the /outcomes page: indicators by lens (students, faculty, institution, employers), targets, data sources, evidence and status. Use for grant reports, Statement of Work deliverables, cohort check-ins, indicator definitions, dashboards, or when someone asks how VARIA is doing against its targets."
---

# Reporting grant outcomes

Ground: `src/shared/outcomes.ts`. Agreement: WGU Grant Participation Agreement, Statement of Work #1, effective July 2026, pilot term through March 31, 2028. Obligation: "Collect and submit artifacts tied to the pilot: assessment designs, student feedback, outcomes data."

Every outcome's `result` is `null` until data arrives; the `/outcomes` page then shows "Pending". To report a number, set `result: { value, asOf, note }` with the ISO date and the sample size or caveat.

## Required indicators and targets (verbatim metrics in `outcomes.ts`)

| Lens | id | Target |
|---|---|---|
| Students | `stu-engagement` | Engagement (interaction, time on task) +20% |
| Students | `stu-satisfaction` | Learner satisfaction survey |
| Students | `stu-mastery` | % at mastery +20% |
| Students | `stu-credentials` | Number of credentials earned |
| Faculty | `fac-trained` | 100+ faculty trained |
| Institution | `inst-persistence` | Retention and completion +10% |
| Institution | `inst-correlation` | Engagement–persistence correlation |
| Institution | `inst-adoption` | 15+ institutions using shared assets |
| Employers | `emp-validated` | 75% of assessments validated by employers |
| Employers | `emp-indicators` | 50% of partners adopt portable skill indicators |
| Employers | `emp-satisfaction` | Employer satisfaction survey |

Optional and practice outcomes are listed in the same file (for example `fac-rubric`: shared rubric validated across 3+ institutions by Q2 2027). The lens tallies (such as "4 required · 5 optional") come from the framework page and count more outcomes than the file lists; report only what the file tracks.

## Where data comes from

- **VARIA computes:** employer validations, the five-question employer survey from `/review`, endorsements, credentials, verification events, hire and ramp logs.
- **VARIA does not collect** engagement, time on task or persistence (`about.ts` GAPS): these need LMS and institutional research data, and a baseline.

## Status words

Not started · Instrument ready · Collecting · Reported (value, as of, n) · At risk (why, next step) · Not measurable yet (what is missing).

## Honesty rules

- Demo-cohort numbers are not pilot results. Paper results are research findings, not grant outcomes.
- Every percentage gets its numerator, denominator and date. Every "+X%" needs its baseline.
- Distinguish a partner's declared acceptance from observed verification events (GAPS).
- Small numbers: say so. Disaggregate for equity (RQ4) where numbers allow; suppress very small groups to protect privacy.
- Report misses as plainly as hits.

## Report template

```
Report: [period] · prepared [date] · source outcomes.ts @ [commit or date]
Summary: [3 sentences: what moved, what is behind, what we need]
| id | Outcome | Target | Result (as of, n) | Status | Evidence | Next step |
Risks to targets: [managing-risks IDs]
Artifacts submitted (SOW): designs, student feedback, outcomes data
```
