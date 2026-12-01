---
name: finding-and-writing-grants
description: "Finds funding that fits VARIA and the AIAA framework (federal, state, foundation) and drafts proposal sections: fit assessment, narrative, logic model, budget and justification, evaluation plan and sustainability plan. Use for grant searches, funding opportunities, Grants.gov, NSF, Department of Education or Department of Labor programs, foundation proposals, letters of inquiry, logic models, budgets, or evaluation and sustainability sections."
---

# Finding and writing grants

Start from what is already funded: the AI Assessment Grant and its Statement of Work (`src/shared/about.ts`, `src/shared/outcomes.ts` GRANT_CONTEXT). A new proposal must complement it, not double-count its activities or outcomes. Preliminary evidence: the VARIA paper (`paper/paper_final.md`), with its §7 limitations stated.

## Find

- **Federal:** search Grants.gov (the Grants.gov tools if connected: `grantsgov_search_opportunities`, then `grantsgov_get_opportunity`). Keywords: assessment, artificial intelligence, workforce, community college, credential, career pathways, employer partnership. Filter applicant eligibility to public institutions of higher education; include posted and forecasted. Read the full record for eligibility, cost share, award range, deadline and the Assistance Listing Number, then the agency's own solicitation.
- **Agencies to check** (confirm each program is currently open): NSF (for example its Advanced Technological Education program and education research programs), U.S. Department of Education (for example FIPSE), U.S. Department of Labor workforce programs.
- **State:** Florida Department of Education and state workforce programs; verify what is current.
- **Foundations:** education and workforce funders; check current priorities and whether they accept unsolicited proposals. Coordinate with MDC's grants office and foundation on process and indirect-cost rate.
- Never state a deadline, amount or eligibility rule without a dated source (`researching-the-web`).

## Fit check

| Criterion | 1–3 | Note |
|---|---|---|
| Mission match (authentic assessment, AI, workforce) | | |
| MDC eligible as applicant | | |
| Award size versus need | | |
| Timeline versus capacity | | |
| Cost share required | | |
| Reporting burden | | |

Pursue only if eligibility is confirmed and the total supports the effort.

## Logic model

| Inputs | Activities | Outputs | Short-term outcomes | Long-term outcomes |
|---|---|---|---|---|
| Faculty time, employer partners, VARIA | Employer co-design sessions | Validated blueprints | % assessments validated by employers (goal 75%, `emp-validated`) | Employer adoption of skill indicators |

Add assumptions and external factors under the table. Take outcome metrics and targets from `outcomes.ts`; do not invent new targets.

## Budget and justification

Typical lines: faculty release time, instructional design, employer participation, evaluation, travel to cohort convenings, model API use, indirect costs at MDC's negotiated rate (ask the grants office). Tie every line to an activity. The paper's pilot cost about USD 10 for 600 variants (§7): that is research compute only, not a production estimate. Production items still open: institution-held signing key, hosted verify endpoint, record store (`about.ts` GAPS).

## Evaluation plan

Design-based research cycles; RQ1 to RQ4 (`context.md`); four measurement streams (rubric data, process artifacts, employer surveys, equity analysis); baselines for every "+X%" target; IRB review (`protecting-research-participants`); external evaluator if the funder requires one.

## Sustainability

Open, reusable assets (`packaging-for-replication`), cohort adoption (15+ institutions, `inst-adoption`), governance that outlives the grant, low running cost of a browser-only app.

## Claim discipline

No student outcome results exist yet (every `result` in `outcomes.ts` is null); P3 rubric stability is not measured; copy-resistance is untested in a classroom.

## Opportunity brief

```
Opportunity: [title], [funder], [opportunity number or ALN]
Source: [URL], accessed [date]
Eligibility: ...   Award: ...   Cost share: ...   Deadline: ...
Fit: [score] — why
Overlap with the AI Assessment Grant: ...
Recommendation: pursue | watch | skip
```
