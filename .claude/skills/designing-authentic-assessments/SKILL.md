---
name: designing-authentic-assessments
description: "Designs authentic, workplace-based performance tasks for VARIA and the AIAA framework with backward design: one competency first, then the employer scenario, deliverables, process checkpoints and the evidence each produces, ending in a VARIA-ready blueprint. Use when asked to design, review or improve an assignment, performance task, capstone, scenario or blueprint, or to turn an employer problem into an assessment."
---

# Designing authentic assessments

Default method: backward design (Wiggins & McTighe). Decide what counts as evidence of the competency before writing the scenario. Theory base, the three AIAA pillars and the worked walkthrough are in `docs/team/context.md`.

## Workflow

1. **Name the one competency** the task really tests. Dr. Lee: "write down the one skill it really tests. That's a blueprint" (`docs/team/varia-explainer-video.md`). Tie it to a program in scope (`docs/team/context.md`, Programs).
2. **Split it into 4 criteria.** VARIA blueprints use 4 criteria scored on 4 levels (`paper/paper_final.md` §3.2; `experiments/blueprints.json`). Write the rubric with `building-analytic-rubrics`.
3. **Pick the workplace scenario** from a real employer problem. Reference case: a bank's loan-default model declines more applicants in two regions and the risk officer wants an audit (explainer video). Do not name an employer partner unless a project document does (`docs/team/people.md`).
4. **Separate fixed from free.** Fixed across versions: the construct, the constraints that make it hard (data access, ambiguity), the audience type, the deliverable. Free to vary: industry, organization, jargon, stakeholder role. This is the split VARIA's generator works with (`paper/paper_final.md` §2.1, §3.3).
5. **Set deliverables** a new hire would actually produce, for a named audience (walkthrough: findings for a non-technical COO).
6. **Add process checkpoints** (pillar 1, "grade the thinking"). Default, from the walkthrough:
   - CP1 problem decomposition (about 500 words) plus reflection on how thinking shifted
   - CP2 AI usage log (prompt quality is graded)
   - CP3 draft findings; feedback asks questions, never gives answers
   - Ongoing decision journal
7. **Map evidence both ways:** every criterion is evidenced by at least one artifact; every artifact feeds at least one criterion. Cut artifacts that feed none.
8. **Write the model answer** (canonical solution) as numbered steps, like B1's five-step outline in `experiments/blueprints.json`.
9. **Employer check:** employers confirm the criteria match how the job is judged (walkthrough: criteria "map to a 90-day performance review").

## Quality checks

- Demands evaluate or create (Bloom's upper levels), not recall.
- AI use is expected and graded (pillar 2), not banned.
- Difficulty lives in the reasoning, not the reading load. VARIA will not release a set whose reading ease spreads beyond its P4 gate (σ Flesch ≤ 8.0, `docs/team/varia-app.md`).
- The scenario can be varied many times without changing the skill (the walkthrough used 35 versions).
- Accessible by default: run `applying-universal-design`.

## Output template

```
**Blueprint:** [title] | Program: [..] | Course: [..]
**Competency (one sentence):** ..
**Criteria (4):** 1 .. | 2 .. | 3 .. | 4 ..
**Base scenario:** [employer problem, audience, constraints]
**Fixed across versions:** ..   **Free to vary:** ..
**Deliverables:** ..
| Checkpoint | Week | Artifact | Criteria it evidences |
**Model answer:** 1) .. 2) .. 3) ..
**Employer sign-off needed on:** ..
**Open risks:** [e.g. reading load, scenario too narrow to vary]
```
