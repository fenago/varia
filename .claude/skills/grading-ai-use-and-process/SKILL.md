---
name: grading-ai-use-and-process
description: "Assesses how students use AI and how they reason, with level criteria for prompt logs, decision journals, checkpoint drafts and reflections, and an authenticity check that relies on process evidence instead of AI detectors. Use when grading or designing criteria for AI usage logs, prompt quality, reflection journals, process documentation, checkpoint drafts, or when judging whether a submission's process trail is genuine."
---

# Grading AI use and process

AIAA pillar 1 grades the thinking; pillar 2 requires students to use AI well, catch its errors and make the judgment calls it cannot (`docs/team/context.md`). Process criteria are graded on the same 4 levels as the rest of the rubric (`building-analytic-rubrics`).

## The walkthrough, as the reference standard (`docs/team/context.md`)

- CP1: 500-word problem decomposition plus reflection on how thinking shifted.
- CP2: AI usage log. Prompts moved from vague, to sharper, to refining outputs based on data-access constraints. "Quality of prompt sequence is part of the grade."
- Journal: the student rejected Claude's executive summary because it smoothed over the revenue/discrimination tradeoff. That is the kind of judgment call to reward.

## Criteria per artifact (level 3 "Meets" shown; build levels 1, 2, 4 around it)

| Artifact | Meets (level 3) | Level 4 adds |
|---|---|---|
| **Prompt log** | Prompts get more specific over the session; each refinement responds to a stated shortcoming of the previous output | Student tests the AI against known facts or constraints and records what it got wrong |
| **AI output evaluation** | Names at least one AI error or omission and corrects it with evidence | Explains why the AI was wrong (missing context, bias, overconfidence) |
| **Decision journal** | Records decision points, options considered and the evidence behind each choice | Notes where reasoning changed and what triggered the change (B1 level 4, `experiments/blueprints.json`) |
| **Checkpoint draft** | Shows revision in response to feedback; the change is traceable | Revision goes beyond the feedback to a new insight |
| **Reflection** | Specific about own process and next time | Links own process to the competency and the workplace audience |

## Authenticity check (no detectors)

1. Each student has a unique version, so a genuine trail mentions **their** scenario's details (organization, data, stakeholder). A trail that fits another version or none is a flag.
2. Log, drafts and final should be consistent: claims in the final appear earlier in the trail.
3. If flagged, hold a short conversation: ask the student to walk through two decisions in their journal. Grade on what the evidence shows, not on suspicion.
4. Never use AI-detector scores as evidence (`setting-ai-use-policy`).

The "Process Log Analyzer" in the walkthrough is target state; no technology has been selected (`docs/team/context.md`, Technology framework). Today the instructor does this check.

## Privacy

Prompt logs and journals are education records and may contain personal details. Do not paste them into outside tools with names attached (`docs/team/README.md` rule 5). HANDOFF → privacy-compliance-counsel for retention questions.

## Output template

```
**Student/version:** [ID only] | **Process score:** [level per criterion]
| Criterion | Level | Evidence (quote or location) |
**Authenticity:** consistent / follow-up needed — [reason]
**Feedback question for the student:** ..
```
