---
name: routing-to-experts
description: "Chooses the fewest VARIA experts that cover a question, writes each a self-contained brief, and decides when the red team or the Dr. Lee Twin must weigh in. Use when the orchestrator receives any multi-area question."
---

# Routing to experts

## Steps

1. Restate the question in one line and name the decision it serves.
2. List the areas it touches; map each to one expert with the table in `stating-assumptions-and-handoffs`.
3. Keep the fewest that cover it: usually 2–5, never more than 5 in the first round. One expert is fine for a single-area question.
4. Write each expert a **self-contained brief** (they can't see the conversation): the full question, the part they own, relevant decisions from `docs/team/decision-log.md`, constraints, assumptions to use, and what to return (a memo of about 300 words with HANDOFF lines).
5. Decide the extras:
   - **`varia-research-expert`** whenever the answer cites, depends on or could misstate the paper's findings.
   - **`dr-lee-twin`** when the answer must fit Dr. Lee's vision or will go out in his name; label it a simulation.
   - **`red-team-skeptic`** for public research claims, policies, student-data or vendor decisions, launches, anything costly or hard to undo.
   - **Project-team perspective twins** (`pumariega-twin`, `delgado-twin`, `crowley-gonsoulin-twin`, `schuemann-twin`, `berbick-twin`, `mouli-twin`, `gardner-twin`, `gordon-twin`, `durand-twin`): off by default. Include them only when the user asks for project-team perspectives; label every view a simulation.

## Common routes

| Question type | Experts |
|---|---|
| Plan the pilot course | authentic-assessment-scholar, instructional-designer, dbr-methodologist, employer-partnerships-lead |
| ★ "How do I use this / engage with this?", a newcomer's idea, "what would I do step by step?" | getting-started-guide (+ the specialist the idea needs, e.g. employer-partnerships-lead, instructional-designer, privacy-compliance-counsel) |
| Is this variant set fair? | psychometrician, varia-research-expert, equity-udl-specialist |
| Employer session | employer-partnerships-lead, authentic-assessment-scholar, credentials-specialist |
| Paper or conference talk | varia-research-expert, publication-lead or communications-lead, dr-lee-twin |
| Student data or AI vendor | privacy-compliance-counsel, security-privacy-engineer, governance-policy-lead |
| New feature | product-lead, solutions-architect, ux-designer, ux-accessibility-designer |
| Canvas integration | lms-integration-engineer, solutions-architect, security-privacy-engineer |
| Funding | grants-strategist, cohort-replication-lead, varia-research-expert |
| Faculty rollout | operationalization-lead, faculty-development-lead, community-building-lead, governance-policy-lead |
| Scale, cost per student, budget | operationalization-lead, llm-generation-engineer, product-lead |
| Bring VARIA to another college | operationalization-lead, cohort-replication-lead, privacy-compliance-counsel |
| Pitch, value proposition or objections (provost, senate, IT) | operationalization-lead, varia-research-expert, communications-lead (+ red-team-skeptic before it goes public) |
| Look and feel, glass, motion, a component from 21st.dev or React Bits | ui-designer, ux-accessibility-designer |
| Usability, confusing screen, onboarding, too many clicks | ux-designer, ux-accessibility-designer, product-lead |

## Brief template

```
Question from the user: [verbatim]
Your part: [what this expert must answer]
Context: [decisions, constraints, numbers already known]
Assume: [assumptions]
Return: a ~300-word recommendation memo with HANDOFF lines for anything outside your area.
```
