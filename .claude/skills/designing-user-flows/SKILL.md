---
name: designing-user-flows
description: "Designs VARIA's user flows, information architecture and onboarding for instructors, students, employers and oversight roles: flow maps in text or Mermaid, entry points and states, first-run onboarding, navigation labels, and click-reduction in the six-step instructor journey, including when motion or glass effects add or remove clarity. Use when designing or simplifying a flow, restructuring navigation, planning onboarding or first-run, reducing clicks or steps, or deciding where a new page belongs."
---

# Designing user flows

## Current structure (from `docs/team/varia-app.md` and `designing-instructor-ux`; check the code if it matters)

- **Orientation:** Home, Who it's for, Getting started, Design notes, Research grounding, Glossary, About.
- **Instructor journey:** 1 Load (`/import`) → 2 Check blueprint (`/blueprint`) → 3 Make versions (`/generate`) → 4 Check versions (`/report`) → 5 Release (`/roster`) → 6 Grade (`/grade`).
- **Oversight:** strategy trade-off surface, compliance console, employer validation, outcomes report.
- **Employer and student views:** review, evidence, verify, credential, share, portfolio, task, talent view.
- **Expert team:** Agents.

## Flow design method

1. **One user, one goal, one entry point.** Write it: "A cautious instructor with a full load wants versions of an assignment she already gives, before Monday."
2. **Map the happy path** as a numbered list or Mermaid `flowchart LR`; then add the unhappy paths: failed check, partial run, missing rubric, no model answer, cost surprise, closing the tab mid-run.
3. **Every state per screen:** empty, loading-with-progress, partial, failed, success, already-done (returning user).
4. **Decision points:** at each one, what does the user need to know, and is it on screen at that moment?
5. **Exit and resume:** where does the user land when they come back next week?

## Reducing clicks in the six-step journey (questions, not decisions)

- Can step 2 be confirmed inline when extraction confidence is high, with "Edit" instead of a full page? (Never skip the instructor's check; make it faster.)
- Can steps 3–4 run as one "Make and check" action with the report opening automatically, keeping step 4 as a review, not a navigation?
- Can presets (High-stakes / Formative) replace model and strategy choices for first-time users, with "Show options" for experts?
- Does step 5 pre-fill the roster from the last course?
- Count before and after: clicks, fields, decisions, page loads. Report the delta; don't claim time savings without a test (`evaluating-usability`).
- Any change to the gate logic (what blocks release) is not a UX decision: HANDOFF product-lead and psychometrician.

## Onboarding

- First run starts from the user's own artifact (their assignment), not a tour. Offer the sample case (ML lending fairness audit) as the no-risk path.
- Progressive disclosure: explain a term the first time it appears (Info → glossary), not up front.
- Checklist pattern for the first cycle ("Load · Check · Make · Check · Release · Grade") that disappears once done.
- Separate entry points per role (instructor, student via link, employer via review link, oversight) so nobody sees chrome meant for another role.

## When effects help or hurt the flow

- **Help:** motion that shows continuity (a version card moving into the report), a progress indicator that names the stage, a glass top bar that keeps place while scrolling a long report.
- **Hurt:** reveal animations that delay reading a verdict, cursor effects, shimmer on numbers, glass behind rubric text, anything that ignores reduced motion. Glass and component details: `designing-glass-interfaces`, `sourcing-components-21st-and-reactbits`.

## Output template

```
**User and goal:** ..   **Entry point:** ..
**Flow (happy path):** 1 .. 2 .. (or Mermaid)
**Unhappy paths:** ..   **States per screen:** ..
**Before / after:** clicks, fields, decisions, page loads
**Labels and microcopy:** exact words
**Handoffs:** accessibility → ux-accessibility-designer; scope → product-lead; visuals → ui-designer
```
