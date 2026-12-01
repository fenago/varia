---
name: building-analytic-rubrics
description: "Writes and reviews VARIA analytic rubrics: four criteria, four performance levels each, observable anchors, every criterion mapped to a competency, and a scorability check so one rubric grades every student version. Use when drafting, revising or auditing a rubric, scoring guide or performance levels, preparing a rubric for employer sign-off, or checking whether a rubric survives surface variation (P3)."
---

# Building analytic rubrics

VARIA's format is fixed: **4 criteria × 4 levels** (`paper/paper_final.md` §3.2). Level keys in the released blueprints are `1_developing`, `2_approaching`, `3_meets`, `4_exceeds` (`experiments/blueprints.json`). The app's Grade page scores each criterion 0–3 (`CLAUDE.md`, Grade); treat 0–3 as levels 1–4 and say so when reporting scores.

## Real example (B1 AI Solution Audit, `experiments/blueprints.json`)

| Stakeholder communication | Anchor |
|---|---|
| 1 Developing | Technical jargon dominates; non-technical reader would not act. |
| 2 Approaching | Translates findings but buries the decision-relevant tradeoff. |
| 3 Meets | Frames the tradeoff for the non-technical audience explicitly. |
| 4 Exceeds | Anticipates follow-up questions and pre-empts them in the framing. |

Note the pattern: each level adds one observable thing; none uses "good", "excellent" or "adequate".

## Workflow

1. Start from the blueprint's competency and its 4 criteria (`designing-authentic-assessments`). One criterion = one dimension; split any criterion that joins two skills with "and".
2. Write level 3 (Meets) first: what a competent new hire does. Then level 4 adds depth, level 2 removes one element, level 1 describes the typical miss.
3. Make anchors **observable in the artifact** (states, names, quantifies, documents, rejects with reason). Grader should be able to point to the sentence.
4. Make anchors **surface-neutral**: no scenario details (no "zip code", "hotel"). B1 says "protected-attribute risk", which fits every version. This is what P3 (one rubric grades them all) depends on.
5. Include a process criterion where the task has checkpoints (B1–B3 all have "Documented reasoning process").
6. Map each criterion to a competency and to the artifact(s) that evidence it.
7. Get employer sign-off that criteria match on-the-job judgment (`docs/team/context.md`, walkthrough week 1).

## Scorability check (run before release)

- [ ] Two levels never describe the same work; adjacent anchors differ by one observable feature.
- [ ] No anchor needs knowledge of a specific version to apply.
- [ ] Every anchor can be checked from the submitted artifacts.
- [ ] Spot-check by hand: apply the rubric to the adapted model answer of three different versions. P3 in the app is only an advisory proxy, and its own advice is "Spot-check three versions against the rubric by hand" (`src/shared/thresholds.ts`).
- [ ] Two graders score the same 3–5 samples blind; discuss every disagreement over one level and rewrite the anchor that caused it.

Never say rubric stability is measured: the pilot did not measure P3 (`paper/paper_final.md` §7).

## Output template

```
**Blueprint:** .. | **Competency:** ..
| Criterion (→ competency, artifact) | 1 Developing | 2 Approaching | 3 Meets | 4 Exceeds |
|---|---|---|---|---|
**Scorability check:** [pass/fail per item, with fixes]
**Needs employer sign-off on:** ..
```
