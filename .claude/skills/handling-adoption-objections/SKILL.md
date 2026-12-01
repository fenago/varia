---
name: handling-adoption-objections
description: "Answers the objections people raise to adopting VARIA (AI distrust, academic integrity, faculty workload, fairness and equity, cost, privacy and FERPA, 'we already proctor', LMS fit) with evidence-based responses that cite the paper's real results and state its limitations honestly, plus the next step that would resolve each concern. Use when preparing for a skeptical audience, writing an FAQ, rehearsing a faculty senate or provost meeting, or replying to a concern someone raised."
---

# Handling adoption objections

## Method (LAER, kept honest)

1. **Listen** — restate the concern in their words; name the value behind it (fairness, time, trust, law).
2. **Acknowledge** what is true in it. Most objections are partly right; say which part.
3. **Evidence** — one or two cited facts, never more than the evidence carries. Include the limit.
4. **Resolve** — offer a concrete, small next step (a pilot condition, a check, a person to talk to).

Never win an argument by overstating. If the honest answer is "we don't know yet", say so and say how it will be found out.

## Objection bank

| Objection | What's true in it | Evidence-based response (cite) | Limit to say | Next step |
|---|---|---|---|---|
| "I don't trust AI to write assessments." | LLMs can paraphrase without preserving the skill. | VARIA doesn't trust the model either: it checks every set and refuses release unless P1, P2 and P4 pass (`docs/team/varia-app.md`). In the pilot, frontier models separated from non-frontier ones by roughly 25–31 points on the composite score; GPT-2 showed exactly the failure to avoid (equivalence 0.040) (paper §5, §8). The instructor checks the blueprint and the versions before anything is released. | Equivalence is judged by an LLM; the pilot judge shared a family with one generator; cross-family and human-panel judging are pre-registered, not done (§7). | Run one of their own assignments in demo or live mode and read the integrity report together. |
| "This won't stop cheating." | No assessment design stops all cheating. | Each student gets a different-looking version measuring the same skill, so a classmate's answer doesn't fit (`src/shared/value.ts`). Integrity rests on variation and process evidence, not detection (`setting-ai-use-policy`). | Whether passing variant sets deter copying in a live class is **not tested**; a randomized classroom study is under design (paper §7). | Pilot with process checkpoints and compare to the prior term's integrity cases. |
| "I don't have time." | First cycle costs real hours. | Starts from the assignment they already give; the blueprint is extracted for them to check (six steps, `docs/team/varia-app.md`). | No project document measures time savings; don't promise any (`developing-faculty`). | Pilot logs minutes per step; workload agreement before Phase 1 (`operationalizing-faculty-rollout`). |
| "Different versions can't be equally fair." | Surface changes can shift difficulty. | Difficulty parity is a gate: readability dispersion must stay under the app threshold (P4); the paper found zero-shot/structured CoT tightest (Flesch σ 5.5–6.7) and showed which strategies drift (§5). The instructor can pick the high-stakes preset. | Readability is a proxy for difficulty; P3 rubric stability is a provisional proxy in the app and unmeasured in the paper (§7). Disaggregated equity results don't exist yet. | HANDOFF equity-udl-specialist and psychometrician for an equity review of the pilot. |
| "What does it cost?" | Model calls cost money at scale. | Pilot: ~US$10 for 600 variants (§7). App estimate (2026-12-01): ≈ $0.22/student high-stakes, ≈ $0.08 formative (`scaling-across-institutions`). | Estimates, not invoices; regenerations and grading calls add cost. | Run the estimator for their actual sections. |
| "Student privacy / FERPA." | Assignment text and submissions sent for grading go to the model provider via the site proxy. | No database; workspace lives in the browser; keys held server-side; proxy doesn't store content (`docs/team/varia-app.md`). | General information only; vendor terms and FERPA analysis need counsel. | HANDOFF privacy-compliance-counsel; send no student identifiers in Phase 1. |
| "We already proctor." | Proctoring addresses some exam cheating. | VARIA targets performance tasks where proctoring doesn't reach (take-home, project work) and avoids surveillance (`src/shared/value.ts`). They can coexist. | No head-to-head comparison with proctoring exists. | Use VARIA where proctoring can't apply. |
| "It won't fit our LMS." | Canvas LTI integration is a target, not built. | Phase 1 is deliberately manual on the existing LMS (`docs/team/decision-log.md`); export versions and post per-student assignments. | Manual steps take time; LTI 1.3 needs Canvas admin approval. | HANDOFF lms-integration-engineer for the LTI path and approvals. |
| "Is this research proven?" | It's a pilot benchmark. | Clear, significant findings on strategy trade-offs (§5); open follow-up harness released (§8). | Single generation draw, N = 10 per blueprint, lexical diversity metrics, P3 not measured, copy-resistance untested (§7). | HANDOFF varia-research-expert for exact claims. |

## Output template

```
**Objection:** [their words]   **Audience:** [role]
**What's true:** ..
**Response (≤ 90 words):** .. (citations)
**What we don't know yet:** ..
**Next step that would settle it:** .. (owner)
```
Rehearse hard ones with `stakeholder-panel`; stress-test public FAQs with `red-team-skeptic`.
