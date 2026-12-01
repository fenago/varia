---
name: designing-canvas-modules
description: "Turns a VARIA blueprint and its released variant set into a Canvas module students can follow: overview and AI-use pages, checkpoint assignments, rubric attachment, release and unlock rules, version delivery and plain-language student instructions. Use when building or reviewing a Canvas module, course shell, assignment sequence or student-facing instructions for a VARIA or AIAA performance task."
---

# Designing Canvas modules

Current state: VARIA has **no Canvas integration**. "Import from Canvas" is disabled and Canvas/LMS integration is out of scope for the current app (`CLAUDE.md`); LTI 1.3 is target state only (`docs/team/context.md`, Technology). Phase 1 deliberately runs on the existing LMS and faculty time. So the default is a module built by hand, with versions delivered from VARIA's release step: a per-student task link and "Download all versions" (one document per student plus a CSV map) (`CLAUDE.md`, wave 4).

## Module structure (default)

1. **Page: Start here** — the problem, the one competency, why employers care, how grading works, timeline.
2. **Page: AI use in this task** — the assignment AI statement (`setting-ai-use-policy`).
3. **Page: Your version** — how to open your personal version; "everyone has a different version of the same task; it is graded on the same rubric".
4. **Assignment: CP1 Problem decomposition** (+ reflection).
5. **Assignment: CP2 AI usage log.**
6. **Assignment: CP3 Draft findings** (feedback as questions).
7. **Assignment: Final submission** (all deliverables + process documentation + lessons learned).
8. **Discussion or journal:** ongoing decision journal, if not inside the checkpoints.

Checkpoint content and order follow the walkthrough in `docs/team/context.md`; adjust weeks to the course.

## Build steps

1. Build the rubric in Canvas from the blueprint: 4 criteria × 4 levels, same wording as VARIA (`building-analytic-rubrics`). Attach to the final assignment and use it for grading; attach process criteria to the checkpoint assignments.
2. Deliver versions: send each student their task link using the VARIA CSV map (Canvas Inbox message per student, or a per-student file). Keep the CSV out of student view. Confirm the method with MDC's Canvas administrators (verify).
3. Release rules: module requirements so CP2 unlocks after CP1 is submitted, and so on. Set due dates that leave time to give feedback before the next checkpoint.
4. Check every page with the Canvas accessibility checker and `applying-universal-design`.
5. Test as a student (Student View) end to end before publishing.

## Student instructions (plain language template)

```
**What you'll do:** Solve a real workplace problem: [one sentence].
**Skill you're showing:** [competency]
**Your version:** Open your personal link: [how]. Your classmates have different versions.
**Steps and due dates:** CP1 .. | CP2 .. | CP3 .. | Final ..
**Using AI:** Expected. Keep your AI log. Explain what you kept and rejected.
**How you're graded:** The rubric below, same for everyone. We grade your thinking, not just the final answer.
**Need help or an accommodation?** [contact]
```

## Output template (module plan)

```
| Order | Item type | Title | Unlock rule | Due | Rubric attached | Evidence for criteria |
**Version delivery method:** ..   **Open questions for Canvas admins:** ..
```
