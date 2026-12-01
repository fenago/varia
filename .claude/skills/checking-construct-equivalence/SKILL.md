---
name: checking-construct-equivalence
description: "Judges whether a set of VARIA assessment variants measures the same construct at the same difficulty, using the four integrity properties P1–P4, their metrics, and both threshold sets: the paper's illustrative pilot thresholds and the app's stricter release gates. Use when reviewing an integrity report, deciding whether a variant set can be released, explaining a failed check, comparing prompting strategies, or interpreting the joint score J."
---

# Checking construct equivalence

Always say which threshold set you are using. The app's gates are stricter than the paper's (`docs/team/varia-app.md`).

## The four properties and both threshold sets

| | Property | Metric | Paper pilot threshold (§5, Table 6) | App release gate (`src/shared/thresholds.ts`, v2, set 2026-08-28) |
|---|---|---|---|---|
| P1 | Surface diversity ("versions look different") | mean pairwise TF-IDF cosine ↓, 4-gram Jaccard ↓ | cosine ≤ 0.25 and 4-gram ≤ 0.15 | cosine ≤ 0.15 (code also sets 4-gram ≤ 0.35 and most-similar pair ≤ 0.5) |
| P2 | Construct equivalence ("same skill measured") | LLM judge, [0,1] | ≥ 0.70 (one set-level call, first 6 variants) | ≥ 0.90 (median of 5 samples) |
| P3 | Rubric stability ("one rubric grades them all") | — | not measured | advisory only, "provisional proxy" (σ Flesch of adapted model answers) |
| P4 | Difficulty parity ("equally hard to read") | σ of Flesch reading-ease ↓ | ≤ 10 | ≤ 8.0 |

Release is gated on P1, P2 and P4 **individually**. The joint score J is context, never the gate (`docs/team/decision-log.md`). Frontier band for J: 0.81–0.88 on strategy means; individual cells 0.704–0.900 (`paper/paper_final.md` §5, Tables 2 and 4). The app computes J differently from the paper (σ/45 and a P3 proxy term vs. σ/20 and no P3 term; `CLAUDE.md` Domain rules), so do not compare an app J directly to a paper J.

## Pilot reference values (`paper/paper_final.md` §5 Table 3, frontier means)

Zero-shot: cosine 0.086, equivalence 0.968, 4-gram 0.077, σ Flesch 6.69. Structured CoT: 0.095, 0.960, 0.088, 5.47. Dimension-preserving: 0.053, 0.909, 0.014, 11.29. Few-shot: 0.051, 0.838, 0.027, 10.73. Under the paper's thresholds no strategy passed all properties in all nine cells (Table 6).

## Workflow

1. Read each property separately. Never let a strong P1 hide a weak P2: GPT-2's P1 "passes" were degeneracy, not diversity (Table 6 note).
2. Compare with the named threshold set; list pass/fail per property.
3. For a fail, name the outlier variants (the app does this) and the likely cause: diversity bought by varying reading register raises σ Flesch (§6); aggressive surface change displaces the construct (§3.1).
4. Recommend: regenerate the named k variants, or change strategy by threat profile: structured CoT for high stakes, dimension-preserving for copy-at-scale (`docs/team/varia-app.md`). Releasing over a failed gate needs a written reason and is audited.
5. State the measurement limits that apply: judge is set-level with a ceiling near 0.97; the pilot judge (Claude Sonnet 4.6) shares a family with one generator; diversity metrics are lexical; one generation draw at N = 10 (§5, §7).

## Output template

```
**Verdict:** release / regenerate k / change strategy  — threshold set: [paper | app gate]
| Property | Value | Threshold | Pass | Outlier versions |
**Why it failed (if it did):** ..
**Caveats that apply:** ..
```
