---
name: co-designing-with-employers
description: "Plans and runs VARIA employer co-design sessions: agenda, real-scenario intake, rubric sign-off that each dimension maps to a 90-day performance review, the in-app validation flow on the /review and /employer pages, and the employer confidence survey that feeds research question 3 (RQ3). Use when preparing an employer meeting, advisory board session, challenge brief, rubric validation, endorsement request or employer survey."
---

# Co-designing with employers

The first employer co-design session, followed by a manual pilot in a live course, is the stated next step (`docs/team/context.md`). No employer is named as a VARIA partner yet (`docs/team/people.md`): refer to participants by role and sector.

## Before the session

1. Pick one program in scope and one competency.
2. Draft the blueprint: competency, 4-level analytic rubric, model answer, and which surface dimensions (domain, stakeholder, scenario) may vary. Sample blueprints: `public/samples/`.
3. Invite two or three employer representatives by role (the walkthrough used a regional healthcare network VP and a hospitality company data lead).
4. Send the scenario intake questions below in advance.

## Agenda (90 minutes)

| Min | Block | Output |
|---|---|---|
| 10 | Why we are here: the approved "How it connects to public/private partnerships" talking point, read verbatim (`telling-the-varia-story`) | Shared purpose |
| 20 | Scenario intake | One or more real problem briefs |
| 25 | Rubric walk-through, dimension by dimension: "Would this show up in a 90-day performance review?" | Edits per dimension and level |
| 15 | What may vary and what must stay locked | Surface dimensions and values |
| 10 | Sign-off and how validation works in VARIA | Sign-off decision |
| 10 | Confidence survey | Five ratings per person |

## Scenario intake

- The problem as you would brief a new hire in their first week.
- Who reads the result (the stakeholder role) and what they decide with it.
- The data or documents a new hire would get (sanitized: no real customer, patient or employee data).
- What strong work looks like; the most common mistakes.
- What must not change across versions.
- Confidentiality limits: what MDC may and may not show students or other institutions.

## Rubric sign-off

Sign-off statement: "The rubric dimensions map to what we evaluate in a 90-day performance review." Record organization, role, date and blueprint version. Names only with the person's consent.

## The validation flow in VARIA

- `/employer` (Employer validation): challenge briefs, validated blueprints and employer outcomes.
- `/review` (Validate an assessment): the employer reads the rubric, the scenario bank (and may edit unlocked surface values) and the integrity checks, then chooses **Validated**, **Changes requested** or **Declined**. Validated requires ticking "This rubric reflects what we hire or promote for." A comment is optional.
- `/talent`: endorse shared work samples against the employer's own bar; log interview, offer, hire and ramp.
- A credential needs a validated blueprint and an endorsement that meets the bar (`src/lib/badges/credential.ts`).

## Confidence survey (RQ3: do employers trust and use the evidence?)

From `SATISFACTION_QUESTIONS` in `src/shared/thresholds.ts`, rated 1 (Disagree) to 5 (Agree); all five answers are required or the survey is left out:
1. The task reflects real work in our organisation.
2. The rubric reflects what we hire or promote for.
3. The sample versions are fair to compare across candidates.
4. I would trust an evidence record from this assessment.
5. I would use this in hiring or promotion decisions.

These feed `emp-validated` (goal 75%), `emp-indicators` (goal 50% of partners) and `emp-satisfaction` in `src/shared/outcomes.ts`. Using survey answers as research data may need IRB review (`protecting-research-participants`).

## Session notes template

```
Session: [date] · [course] · [competency] · blueprint v[n]
Attendees: [role, organization] (names only with consent)
Scenarios received: ...
Rubric changes requested: ...
Sign-off: validated | changes requested | declined. Statement recorded: yes/no
Survey: [n] complete
Follow-ups: [action, owner, date]
```

Do not promise hiring pipelines, name an employer publicly without written permission, or collect proprietary or personal data.
