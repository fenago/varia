---
name: analyzing-equity-gaps
description: "Disaggregates VARIA and AIAA outcomes by student group and entry pathway, reports small groups honestly with suppression and confidence intervals, checks whether any version or domain disadvantages students, and judges whether a design narrows or widens gaps for research question 4. Use when analyzing grades or rubric scores by group, building an equity dashboard or report, answering RQ4, or reviewing a claim that the framework is fair or closes gaps."
---

# Analyzing equity gaps

RQ4: "Does it work equitably across MDC's diverse population?" The expected finding ("narrows performance gaps vs. traditional assessments") is a conjecture, not a result (`docs/team/context.md`). Equity analytics in the walkthrough are "disaggregated by entry pathway" (e.g. a career-changer from hospitality).

## Workflow

1. **Pre-specify** the outcome (rubric level per criterion, total, completion), the groups, the comparison (traditional assessment, prior term or AI-ban section) and the gap statistic, before seeing data. Write it in the DBR plan (`running-design-based-research`).
2. **Groups:** use the categories MDC Institutional Research already records plus entry pathway. Do not invent categories or infer group membership from names or writing.
3. **Compute per group:** n, mean or proportion, and a 95% interval (bootstrap for means; Wilson for proportions).
4. **Gap and change in gap:** gap = reference group minus focal group, under each condition; the RQ4 quantity is the change in gap between conditions (a difference-in-differences) with its interval.
5. **Small-n honesty:**
   - Suppress any cell below MDC's minimum reporting size (confirm the number with Institutional Research; many institutions use 10 — verify). Also suppress cells whose value could be back-calculated from totals.
   - Report intervals, not just point estimates; a wide interval that crosses zero is "no evidence either way", never "no gap".
   - Pool across sections or terms before analyzing a group too small to read.
   - Do not rank groups on small n.
6. **Version-level fairness checks (VARIA-specific):**
   - Were versions assigned independently of group? (random or arbitrary, never chosen by student traits)
   - Do scores differ by version domain (e.g. healthcare vs. finance scenarios)? A domain effect is a construct problem; HANDOFF → psychometrician.
   - Reading load: P4 caps the spread of Flesch reading-ease at σ ≤ 8.0 (app gate, `docs/team/varia-app.md`), but the base reading level still matters for multilingual students (`applying-universal-design`).
   - Track difficulty appeals by group (Roster tile, `CLAUDE.md`).
7. **Judge narrows/widens/unclear** only from the change-in-gap interval, and name confounds (section, instructor, term).

## Data rules

Analyze de-identified data only; never put student-level records in this public repo or in outside tools (`docs/team/README.md` rule 5; `protecting-research-participants`).

## Output template

```
**Outcome / comparison:** .. | **Data:** [course, term, de-identified]
| Group | n | Traditional (95% CI) | AIAA (95% CI) | Gap change (95% CI) |
[cells under minimum size shown as "suppressed"]
**Verdict:** narrows / widens / unclear — because ..
**Version and domain checks:** ..
**Confounds and limits:** ..
```
