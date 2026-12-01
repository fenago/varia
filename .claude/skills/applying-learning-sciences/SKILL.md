---
name: applying-learning-sciences
description: "Applies variation theory (Marton), self-regulated learning (Zimmerman), metacognition (Flavell), productive struggle and problem-based learning (Hmelo-Silver) to VARIA task, checkpoint and feedback design, and explains why a design should improve learning without overclaiming. Use when designing feedback, reflection prompts, checkpoints or scaffolds, justifying a design choice with theory, or writing the theoretical framework of a paper or proposal."
---

# Applying learning sciences

The project's theory base is fixed in `docs/team/context.md` (Research grounding). Use these five as the default lens; cite the theorist, then name the concrete design move. These are design rationales: whether they work for MDC students is what RQ1 and RQ2 test, so never state a learning effect as found.

## Theory → design move → where it lives in VARIA/AIAA

| Theory | Core idea (one line) | Design move | VARIA/AIAA hook |
|---|---|---|---|
| **Variation theory** (Marton) | Learners discern a critical aspect only when it varies against something held constant | Hold the competency invariant, vary the context. After grading, let students compare 2–3 other de-identified versions and name what stayed the same | Per-student versions: "different streets, same checklist" (`docs/team/varia-explainer-video.md`) |
| **Self-regulated learning** (Zimmerman) | Forethought → performance/monitoring → self-reflection cycle | Map one checkpoint to each phase: plan, monitor, reflect | CP1 decomposition (forethought), CP2 AI usage log (monitoring), journal and lessons-learned page (reflection) (`docs/team/context.md` walkthrough) |
| **Metacognition** (Flavell) | Knowing and monitoring one's own thinking | Prompts that ask where thinking changed and what evidence changed it | B1 rubric level 4: "Reflects on where reasoning shifted and what evidence triggered the shift" (`experiments/blueprints.json`) |
| **Productive struggle** | Effortful work on a problem just beyond reach, before help, builds durable understanding | Feedback asks questions, never supplies answers; hints only after an attempt is documented | Adaptive Feedback Engine "responds with questions, not answers" (walkthrough CP3; a target-state component, `docs/team/context.md` Technology) |
| **Problem-based learning** (Hmelo-Silver) | Learning driven by ill-structured, realistic problems with facilitated inquiry | Use a real employer problem with incomplete data and competing goals; instructor facilitates | Employer-sourced scenarios (pillar 3); bank audit case |

Supporting threads already in the base: assessment for learning (Black & Wiliam) and authentic assessment (Wiggins).

## Feedback that teaches (default pattern)

1. Name the criterion and the level the draft currently shows (rubric language).
2. Ask one question that points to the gap ("What would the COO need to decide from this paragraph?").
3. Ask the student to log their response in the decision journal (feeds SRL and the process grade).
4. Never rewrite the student's work or give the answer.

## Checks

- Every checkpoint serves a learning purpose, not only an integrity one.
- Struggle is productive only if the student can still reach the goal: check reading load (`applying-universal-design`) before adding difficulty.
- Do not claim variation itself causes learning gains; claim it enables contrast that theory predicts helps.

## Output template

```
**Design choice:** ..
**Theory and mechanism:** [theorist] — [why it should help]
**Concrete move:** ..   **Evidence we'll collect (RQ):** ..
**What we do not yet know:** ..
```
