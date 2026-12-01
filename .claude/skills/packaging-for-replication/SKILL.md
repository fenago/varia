---
name: packaging-for-replication
description: "Packages VARIA and the AIAA framework so other institutions in the cohort and beyond can adopt them: separates what travels (architecture, blueprints, rubrics, process, governance) from what stays local (employers, scenarios, student data), defines the replication kit, and recommends open licenses. Use for replication kits, adoption guides, templates, sharing with WGU or cohort partners, open licensing, or the 15+ institutions adoption outcome."
---

# Packaging for replication

Principle: "Architecture travels; specific scenarios don't have to." (`docs/team/context.md`, Replication loop). Targets: 15+ institutions using shared assets (`inst-adoption`) and a shared rubric validated across 3+ institutions by Q2 2027 (`fac-rubric`), both in `src/shared/outcomes.ts`.

## Travels vs stays local

| Travels | Stays local |
|---|---|
| Browser-only architecture, bring-your-own-key model | Employer partners and their names |
| Blueprint format: competency, 4-level analytic rubric, model answer, locked and unlocked surface dimensions | Scenarios and challenge briefs (may be confidential) |
| Integrity checks P1–P4 and the threshold logic (say which set: app or paper) | Local threshold policy, owned by the assessment office |
| Strategy choice by threat profile | Student data, rosters, records |
| Six-step instructor process | Signing keys |
| Employer co-design protocol and survey | Governance members, IRB approvals, LMS setup |
| Governance v1.1 structure and five guardrails | Local legal review |
| Open Badges 3.0 credential shape | |
| Paper and benchmark code (`experiments/`) | |

## Replication kit

1. Start here: one page per audience (from `src/shared/audiences.ts`).
2. Blueprint template and samples (`public/samples/`).
3. Rubric template (4-level analytic).
4. Employer co-design kit: agenda, intake, sign-off, survey (`co-designing-with-employers`).
5. Integrity-check guide (table in `docs/team/varia-app.md`).
6. Governance starter: guardrails and decision-matrix template (`governing-ai-in-assessment`).
7. Privacy checklist for local counsel (`navigating-ferpa-and-privacy`).
8. Credential guide (`issuing-verifiable-credentials`).
9. Outcomes report template (`src/shared/outcomes.ts`).
10. Evidence base: the paper and its limitations.
11. Adoption log: who adopted what and how they adapted it (counts toward `inst-adoption`).

## Licensing

The repository has no LICENSE file and `package.json` is marked private, so VARIA has no declared open license; Dr. Lee decides. Recommend, do not assert:
- Documents, templates, rubrics, blueprints: CC BY 4.0.
- Code: MIT (simplest) or Apache 2.0 (adds an explicit patent grant).
- Before licensing, check MDC's IP policy and the WGU grant agreement terms on ownership and open sharing, and exclude employer scenarios and student work unless written permission covers them.

## Adopter checklist

Swap in local employers and scenarios; re-run the integrity checks on every localized set; set local thresholds in writing; complete local privacy and IRB review; name a local owner; log the adoption.

## Kit manifest template

```
Kit version: [n] ([date])   License: [proposed | decided]
Item | Source path | Travels as-is / Adapt / Replace locally | Owner
Known limits: P3 not measured; classroom copy-resistance untested
Adoption log: [institution, assets used, adaptations, date]
```
