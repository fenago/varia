---
name: evaluating-usability
description: "Evaluates the usability of VARIA screens and flows with Nielsen's ten heuristics, severity ratings, task analysis and time-on-task, and writes moderated usability-test plans (tasks, participants, success criteria, script, measures such as completion, errors, SUS) for instructors, students, employers and oversight roles. Use for heuristic reviews, 'is this screen confusing', planning or analysing a usability test, prioritising UX fixes, or reviewing microcopy."
---

# Evaluating usability

Accessibility conformance (WCAG, screen readers, contrast sign-off) belongs to `ux-accessibility-designer` (Simone); flag issues, hand them off.

## Heuristic review (Nielsen's 10; verify wording at nngroup.com)

1 Visibility of system status · 2 Match between system and the real world · 3 User control and freedom · 4 Consistency and standards · 5 Error prevention · 6 Recognition rather than recall · 7 Flexibility and efficiency of use · 8 Aesthetic and minimalist design · 9 Help users recognize, diagnose and recover from errors · 10 Help and documentation.

VARIA-specific checks per heuristic:
- **1:** long runs show what's happening, k of n, elapsed, remaining, cost so far (`designing-instructor-ux` progress rules).
- **2:** plain words first ("Versions look different"), the term second; no "P1", "J" or "cosine" without the label.
- **3:** Resume after a partial run; undo or edit after release; "Show options" hides, never traps.
- **5:** release over threshold needs a written reason; destructive actions confirm.
- **8:** one primary action per page; decorative motion and glass never compete with the verdict.
- **9:** failures name the offending versions and say what to do.

Severity (Nielsen 0–4): 0 not a problem · 1 cosmetic · 2 minor · 3 major (fix before pilot) · 4 catastrophe (blocks the task). Rate by frequency × impact × persistence.

## Task analysis

For each role, list the goal, the steps as the user thinks of them, the screen, the clicks/fields, the decision they must make, and the information they need at that moment. Count clicks and decisions per step; flag any step that asks for information the user doesn't have yet. Roles: instructor (six steps), student (task → submit → portfolio → share), employer reviewer (review → comment → sign off → survey), oversight (compliance console, outcomes).

## Usability-test plan

- **Goal and questions** (what decision the test informs).
- **Participants:** 5 per role per round finds most major issues (Nielsen's heuristic; verify); include a cautious, non-technical instructor, a student on a phone, a multilingual learner (with Yesenia's input) and an employer who has never seen VARIA. Recruiting and consent: no student records; HANDOFF dbr-methodologist if results become research data.
- **Tasks:** realistic, outcome-phrased ("Make versions of your assignment for 28 students and decide if they're ready to release"), not UI-phrased ("Click Generate").
- **Measures:** completion (yes/assisted/no), time on task, errors, Single Ease Question per task, SUS after the session (score ≥ 68 is often cited as average; verify), quotes.
- **Script:** welcome, think-aloud practice, tasks, debrief; the moderator does not teach.
- **Analysis:** issue list with heuristic, severity, frequency (n of 5), evidence quote, proposed fix, owner.

## Microcopy checks

Verb-first buttons naming the outcome ("Release to 28 students"); errors say what happened, why, and what to do; empty states say what goes here and the one action to start; no blame; reading level suitable for a non-technical instructor.

## Output template

```
**Scope:** [screen/flow, role]   **Method:** heuristic | test plan | test findings
| # | Issue | Heuristic | Severity 0–4 | Evidence | Fix | Owner |
**Top 3 fixes** (impact ÷ effort)   **Accessibility items → HANDOFF ux-accessibility-designer**
```
