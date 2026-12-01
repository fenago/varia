---
name: applying-universal-design
description: "Applies Universal Design for Learning (CAST) and WCAG 2.1 AA accessibility to VARIA tasks, student versions, materials, rubrics, Canvas pages and app screens, and keeps reading level fair across versions for multilingual students. Use when reviewing a task, version set, rubric, course page, video or interface for accessibility, writing alternatives or accommodations, or checking reading-level parity."
---

# Applying universal design

UDL (Universal Design for Learning, CAST) is in the project's theory base (`docs/team/context.md`). WCAG 2.1 AA (Web Content Accessibility Guidelines) is the team's accessibility target (`docs/team/expert-roster.md`, A28). Verify current versions: CAST revised the UDL Guidelines (3.0) and W3C has published WCAG 2.2.

## Rule for choices: protect the construct

Offer flexibility everywhere **except** where the format is the competency. If the criterion is "stakeholder communication", a written memo or a recorded walkthrough may both work; if the job requires a spoken briefing, keep the video but provide supports. Write down the reason for every fixed format.

## UDL checklist (three principles)

- **Engagement:** real employer problem with a clear "why"; checkpoints break the work into reachable steps; choice of version domain is not offered (versions are assigned), but choice of tools and workflow is.
- **Representation:** task in text with headings; key terms defined in a short glossary per version; data as an accessible table, not only a chart; model of a level-3 example section.
- **Action and expression:** more than one deliverable format where the construct allows; planning templates for CP1; the decision journal accepts text or recorded audio with a transcript.

## WCAG 2.1 AA checklist (tasks, Canvas pages, VARIA screens)

- [ ] Text contrast at least 4.5:1 (3:1 for large text); meaning never by color alone.
- [ ] Real headings, lists and table headers; descriptive link text.
- [ ] Alt text for images and charts; data available as a table.
- [ ] Captions for video (including Dr. Lee's explainer) and transcripts for audio.
- [ ] Everything works by keyboard; visible focus.
- [ ] Content reflows at 320 px wide without horizontal scrolling.
- [ ] PDFs tagged, or replaced with Canvas pages.

## Reading-level parity for multilingual students

- P4 limits the **spread** of Flesch reading-ease across versions (app gate σ ≤ 8.0; paper threshold σ ≤ 10; `docs/team/varia-app.md`). It does not set the **level**. Set a target reading ease for the base version and check it.
- Flesch is an English formula; it does not measure domain vocabulary. A finance-to-hospital switch can add unfamiliar terms at the same score. Give every version an equivalent glossary of its domain terms.
- Plain language: short sentences, no idioms, no cultural references the competency does not require.
- Rubric anchors in plain language too (`building-analytic-rubrics`).
- Accommodations go through MDC's disability services process; UDL reduces the need but does not replace it.

## Output template

```
**Item reviewed:** .. | **Construct-protected formats:** .. (reason)
| Check | Pass/Fail | Fix |
**Reading level:** base [score]; version spread σ [value] vs gate [8.0 app | 10 paper]; glossary per version: yes/no
**Priority fixes:** 1 .. 2 ..
```
