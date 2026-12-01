---
name: designing-instructor-ux
description: "Designs and reviews VARIA screens for instructors, employer reviewers and students: the six-step instructor journey, employer review, student task and portfolio flows, plain-language states and progress, the pill vocabulary and three status colours, the Industry design system (Barlow, steel accent, blueprint frames) and WCAG 2.1 AA checks. Use when designing or critiquing a page, wording labels, errors or empty states, adding a component, or checking accessibility and responsiveness."
---

# Designing instructor UX

The UI contract is `mockups/VARIA App.dc.html` for content and look; `CLAUDE.md` wins for behaviour; `src/ui/styles/tokens.css` is verbatim and never edited.

## Flows

**Instructor journey (six steps, `src/lib/store/journey.ts`):** 1 Load your assignment (`/import`) → 2 Check what we found (`/blueprint`) → 3 Make the versions (`/generate`) → 4 Check the versions (`/report`) → 5 Release to students (`/roster`) → 6 Grade the work (`/grade`). The rail shows done / current / next.

**Employer reviewer (`/review/:blueprintId`, no instructor chrome):** what it measures → rubric with comment boxes → scenario bank chips → three sample versions → integrity summary → sign-off with attestation "This rubric reflects what we hire or promote for" → five-question survey → result link. Nothing is uploaded.

**Student:** `/task/:variantId#pkg=` (their version), `/portfolio` (records, "Include my submission" consent, "Share with an employer"), `/share`, `/verify`. Muted line: "In a real deployment the student signs in."

## Plain-language rules (wave 9, `CLAUDE.md`)

- Every step opens with a `StepIntro`: what it is, what to do, what happens next.
- **One primary action per page**; everything else behind "Show options".
- Plain words first, the term second with an `Info` button linked to `/glossary`. Use the property labels from `PROPERTY_LABELS` (`src/shared/thresholds.ts`): "Versions look different", "Same skill measured", "One rubric grades them all", "Equally hard to read".
- **Verdict as a sentence before numbers** (`Verdict` component). Numbers appear only as the small hover label beside a check unless it fails; failures name the offending versions and say what to do (`ifFails`, `whatYouDo`).
- P3 is always labelled "provisional proxy". J is context, never presented as pass/fail.
- Releasing over threshold needs a written reason and is audited; make that visible, not hidden.

## Progress and failure states (wave 6b)

Every long step shows: what is happening now, k of n, elapsed and estimated remaining, cost so far, the last item finished, and a clear failed or partial state with **Resume**. No blank screens, no spinner without words (`ProgressBlock`). Partial runs keep their work.

## Pill vocabulary and status colours (the only three)

| Colour | Hex | Class | Words |
|---|---|---|---|
| Green | `#3d6b4d` | `va-pass` | Pass |
| Amber | `#8a6d2f` | `va-watch` | Advisory, Needs you, Awaiting sign-off, High (watch) |
| Red | `#8d4a3c` | `va-fail` | Over threshold, Blocked, Appeal |

Every pill carries a word; colour never stands alone. Do not invent new status colours or words.

## Industry design system

- Barlow Condensed headings, Barlow body (`--font-heading`, `--font-body`). Lucide icons at stroke 1.5.
- One **steel** accent ramp (`--color-accent-*`); body-size accent text uses `--color-accent-700`. Rail uses `--color-accent-900` and the sanctioned rail palette in `CLAUDE.md`.
- Cards, figures, tiles and primary buttons are **blueprint objects**: use `<Blueprint>` from `src/ui/components/Blueprint.tsx`; never hand-write the corner elements.
- Nothing rounded. Every colour, font, space, radius and shadow is a `var(--*)`, except the three status colours and rail palette.
- Reuse components in `src/ui/components/` (Pill, StatTile, CheckBar, DataTable, SegScale, Field, EmptyState, Dialog, Info) and the mockup's `va-*` helper classes.

## Accessibility and responsive checks (target WCAG 2.1 AA)

- [ ] Keyboard: every action reachable, visible `:focus-visible` 2px accent ring, logical order, dialogs trap and return focus
- [ ] Rail uses `aria-current`; headings in order; form fields have labels; errors tied to fields in text
- [ ] Contrast checked with a tool for text on every pill and accent (do not assume the hexes pass)
- [ ] Charts (parallel coordinates, Pareto scatter) have a text or table equivalent
- [ ] 360 px to 1440 px: rail becomes a top bar with drawer below 900 px, `.va-split` one column under 1140 px, tables in `.va-table-scroll`, 44 px touch targets; run `scripts/qa-responsive.mjs`
- [ ] Reading level of instructions suits a non-technical instructor; no unexplained acronyms

## Output

For a design request: the user and step, the one primary action, the exact labels and states (empty, loading with progress, partial, failed, success), components used, and the checklist results. Hand off learning-design questions to `instructional-designer` and inclusive-design questions to `equity-udl-specialist`.
