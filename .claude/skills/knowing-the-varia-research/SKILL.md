---
name: knowing-the-varia-research
description: "Exact content of Dr. Lee's VARIA paper (Lee, 2026): the four integrity properties, metrics and joint score, blueprints, prompting strategies, the 600-variant pilot, every result table, the permutation tests, threshold gating, limitations and the pre-registered follow-up. Use for any question about what the research found, measured, claims or does not claim, and to fact-check slides, articles or talking points about VARIA."
---

# Knowing the VARIA research

Source of truth: `paper/paper_final.md` (Lee, E. (2026). *VARIA: Benchmarking Frontier LLMs on Construct-Equivalent Assessment Variant Generation.* EdArXiv. https://osf.io/preprints/edarxiv/u6xef_v1). Released code and results: `experiments/` (`blueprints.json`, `outputs/summary.json`, `gap_analysis.py`, `run_followup.py`). Cite by section and table, e.g. `(paper §5, Table 3)`. If this digest and the paper ever disagree, the paper wins.

## The question

AIAA replaces surveillance with per-student variation: every student gets a unique-yet-equivalent task, so copying is useless. That integrity guarantee rests on an **unverified capability**: that LLMs can generate variant sets that are at once surface-distinct, construct-equivalent, rubric-applicable and difficulty-matched. VARIA turns that presumption into a falsifiable, measurable claim (§1).

## Formal model (§3.1)

Blueprint `B = (C, R, s*)`: competency construct, analytic rubric, expert canonical solution. Generator `G_θ` maps B to N variants. Four properties:

| | Property | Pilot metric | Pilot status |
|---|---|---|---|
| P1 | Surface diversity | mean pairwise TF-IDF cosine (unigrams+bigrams, stop words removed) and 4-gram Jaccard overlap (lower = more diverse) | measured |
| P2 | Construct equivalence | one set-level LLM-judge score on [0,1], anchored 1.0 / 0.7 / 0.4 / 0.0, covering the first six variants | measured |
| P3 | Rubric stability | rubric applied to variant-adapted canonical solutions | **not measured; pre-registered for the follow-up** |
| P4 | Difficulty parity | standard deviation of Flesch reading-ease across the set (plus word-count dispersion) | measured |

Joint score as implemented: `J = ¼(1 − mean cosine) + ¼ J_V + ¼(1 − mean 4-gram overlap) + ¼(1 − min(σ_Flesch/20, 1))`; failure score `F = 1 − J`. Diversity contributes two of four terms and there is **no P3 term** (§3.1).

The properties trade off: pushing P1 tends to degrade P2, and the easiest way to vary surface (jargon, reading register) is exactly what P4 forbids (§3.1).

## Design (§3.2–§4)

- **Blueprints:** B1 AI Solution Audit for a Real Business; B2 data-pipeline bias investigation; B3 stakeholder communication for a model failure. Each: competency list, 4 criteria × 4 levels, canonical solution. A held-out B4 (*Constructing a Historical Argument from Primary Sources*) is released for the follow-up, not in the pilot.
- **Strategies:** zero-shot; few-shot (two positive anchors); structured chain-of-thought (decompose construct / surface dimensions / difficulty anchors, internally); dimension-preserving constrained generation (DPCG: domain, jargon register, reading level, stakeholder role with parity constraints). Ablations: no-construct-map CoT; "no-negative-anchors" few-shot.
- **Caveat:** the negative-anchor ablation was not realised as designed — both few-shot arms ran with positive anchors only, so that contrast measures prompt-wording sensitivity (§3.3, §7).
- **Generators:** Claude Opus 4.7, GPT-5.5, Gemini 3.1 Pro Preview (via OpenRouter); references Llama 3.2 3B Instruct and GPT-2 small (124M, local). **Judge:** Claude Sonnet 4.6, one set-level call per cell.
- **Scale:** N = 10 variants per cell, 60 successful cells, **600 variants**; one generation draw, temperature 0.7, unseeded. About 50 minutes of API time; total cost about US$10 (§4.5, §7).

## Results (§5)

**Table 2 — joint score J (↑):** no-construct-map CoT 0.877 · structured CoT 0.876 · zero-shot 0.867 · DPCG 0.819 · no-neg-anchors FS 0.807 · few-shot 0.806 · Llama 3.2 3B 0.552 · GPT-2 0.497. Frontier band J ∈ [0.81, 0.88] on strategy means; references collapse to [0.50, 0.55]: a **25–31 point tier gap** (exact permutation p = 0.005, the design's floor).

**Table 3 — per property:**

| Condition | Cosine ↓ | Construct eq. ↑ | 4-gram ↓ | Flesch σ ↓ |
|---|---|---|---|---|
| Zero-shot | 0.086 | 0.968 | 0.077 | 6.69 |
| Structured CoT | 0.095 | 0.960 | 0.088 | 5.47 |
| DPCG | 0.053 | 0.909 | 0.014 | 11.29 |
| Few-shot | 0.051 | 0.838 | 0.027 | 10.73 |
| No-construct-map CoT | 0.079 | 0.950 | 0.052 | 6.26 |
| No-neg-anchors FS | 0.048 | 0.816 | 0.020 | 10.38 |
| Llama 3.2 3B | 0.513 | 0.517 | 0.533 | 5.28 |
| GPT-2 small | 0.052 | 0.040 | 0.000 | 44.88 |

Llama repeats itself (near-duplicates); GPT-2's low cosine and zero overlap are degeneracy, not diversity.

**Table 4 — model × strategy:** cells span **0.704** (Claude Opus 4.7 under DPCG, Flesch σ 20.8) to **0.900** (Gemini 3.1 Pro under structured CoT). The tight band is a property of averages: an institution must validate its own model-prompt pair.

**Table 5 — exact paired permutation tests (9 matched cells, exploratory):** few-shot vs zero-shot lowers cosine (−0.035), lowers equivalence (−0.130) and raises Flesch σ (+4.04), each p = 0.004, and these three survive Holm correction (adjusted p ≤ 0.039). DPCG's diversity gain p = 0.016 (not significant after Holm, adjusted 0.094); its readability cost p = 0.105. Structured CoT vs zero-shot: no difference (J p = 0.58; equivalence p = 0.50). Construct-map ablation: p = 0.34.

**Bootstrap 95% CIs (cell level):** zero-shot [0.855, 0.882], structured CoT [0.853, 0.899], no-cmap CoT [0.861, 0.892], DPCG [0.776, 0.878], few-shot [0.789, 0.822], no-neg-anchors [0.796, 0.819], Llama [0.450, 0.655], GPT-2 [0.482, 0.507]. No frontier interval overlaps a reference interval.

**Table 6 — threshold gating** (illustrative: cosine ≤ 0.25 and 4-gram ≤ 0.15 for P1; equivalence ≥ 0.70 for P2; Flesch σ ≤ 10 for P4): all-pass cells — no-cmap CoT 8/9, zero-shot 7/9, structured CoT 7/9, DPCG 6/9, no-neg-anchors 4/9, few-shot 2/9, references 0/3. **No condition passes in every cell.** Few-shot fails mostly on P4 (2/9).

**Robustness:** ranking stable across Flesch normalisers and weight schemes (Kendall's τ 0.79–0.93). Embedding check (all-mpnet-base-v2, 3 of 10 variants per cell) agrees with TF-IDF (Pearson r = 0.53, Spearman ρ = 0.61) and found no "lexically different but semantically duplicate" evasion.

## What it means (§6)

- Prompting picks an **operating point** on a diversity–equivalence–readability surface; no strategy wins all properties.
- **High-stakes credentialing:** zero-shot or structured CoT (highest equivalence, tightest readability).
- **Copy-at-scale formative work:** few-shot or DPCG for surface separation, accepting an equivalence and readability cost that must be filtered or allowed for.
- The dominant decision is *which* frontier model and prompt, not *whether* to use a frontier model.
- VARIA (the app) turns this into its threat-profile → strategy choice and its release gates (`docs/team/varia-app.md`).

## Limitations (§7) — always state the relevant one

1. One generation draw, N = 10, cell-level inference only; N ∈ {35, 100} and the mixed-effects model are pre-registered, not run.
2. P3 rubric stability not measured.
3. Diversity metrics are lexical (embedding check covers 3 of 10 variants).
4. Judge shares a family with one generator; one coarse set-level score per cell with a ceiling effect.
5. Behavioural copy-resistance not tested (needs a randomised classroom study).
6. Judge cost limits N for a fixed budget.

## Pre-registered follow-up

`experiments/run_followup.py`: per-variant cross-family judging (Anthropic, OpenAI, Google; median), the machine side of the P3 protocol, a true negative-anchor arm (`few_shot_neg`), full-set embedding diversity, multi-trial runs, the held-out B4 blueprint. Still needed: execution at scale, a blinded human expert panel, and a randomised classroom study.

## Claim discipline

- Say "frontier models *can* do it — barely, and only with the right prompting" (§8), never "AI guarantees fair tests".
- Say "pre-registered" for P3, copy-resistance and N = 35/100. Dr. Lee says it himself: "the rubric track is still estimated, it's not measured" (`docs/team/varia-explainer-video.md`).
- The app's release gates (cosine ≤ 0.15 with 4-gram overlap ≤ 0.35 and most-similar pair ≤ 0.5; equivalence ≥ 0.90; Flesch σ ≤ 8) differ from the paper's illustrative thresholds, and the app's J (σ/45, with a P3 proxy) is not the paper's J (σ/20, no P3 term); name which you mean (`docs/team/varia-app.md`, `src/shared/thresholds.ts`).
- The bank set in Dr. Lee's video scored about 95 difference, 98 same skill, 63 reading level, J near 88 — that is an app run, not a paper result.
