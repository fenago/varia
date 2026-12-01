---
name: scaling-across-institutions
description: "Models how VARIA scales in faculty, courses, students, model cost and operations load, using the app's cost estimator and the paper's pilot cost honestly, and plans how to introduce VARIA to other colleges and universities: pilot offers, MOUs, what is packaged, and who supports whom. Use for cost-per-student or budget questions, capacity and support-load planning, 'what does it take to run this at 10 or 100 courses', or bringing VARIA to a new institution."
---

# Scaling across institutions

## Cost: two different numbers, never conflate them

| Source | Number | What it covers |
|---|---|---|
| Paper, §7 limitations (`paper/paper_final.md`) | ~US$10 total for both pilot runs: 600 variants across 60 condition cells, ~50 min wall-clock (57 API conditions via OpenRouter + 3 local GPT-2) | Research benchmark: one set-level judge call per cell, 2026 pilot models (Claude Opus 4.7, GPT-5.5, Gemini 3.1 Pro; judge Claude Sonnet 4.6) |
| App estimator, `estimateRunCost` in `src/shared/models.ts` | Re-run it for the case; it returns total USD, minutes and per-student USD | The app's actual protocol: one generation call per student plus 5 (high-stakes) or 3 (formative) judge samples per version, current Claude models, cached prefix |

Snapshot computed 2026-12-01 from the estimator (estimates, not invoices; prices change, re-run before quoting):

| Class size | High-stakes preset (Opus 5.5 gen, Sonnet 5.5 judge ×5, structured CoT) | Formative preset (Sonnet 5.5 gen and judge ×3, dimension-preserving) |
|---|---|---|
| 30 students | ≈ $6.49 (≈ $0.22/student) | ≈ $2.34 (≈ $0.08/student) |
| 100 | ≈ $21.62 | ≈ $7.79 |
| 600 | ≈ $129.64 | ≈ $46.69 |

Say plainly: the paper's ~$10/600 variants (~$0.017/variant) is cheaper because the pilot judged each cell once over six variants; the app judges every version several times. Regenerations after a failed check add cost; budget a margin (assumption: 25%, replace with pilot data). Grading calls, if used, are extra and not in the estimator.

## Scale model (per term)

```
courses × sections × students × assessments per course = versions
versions × per-student cost (estimator) × (1 + regeneration margin) = model budget
faculty × hours per cycle (from the pilot time log) = faculty load
releases × tickets per release (pilot) = support load → support FTE
```

Operations load that grows with scale: support tickets, threshold-version governance (compliance console), employer sign-offs per blueprint (one per blueprint, not per section), Canvas setup, key and budget monitoring. Things that do not grow per student: the blueprint, the rubric, the employer sign-off.

## Introducing VARIA to another institution

1. **Fit check:** a program with performance tasks, a faculty champion, one employer partner, an approved path for AI tools.
2. **Pilot offer:** one course, one term, one blueprint, using the replication kit (`packaging-for-replication`). MDC supplies the kit and two coaching calls; the partner supplies faculty time, its own employer and its own privacy review.
3. **MOU outline** (HANDOFF privacy-compliance-counsel for terms; never draft binding language): purpose; what each side provides; data (no student records leave the partner; what is sent to the model provider); IP and license of shared assets (undecided — Dr. Lee decides, see `packaging-for-replication`); research participation and IRB of record; publicity and attribution; term and exit.
4. **Success criteria agreed up front:** completed six-step cycle; integrity checks passed on a localized set; employer sign-off; faculty hours logged.
5. **Log the adoption** toward `inst-adoption` (15+ institutions) and `fac-rubric` (shared rubric validated across 3+ institutions by Q2 2027) in `src/shared/outcomes.ts`.

Cohort context: MDC is a partner in a WGU-led consortium; the older note lists MDC + WGU + LCCC + Rio Salado (`docs/team/context.md`; confirm which is current). Cohort coordination belongs to `cohort-replication-lead` (Kofi); this skill supplies the scale and cost model and the pilot offer.

## Honest limits to state when selling scale

Classroom copy-resistance is not yet tested; P3 rubric stability is not measured in the pilot; the pilot was one generation draw at N = 10 per blueprint (paper §7). Scaling claims are operational (cost, time, support), not evidence that learning or integrity outcomes scale.

## Output

A table of the scale model with every input labelled (source or assumption), the cost per student from the estimator with the date, the operations load, and the pilot-offer and MOU outline when another institution is involved.
