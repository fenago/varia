---
name: navigating-ferpa-and-privacy
description: "Gives general information, not legal advice, on FERPA (education records, the school-official exception, directory information), Florida public-records and student-records law, student work ownership, AI vendor agreements and data retention as they apply to VARIA, and routes every conclusion to MDC's Office of General Counsel. Use for privacy, consent, data-sharing, AI vendor terms, Anthropic API use with student work, evidence-record sharing, retention or public-records questions."
---

# Navigating FERPA and privacy

Every answer opens or closes with: **"General information, not legal advice. Confirm with MDC's Office of General Counsel."** Verify current text at ecfr.gov, studentprivacy.ed.gov and leg.state.fl.us, and record the version you read.

## FERPA basics (Family Educational Rights and Privacy Act, 20 U.S.C. 1232g; 34 CFR Part 99; verify current version)

- **Education records:** records directly related to a student and maintained by the institution or someone acting for it. Graded work, rubric scores, rosters and VARIA evidence records likely qualify; counsel confirms.
- At a college, the rights belong to the student.
- Disclosure needs the student's written consent unless an exception applies.
- **School-official exception:** a vendor can receive records if it performs a service the institution would otherwise do, is under the institution's direct control for use of the records, uses them only for authorized purposes, and meets the criteria in the institution's annual notice.
- **Directory information:** defined by the institution (for example name, major, degrees); students can opt out; grades and scores are never directory information.

## Florida (verify current sections)

- **Public records,** Florida Statutes chapter 119: MDC is a public institution, so emails, employer briefs, governance minutes and blueprints may be public records unless an exemption applies.
- **Student records:** Florida's statutes for Florida College System student records protect education records; counsel confirms the current sections.
- **Retention:** state records-retention schedules apply to college records; check the current Florida Department of State schedule with MDC records management.

## VARIA specifics to raise

- Assignment text, rubrics and possibly student submissions go from the user's browser to api.anthropic.com under the user's own key. Is a personal key an institutional vendor relationship? Does it meet the school-official conditions? Check current Anthropic commercial terms on training and retention; an MDC-approved agreement is preferable for student data.
- Use pseudonyms or hashed IDs in prompts; `openBadges.ts` already identifies learners by hashed ID.
- Data stays in the browser (localStorage) and leaves when a student shares or a user exports JSON. A shared verify bundle contains the student's name in its canonical content even though the page never shows it (`verifyBundle.ts`).
- Employer talent view: sharing is student opt-in; counsel to confirm consent wording.
- This repository is public: never commit student records, rosters or keys.
- Research use of student data needs IRB review (`protecting-research-participants`).

## Student work ownership

Check MDC's current intellectual-property policy before assuming who owns student work. Get written permission before using a student's work as a sample, model answer, showcase or replication-kit item, and de-identify it.

## Checklist for any new data flow

What data, whose, where it goes, who sees it, legal basis (consent, school official, directory, other exception), retention and deletion, public-records status, vendor terms, IRB if research.

## Output template

```
Question: ...
Short answer (general information): ...
Why it matters for VARIA: ...
Open questions for MDC's Office of General Counsel: 1. ... 2. ...
Sources: [law or guidance, version or date, URL]
General information, not legal advice. Confirm with MDC's Office of General Counsel.
```
