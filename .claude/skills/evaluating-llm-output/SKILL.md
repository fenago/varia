---
name: evaluating-llm-output
description: "Evaluates VARIA's model output with its LLM judge and computed metrics: judge prompt and 5-sample self-consistency with median aggregation, (x-1)/4 normalisation, TF-IDF cosine, 4-gram Jaccard, Flesch sigma, the P3 proxy and joint score J, calibration against human raters, the pre-registered cross-family judge panel, and vitest regression tests. Use when changing the judge, a metric, a threshold or metric version, when judge scores look suspicious, or when planning validation of the integrity checks."
---

# Evaluating LLM output

## The app's P2 judge (`src/lib/llm/prompts/judge.ts`)

- Sees **one** candidate version plus the construct, construct dimensions, rubric criterion names and the original task. Never sees other versions, so scores are independent across the set.
- Scores each construct dimension 1–5 (5 = elicited exactly as the original, 1 = absent or replaced). Surface change is explicitly not a reason to lower a score. Two-sentence rationale.
- When the version carries controlled figures, an extra dimension `Solvable with this version's figures` (1–5) counts toward equivalence (`SOLVABILITY_DIMENSION`).
- Run `judgeSamples` independent calls per version (default 5, Formative preset 3), concurrency 4, effort `low` (`src/lib/llm/shape.ts`). Model labels mapped back to dimensions by fuzzy match and clamped 1–5 (`scoresToRecord` in `src/lib/llm/live.ts`).
- Aggregation (`aggregateJudge`, `src/lib/metrics/report.ts`): per dimension, **median** across samples → **mean** across dimensions → `(x − 1) / 4` → clamp to [0, 1]. Set equivalence is the mean over versions; gate ≥ 0.90; versions below threshold are named as P2 outliers.

## The pilot judge was different (do not mix them up)

Paper §3.4, §4.3, Table 1: one **set-level** call per cell over the first six variants, anchored scale 1.0 / 0.7 / 0.4 / 0.0, temperature 0.7, Claude Sonnet 4.6. Paper §5 and §7 flag a **ceiling effect** near 0.97 and that set-level scoring can mask per-variant drift. App numbers and pilot numbers are not directly comparable.

## Metric definitions (`src/lib/metrics/`, definition version 4 in `version.ts`)

| Metric | Definition | File |
|---|---|---|
| Boilerplate strip (v3) | Lines of ≥ 4 words appearing verbatim in ≥ 60% of the set are removed before P1 | `boilerplate.ts` |
| P1 cosine | Stop words removed, unigrams + bigrams, raw tf, idf = ln((N+1)/df) so set-wide terms are floored, L2-normalised; mean over all pairs | `cosine.ts` |
| P1 4-gram | Mean pairwise Jaccard of word 4-gram sets; also the most-similar pair | `ngram.ts` |
| P1 gate | cosine ≤ 0.15 **and** 4-gram mean ≤ 0.35 **and** most-similar pair ≤ 0.5 | `buildChecks`, `src/shared/thresholds.ts` |
| P4 | Flesch = 206.835 − 1.015·(words/sentences) − 84.6·(syllables/words), heuristic syllables; population σ across set; gate ≤ 8.0 | `flesch.ts`, `stats.ts` |
| P3 proxy | σ Flesch of adapted model answers; advisory, always labelled "provisional proxy" | `report.ts` |
| J | ¼(1−cosine) + ¼·equivalence + ¼(1−σ̃R) + ¼(1−σ̃φ), σ̃ = min(σ/45, 1); context only, never the gate | `jointScore` |

The paper's J differs (two P1 terms, Flesch σ/20, no P3 term; paper §3.1). Thresholds are bound to a metric version: a definition change starts a new threshold version and never re-scores released runs (`CLAUDE.md` Console).

## Calibration against humans (not yet in the app)

Pre-registered in paper §7: blinded human-expert validation on a stratified sub-sample. Default protocol to propose:

1. Stratify versions by judge score band and strategy; include known failures (paraphrastic copy, construct drift) as checks.
2. Two or more blinded experts score the same dimensions on the same 1–5 anchors, without seeing judge scores.
3. Report rank correlation and an agreement statistic per dimension (choose with `psychometrician`); look for systematic offset near the top of the scale.
4. Recalibrate the threshold or the prompt only on a held-out half; report both halves.

Never state an agreement figure that has not been measured.

## Cross-family judging (pre-registered, not yet run)

`experiments/run_followup.py`: per-variant scoring by a three-family panel (`anthropic/claude-sonnet-4.6`, `openai/gpt-5.5`, `google/gemini-3.1-pro-preview`), median across the panel; fixed adapter model for variant-conditioned solutions; blind rubric application for full P3; full-set embedding diversity; default 3 trials. In the app the judge is a Claude model (`JUDGE_MODELS` in `src/shared/models.ts`), so intra-family coupling with a Claude generator remains a stated limitation.

## Regression tests

- `npm test` (vitest). Metric tests: `src/lib/metrics/{cosine,ngram,flesch,stats,report,wave6c}.test.ts`; judge aggregation is `describe("aggregateJudge")` in `report.test.ts`. Prompt and request tests: `src/lib/llm/prompts/prompts.test.ts`, `shape.test.ts`, `schemas.test.ts`.
- For any metric or judge change: add a test with a hand-computed expected value, a degenerate case (identical texts, one version, empty text), and a fixture check against a recorded run in `src/lib/store/fixtures/`.
- Bump `METRICS_VERSION` and `metricsVersionLabel` when a definition changes.

## Checklist when a score looks wrong

- [ ] Which judge and how many samples did the run record say (`Run.judgeModel`, `Run.judgeSamples`)?
- [ ] Are per-sample dimension scores spread or identical (self-consistency)?
- [ ] Did fuzzy dimension matching map labels correctly?
- [ ] Is a high P1 driven by copied boilerplate below the strip rule?
- [ ] Is the claim about app gates or paper thresholds?
