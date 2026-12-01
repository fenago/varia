---
name: writing-decision-records
description: "Writes short architecture decision records (ADRs) for VARIA with context, options, decision, consequences and status, numbered in sequence and mirrored as a row in docs/team/decision-log.md. Use when proposing or recording a technical or product decision, changing something CLAUDE.md marks as decided (such as browser-only), choosing a vendor or integration, or when asked for an ADR or decision record."
---

# Writing decision records

An ADR (architecture decision record) captures one decision so a later reader knows why it was made. Keep it to one screen.

## Rules for this project

- **One decision per record.** Split bundles ("add a server and LTI and a database") into separate ADRs that reference each other.
- **Status is honest.** Agents only ever write `Proposed`. Only Dr. Lee moves a record to `Accepted` (the decision log calls it "Decided"), `Rejected` or `Superseded by ADR-NNNN` (`docs/team/decision-log.md`: "only Dr. Lee approves them").
- **Decided items are not relitigated silently.** If the ADR touches anything `CLAUDE.md` marks decided (browser-only architecture, user-held key, release gate on P1/P2/P4, threat-to-strategy mapping), say so in Context and name the section.
- **Always include the do-nothing or minimal option** (for example "stay browser-only with a manual export bridge").
- **Cite sources** for every fact: file path, paper section, or dated external source; mark external specifics "verify current version".

## Numbering and location

- Proposed convention: `docs/team/adr/NNNN-kebab-title.md`, four digits, next free number, never reused. Check the folder first; if it does not exist, propose `0001` and say the folder is new.
- Title is a verb phrase: "Add a minimal LTI 1.3 launch service".

## Template

```markdown
# ADR-NNNN: <verb-phrase title>

- Status: Proposed
- Date: YYYY-MM-DD
- Deciders: Dr. Ernesto Lee (approver); proposed by <agent or person>
- Related: ADR-..., CLAUDE.md §..., decision-log row of YYYY-MM-DD

## Context
What forces the decision: the requirement, the constraint, what is decided today and where it is written. 3 to 6 sentences.

## Options
| Option | Pros | Cons | Cost / effort | Student-data exposure |
|---|---|---|---|---|
| A. Do nothing / manual bridge | | | | |
| B. ... | | | | |
| C. ... | | | | |

## Decision
"We will ..." in one or two sentences. If still Proposed: "We propose ...".

## Consequences
- Good: ...
- Bad / accepted costs: ...
- What changes in the repo: files, CLAUDE.md sections, waves, non-goals.
- Reversibility: how hard to undo, and the trigger that would make us revisit.

## Follow-ups
Handoffs (security, privacy, Canvas admin, risk register) and open questions.
```

## Mirror in the decision log

Add one row to the **Pending** section of `docs/team/decision-log.md`, matching its existing columns:

`| YYYY-MM-DD | <one-sentence decision> (ADR-NNNN) | Pending | <who proposed>, docs/team/adr/NNNN-...md |`

When Dr. Lee approves, the row moves to the main table with status `Decided` (newest first) and the ADR status becomes `Accepted`. Never edit an accepted ADR's decision; write a new one that supersedes it.

## Checklist before handing over

- [ ] One decision, verb-phrase title, next number
- [ ] Status `Proposed`, date, approver named
- [ ] At least three options including the minimal one
- [ ] Student-data exposure stated for each option
- [ ] Every fact cited; external specifics marked "verify current version"
- [ ] Decision-log pending row drafted
