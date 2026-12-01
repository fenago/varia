---
name: building-validity-arguments
description: "Builds argument-based validity cases (Kane's scoring, generalization, extrapolation and decision inferences) for VARIA and AIAA scores, lining up reliability, rater-agreement and fairness evidence against each claim and naming what the pre-registered P3 follow-up must still supply. Use when someone asks whether VARIA scores or credentials are valid, what evidence supports a claim, how to defend the method to reviewers, accreditors or employers, or what the follow-up study must show."
---

# Building validity arguments

Default frame: Kane's interpretation/use argument. State the claim, then test each inference in the chain. A chain is only as strong as its weakest link; say which link that is.

## VARIA's chain (evidence on hand vs. still missing)

| Inference | Claim | Evidence now | Gap |
|---|---|---|---|
| **Scoring** | Rubric scores reflect the work | 4×4 observable anchors (`experiments/blueprints.json`); instructor grades the work, the judge only checks versions before release (`docs/team/varia-explainer-video.md`) | No inter-rater agreement data; P3 not measured (`paper/paper_final.md` §7) |
| **Generalization** | A score on my version = a score on any version | P2 judge equivalence 0.84–0.97 frontier; P4 σ Flesch 5.5–11.3 (§5 Table 3); app gates P1/P2/P4 (`docs/team/varia-app.md`) | Single draw, N = 10, set-level judge over first 6 variants, intra-family judge; rubric stability across versions unmeasured |
| **Extrapolation** | Score predicts on-the-job performance | Employer co-validation of criteria; walkthrough maps criteria to a 90-day review (`docs/team/context.md`) | No outcome data; RQ3 (employer trust and use) untested |
| **Decision** | Release, grades, credentials and hiring use are justified | Release gate with audited override; Open Badges 3.0 records | No study of decisions made from the evidence |
| **Fairness** (cuts across all) | No group or version is disadvantaged | P4 difficulty parity; difficulty-appeals count on the Roster (`CLAUDE.md`) | RQ4 equity analysis not yet run |

Dr. Lee's own wording: "the rubric track is still estimated, it's not measured. That's the next study, a blinded human panel in a classroom trial" (explainer video).

## The pre-registered follow-up (`paper/paper_final.md` §7–8)

Variant-conditioned canonical solutions; blind rubric application by a three-family judge panel (Anthropic, OpenAI, Google, median); inter-rater agreement against a blinded human expert panel; per-variant cross-family judging; true negative-anchor arm; full-set embedding diversity; multiple runs with a mixed-effects model at N ∈ {35, 100}; held-out B4 history blueprint as a generalization probe; a randomised classroom study of behavioural copy-resistance. Harness: `experiments/run_followup.py`.

## Workflow

1. Write the exact interpretation and use (e.g. "a level-3 score on criterion X means the student can do X on the job").
2. Fill the table above for that claim; cite every number.
3. For reliability: rater agreement on ordinal 4-level scores (default: weighted kappa for two raters, ICC for a panel); set the acceptance level in the pre-registration, not after. No target is set in project documents.
4. Name the weakest link and the cheapest study that would strengthen it.
5. List claims you must not make: P3 measured, copy-resistance shown, judge agreement equals human agreement.

## Output template

```
**Claim (interpretation + use):** ..
| Inference | Evidence (source) | Strength: strong/partial/missing | Next evidence |
**Weakest link:** ..   **Do not claim:** ..
**Study to run next:** [design, sample, statistic, pre-registered threshold]
```
