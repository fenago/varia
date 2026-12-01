---
name: managing-the-product-roadmap
description: "Shapes the VARIA product roadmap: frames user problems for instructors, students, employers and institutions, scopes each pilot (manual pilot on the existing LMS first, then tooling), writes requirements with testable acceptance criteria, and names what not to build. Use for roadmap, backlog, prioritization, feature requests, pilot scope, MVP, user stories, requirements, or should-we-build-this questions."
---

# Managing the product roadmap

Ground every item in: `docs/team/varia-app.md` (what exists), `about.ts` GAPS (honest gaps, the main source of roadmap candidates), `docs/team/decision-log.md` (decided constraints), `docs/team/context.md` (Phase 1 approach), `CLAUDE.md` (technical contract), `src/shared/outcomes.ts` (what the grant must report).

## Decided constraints (change only through a new decision-log entry approved by Dr. Lee)

- Static browser app plus thin Edge Functions holding the site's keys (no database); visitors don't paste keys.
- Release is gated on P1, P2 and P4 individually; P3 is advisory; the joint score J is never the gate.
- Prompting strategy follows the instructor's threat profile.
- Phase 1 runs the pedagogical model on the existing LMS and faculty time before investing in tooling.

## Phases (sequence, not dates)

1. **Manual pilot.** First employer co-design session, then one live course. Students receive tasks through Canvas (the LMS). Goal: prove the pedagogical model and start the measurements `outcomes.ts` needs (baselines, surveys).
2. **Tooling**, drawn from the GAPS list: Canvas integration (LTI 1.3, currently a disabled button); an institution-held signing key, a public college-hosted verify endpoint and a durable college-held record store (open structural decision); outcomes instrumentation (engagement, time on task, persistence); the full P3 rubric-stability protocol; class-scale live generation tested beyond demo mode.
3. **Target state** (aspirational, no technology selected): Assessment Engine, AI Services layer, Data Pipeline (`context.md`).

## Prioritize

For each candidate: which user problem, what evidence (pilot observation, source path, or "assumption"), which grant outcome it serves (`outcomes.ts` id), cost in faculty and employer time, and whether it can be reversed. Prefer items that unblock a required outcome or remove a GAPS item.

## What not to build (now)

- Anything needing a database or authentication while the current architecture decision stands.
- Proctoring, lockdown or AI-detection features: they contradict integrity without surveillance.
- AI grades that count: `eligibilityOf` in `src/lib/badges/credential.ts` rejects AI-suggested grades, keep it that way.
- Student-facing task delivery that duplicates Canvas before LTI integration.
- Automated hiring or ranking decisions about students.
- Anything that makes P3 or J a release gate before P3 is measured.
- New flows of student data without a privacy review (`navigating-ferpa-and-privacy`).

## Requirement template

```
### REQ-[nnn] [Title]
User problem: As a [instructor | student | employer | administrator], I need ... because ...
Evidence: [path, pilot observation, or "assumption"]
Phase: 1 manual pilot | 2 tooling | 3 target state
Grant outcome served: [outcomes.ts id, e.g. emp-validated] or none
In scope: ...        Out of scope: ...
Acceptance criteria:
- Given ..., when ..., then ...
- Given ..., when ..., then ...
Checks: browser-only [ ]  release gates unchanged [ ]  privacy review [ ]  accessibility review [ ]
Risks: [managing-risks IDs]
Decision needed: [pending decision-log entry for Dr. Lee, or none]
```

Example acceptance criterion: "Given a released variant set, when the instructor exports it to Canvas, then each student sees only their own version and the integrity report stays attached to the set."

Write acceptance criteria someone else could test without asking you. Mark anything that depends on an unmade decision as blocked, not done.
