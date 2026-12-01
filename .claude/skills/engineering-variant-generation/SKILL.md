---
name: engineering-variant-generation
description: "Explains and changes how VARIA generates student versions: the four prompting strategies as implemented (zero-shot, few-shot with anchors, structured chain-of-thought fields, dimension-preserving tuples), the extract-to-release pipeline, concurrency, retries, failure handling, prompt caching and cost per student, plus what the paper found for each strategy. Use for prompt or strategy changes, model choice, failed or partial runs, cost estimates, or questions about which strategy to use."
---

# Engineering variant generation

## Pipeline (live mode)

| Step | What happens | Code |
|---|---|---|
| 1 Extract | Files parsed in browser; text (roster CSV excluded) sent to `extractBlueprint`; canonical solution drafted if none found | `src/lib/ingest/index.ts`, `src/lib/llm/live.ts`, `prompts/extract.ts`, `extractGuard.ts` |
| 2 Blueprint | Instructor reviews construct, rubric (4 levels, anchors), surface dimensions, controlled numbers; few-shot anchors generated once and cached on `blueprint.fewShotAnchors` | `prompts/anchors.ts`, `ui/pages/Blueprint.tsx` |
| 3 Assign | `buildAssignments` gives each version a distinct tuple over enabled dimensions (two largest dimensions cycled pairwise, the rest strided); seeded figures per version via `chooseQuantityValues` | `src/lib/store/orchestrator.ts` |
| 4 Generate | One call per version, streamed (`messages.stream(...).finalMessage()`), structured output; prior versions' first 200 characters included as a diversity nudge | `prompts/strategies.ts`, `live.ts` |
| 5 Consistency | If controlled figures are missing from text or model answer: one retry naming them, then keep and flag | `orchestrator.ts`, `src/lib/quantities` |
| 6 Judge | `judgeSamples` independent calls per version (default 5) | `prompts/judge.ts` (see `evaluating-llm-output`) |
| 7 Metrics + gate | `computeReport`: P1 cosine and 4-gram, P2 equivalence, P3 proxy, P4 Flesch σ; release gated on P1, P2, P4 individually | `src/lib/metrics/report.ts`, `src/shared/thresholds.ts` |
| 8 Outliers | P4 fail: versions more than `outlierSigma` (1.0) σ harder than mean, at least `outlierMinNamed` (3); P2 fail: versions below threshold. "Regenerate k and release" reruns only those, keeping ids and figures | `detectOutliers`, `DEFAULT_ADVANCED` in `src/shared/types.ts` |

Every strategy must return `{ text, adaptedSolution, surfaceAssignment }`; `adaptedSolution` feeds P3 and grading (`CLAUDE.md`).

## The four strategies as implemented (`prompts/strategies.ts`)

| Strategy | Prompt adds | Assignment tuple | Advanced knob |
|---|---|---|---|
| `zero-shot` | Blueprint + the four properties as constraints, no examples | strong hint | none |
| `few-shot` | Two positive anchors; two negative anchors (paraphrastic near-copy = P1 fail, construct drift = P2 fail) | strong hint | `negativeAnchors` (default true; false = paper's θ−FS) |
| `structured-cot` | Output fields in order: `constructMap`, `surfacePlan`, `draft`, `selfCheck` (P1–P4 booleans), `final`, `adaptedSolution`, `surfaceAssignment` | strong hint | `constructMap` (default true; false = θ−SC) |
| `dimension-preserving` | Tuple is mandatory; parity: Flesch within ±`readabilityBand` (5) of original, same step count, same criteria count, similar word count | mandatory | `readabilityBand` |

Differences from the paper's pilot (say which you mean): the pilot's few-shot arms both ran positive anchors only, and its structured CoT decomposed internally with no explicit self-check (paper §3.3). The app's defaults include negative anchors and an emitted self-check.

Threat profile → strategy: high-stakes → `structured-cot`; copy-at-scale → `dimension-preserving`; manual → any (`THREAT_TO_STRATEGY`).

## What the paper found (pilot, N=10, single draw, frontier means)

| Strategy | Cosine ↓ | Equivalence ↑ | 4-gram ↓ | Flesch σ ↓ | All-pass cells (Table 6) |
|---|---|---|---|---|---|
| Zero-shot | 0.086 | 0.968 | 0.077 | 6.69 | 7/9 |
| Few-shot | 0.051 | 0.838 | 0.027 | 10.73 | 2/9 |
| Structured CoT | 0.095 | 0.960 | 0.088 | 5.47 | 7/9 |
| Dimension-preserving | 0.053 | 0.909 | 0.014 | 11.29 | 6/9 |

Source: paper Table 3 and Table 6 (illustrative thresholds, not the app's). Also: few-shot vs zero-shot trade-off significant on all three axes, p = 0.004, survives Holm correction (Table 5); structured CoT and zero-shot indistinguishable (p = 0.58 on J); model × strategy interaction is large, e.g. Claude Opus 4.7 under dimension-preserving J = 0.704 vs Gemini 3.1 Pro 0.894 (Table 4). Validate the specific model-prompt pair, not the strategy ranking.

## Request rules (`src/lib/llm/shape.ts`, `CLAUDE.md` API conventions)

- Never send `temperature`, `top_p`, `top_k` (400 error on 5-family models per `CLAUDE.md`; `shapeRequest` strips them for all). Adaptive thinking on Opus/Sonnet; effort `high` for generate/extract, `low` for judge/short. Fable: no thinking key, server-side fallbacks. Haiku: budget thinking, no effort.
- Prompt caching: `system` and `stable` blocks are byte-identical across a run; per-version content goes in `volatile`. Do not move per-version text into the stable prefix.
- Model ids are exact strings from `src/shared/models.ts`. For current SDK practice use the `calling-the-model-api` skill.

## Concurrency, retries, failure

- `p-limit(concurrencyGenerate)` default 3, `p-limit(concurrencyJudge)` default 4, both clamped 1–8 (`orchestrator.ts`).
- `withRetry` (`src/lib/llm/errors.ts`): rate-limit, network and overloaded errors only, 3 tries, exponential backoff from 800 ms with jitter. SDK `maxRetries: 0`.
- Auth error → "key rejected", route to Settings. Refusal (`stop_reason === "refusal"`) or other API error → that version is `error`, run continues and ends `partial`. Run is persisted after every version; Resume regenerates only missing versions and judges unjudged ones (`runCompletion`).

## Cost per student

- Estimate: `estimateRunCost(n, judgeSamples, generator, judge, strategy)` in `src/shared/models.ts`, priced from the catalog with cache reads after the first call.
- Calibration point: recorded full-sheet run, Opus 5 structured CoT + Sonnet 5 × 5 judges, uncached, $0.285 per version (comment above `ESTIMATE_TOKENS`).
- Presets: High-stakes = Opus 5 + Sonnet 5 judge × 5 samples; Formative = Sonnet 5 + Sonnet 5 × 3.
- Levers: fewer judge samples, Sonnet generator, non-CoT strategy (lighter output), keep the cacheable prefix stable.

## Change checklist

- [ ] Prompt change keeps the three output fields and the stable/volatile split
- [ ] `npm test` passes (`src/lib/llm/prompts/prompts.test.ts`, `shape.test.ts`, `caching.test.ts`)
- [ ] Re-run one sample end to end live; compare report to its fixture in `src/lib/store/fixtures/`
- [ ] If thresholds or metric definitions change, that is `evaluating-llm-output` territory
