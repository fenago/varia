---
name: operationalizing-faculty-rollout
description: "Plans how VARIA rolls out to faculty across an institution: phased adoption (pilot, early adopters, department, institution), named champions, a training and support model, the Canvas workflow around the six instructor steps, the governance sign-offs needed before each phase, and the adoption measures and go/no-go gates between phases. Use when asked how to roll VARIA out, run a pilot-to-scale plan, set up faculty support, decide who signs off, or measure whether adoption is working."
---

# Operationalizing a faculty rollout

A rollout plan turns "faculty should use VARIA" into phases, owners, sign-offs and gates. Training content belongs to `developing-faculty` (Grace); this skill owns the operating plan around it.

## Starting facts (cite them, don't restate from memory)

- Phase 1 runs the pedagogical model on the existing LMS and faculty time before investing in tooling; next steps are the first employer co-design session and a manual pilot in a live course (`docs/team/decision-log.md`, 2026-05).
- Instructor journey, six steps: Load → Check blueprint → Make versions → Check versions → Release → Grade (`docs/team/varia-app.md`).
- On the deployed site, live mode uses the college's key held by the site; faculty paste nothing (`docs/team/varia-app.md`, decision 2026-12-01).
- Programs in scope: BS Applied AI, Applied AI AS, AI Practitioner CCC, BS Data Analytics, Business Intelligence AS (`docs/team/context.md`).
- Governance v1.1: three bodies plus two subgroups, five guardrails (AI tool approval, integrity, data retention, IP, equity) (`docs/team/context.md`).
- Grant outcome targets live in `src/shared/outcomes.ts` (e.g. `fac-trained`, `fac-tasks`, `inst-adoption`). Quote the target text from there; don't invent targets.

## Phases (default; adjust to the question)

| Phase | Scope | Entry gate (sign-offs) | Exit gate (evidence) |
|---|---|---|---|
| 0 Ready | 1 course, Dr. Lee + 1 employer | AI tool approval guardrail; privacy review of what goes to the model (HANDOFF privacy-compliance-counsel); IRB status if research data is collected (HANDOFF dbr-methodologist) | Blueprint signed by the employer; one variant set passes P1, P2, P4 |
| 1 Pilot | 3–5 faculty across the five programs, incl. 1 skeptic | Department chair consent; faculty workload agreement; student notice about AI-generated versions | Each pilot faculty completes the six steps once; hours per step logged; no unresolved integrity or equity incidents |
| 2 Early adopters | 10–20 faculty, 2+ programs | Steering Committee review of Phase 1 data; Equity Council review of disaggregated results | Second-term return rate; released sets per faculty; support tickets per release falling |
| 3 Department / institution | Program-wide | Academic policy update; Canvas LTI approval if tooling is used (HANDOFF lms-integration-engineer); budget line for model costs | Measures below stable for two terms |

Never skip a gate to hit a date. If a gate fails, the plan says what is repeated, not what is waived.

## Roles

- **Executive sponsor** (approves phases, budget). **Faculty champion per program** (peer demo, first answer to questions). **Instructional designer** (Canvas module, `designing-canvas-modules`). **Support owner** (named person, response-time target). **Data owner** (adoption dashboard). Name roles, not people, unless `docs/team/people.md` names them.

## Support model

- Tier 0: in-app StepIntro text, glossary, the 7½-minute explainer, a one-page job aid per step.
- Tier 1: champion office hours (weekly during a term's first four weeks).
- Tier 2: support owner for failed checks, cost questions, Canvas problems; escalate model or integrity defects to `product-lead`.
- Log every ticket by step (1–6). The step with the most tickets is the next UX fix (HANDOFF ux-designer).

## Canvas workflow (Phase 1 is manual)

Instructor runs steps 1–4 in VARIA → exports each student's version → posts per-student assignments or a module with release rules in Canvas → grades with the one rubric in SpeedGrader. Count the manual minutes; that number is the business case for LTI later. Don't promise LTI in Phase 1.

## Adoption measures (count artifacts, not attendance)

| Measure | Source | Why |
|---|---|---|
| Faculty who completed all six steps once / twice | VARIA workspace exports, faculty log | Use, not interest |
| Released variant sets per term; % passing on first generation | Integrity reports | Quality and friction |
| Instructor minutes per step | Time log in pilot | Workload honesty |
| Support tickets per release, by step | Ticket log | Where it breaks |
| Second-term return rate | Faculty roster | The real adoption signal |
| Student and employer outcomes | `src/shared/outcomes.ts` targets | Ties to the grant |

## Output template

```
**Rollout plan — [institution/program], [term range]**
| Phase | Scope | Owner | Entry sign-offs | Exit evidence | Dates |
**Support model:** tiers, named roles, response targets
**Measures:** [measure → source → target or "baseline first"]
**Risks:** top 3 with trigger and mitigation (managing-risks)
**Handoffs:** training (faculty-development-lead), policy (governance-policy-lead), privacy (privacy-compliance-counsel), Canvas (lms-integration-engineer)
```
