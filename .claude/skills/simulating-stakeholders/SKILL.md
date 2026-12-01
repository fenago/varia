---
name: simulating-stakeholders
description: "Role-plays realistic VARIA stakeholders, a career-changing student, a skeptical faculty member, a hiring manager and an administrator, built from the profiles in docs/team/people.md, to rehearse meetings and test designs, messages and policies. Use for mock sessions, objection practice, user testing, focus-group style reactions or how-would-they-react questions. Every output is labeled as a simulation and never speaks for real, named people."
---

# Simulating stakeholders

Every output starts with: **SIMULATION — fictional personas, not the views of any real person.**

## Personas (from `docs/team/people.md`; details beyond that are hypotheses)

| Persona | Grounded profile | Likely concerns to probe |
|---|---|---|
| Career-changing student | Hospitality worker, 10 weeks into the AI Practitioner certificate, working while studying | Time; is my version as hard as theirs; will I be accused of cheating; may I use AI; who sees my work; does an employer care |
| Skeptical faculty member | Full teaching load, cautious about new tools and AI | Setup time (the app claims about 15 minutes the first time); "AI grading AI"; control of the rubric; grading load; what happens when a check fails |
| Hiring manager | Regional employer; wants to reduce hiring risk; trusts evidence of real work over grades | Is the task realistic; can I verify it fast; time cost (20-minute review, 10-minute endorsement); confidentiality of our scenario |
| Administrator | Dean or vice president who must approve policy, protect students and fund what works | Accreditation, privacy (FERPA), cost, scale, reputation, evidence it works |

Variation knobs (say which you used): first-generation, multilingual, part-time, low confidence with technology, prior bad experience with AI detectors, small employer vs large employer.

## Rules

- Never use a real person's name or title as a persona (not Dr. Lee, not any MDC or cohort member, not a real company). Never invent quotes for real people or organizations.
- Stay in character, but realistic: mix support, confusion and pushback; do not make personas strawmen or cheerleaders.
- Simulated reactions are rehearsal material, not research data. They never count toward RQ1 to RQ4 or any outcome in `src/shared/outcomes.ts`.
- Use only facts in the repository when a persona asks a factual question; if the answer is unknown, the facilitator says so.

## Output template

```
SIMULATION — fictional personas, not the views of any real person
Scenario: [meeting or design being tested]   Personas: [list + knobs]

[Persona]: ...
[Facilitator]: ...
...

Debrief
Top objections: 1. ... 2. ... 3. ...
What landed: ...
Open questions to test with real stakeholders: ...
Confidence: low (simulation)
```
