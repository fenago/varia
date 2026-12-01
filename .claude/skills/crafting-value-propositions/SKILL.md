---
name: crafting-value-propositions
description: "Writes VARIA's value proposition for each audience (provost or dean, faculty, IT, employers, students, accreditation and assessment offices) as job, pain, gain and proof, tied to the paper's real results and the app's real features, with honest limits attached. Use when preparing a pitch, a one-pager, a briefing for a decision-maker, an adoption proposal, or when asked 'why would X want this'."
---

# Crafting value propositions

Every claim needs a proof point you can cite (`paper/paper_final.md`, `src/shared/value.ts`, `src/shared/audiences.ts`, `docs/team/varia-app.md`) and, where the evidence is thin, a limit stated in the same breath. Final wording for public channels goes through `communications-lead` (approved talking points, `telling-the-varia-story`).

## Formula

`For [audience] who [job to be done] and struggle with [pain], VARIA [gain] — shown by [proof]. What it doesn't yet prove: [limit].`

## Per audience (starting points; tailor, don't paste)

| Audience | Job and pain | Gain | Proof (cite) | Limit to say |
|---|---|---|---|---|
| Provost / dean | Keep assessment credible as AI spreads; show workforce outcomes; manage risk and cost | Integrity by design rather than surveillance; employer-validated evidence; grant-aligned outcomes report | Four integrity checks gate release (`docs/team/varia-app.md`); outcomes report (`/outcomes`, `src/shared/outcomes.ts`); cost per student from the estimator (`scaling-across-institutions`) | Classroom deterrence of copying not yet tested; classroom study under design (paper §7) |
| Faculty | Keep the assignment they already give; stop the answer-sharing arms race; limited hours | Starts from their own assignment; one rubric grades every version; the app refuses to release a weak set | Six-step journey; release gated on P1, P2, P4 (`docs/team/varia-app.md`) | Time savings not measured; first cycle takes real hours (`developing-faculty`) |
| IT / CIO | Approve tools safely; no new data stores; LMS fit | Static site; no database; keys held server-side in Edge Functions; workspace stays in the browser | `docs/team/varia-app.md` Architecture | Assignment text and submissions sent for grading pass through the proxy to the model provider; Canvas LTI is a target, not built |
| Employers | Trust that graduates can do the work | Supply the real scenario, sign off the rubric once, verify a student's evidence record | Employer review flow, `/verify` (`docs/team/varia-app.md`) | Employer-confidence effect is a research question (RQ3), not a result |
| Students | Fair grading; work that counts toward a job | Your own version, checked equally hard; a portfolio and verifiable record | `src/shared/audiences.ts` "For students" | Fairness by measurement covers readability and judged equivalence; P3 rubric stability not yet measured |
| Accreditation / assessment office | Valid, documented, auditable assessment | Versioned thresholds; audited override with a written reason; competency mapping | Compliance console; threshold versions (`src/shared/thresholds.ts`) | Validity argument is in progress (HANDOFF psychometrician) |

## Research proof points (exact, from the paper)

- Frontier models: strategy means span joint score J 0.81–0.88; both non-frontier references fall below 0.55 (abstract, §5).
- Zero-shot and structured chain-of-thought: highest construct equivalence (0.968, 0.960) and tightest readability dispersion (Flesch σ 5.5–6.7) (§5, Table 3).
- Few-shot anchoring's trade-off (more diversity, less equivalence, more readability drift) is significant in all three directions (p = 0.004, exact paired tests; survives Holm correction) (§5).
- Under illustrative thresholds, no strategy passes every model-blueprint cell — "how far the AIAA capability presumption is from being fully discharged" (§8).
- Pilot: 600 variants, 60 cells, ~US$10 total (§7).

Never present the paper J and the app J as comparable (different formulas, `docs/team/varia-app.md`). HANDOFF varia-research-expert before any number goes public.

## Output

One block per audience: the one-sentence proposition, three proof bullets with citations, one limit, and the single ask (pilot a course, approve the tool, sign off a rubric).
