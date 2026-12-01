---
name: protecting-research-participants
description: "Prepares VARIA and AIAA classroom research for IRB review: likely exempt categories under 45 CFR 46, consent when the instructor is also the researcher, FERPA rules for research use of student records, de-identification of rubric data and process artifacts, and student opt-in for employer sharing. General information, not legal advice. Use when planning a study, writing an IRB application, collecting student data for research, or sharing student work with employers or the cohort."
---

# Protecting research participants

General information only, not legal advice. MDC's IRB decides exemption and MDC's counsel interprets FERPA (`docs/team/README.md` rule 4). Verify every regulation cited here against its current text.

## Regulations to check (verify current version)

- **Common Rule, 45 CFR 46** (revised rule). Exempt categories are at 46.104(d). Most relevant: (d)(1) research in established educational settings on normal educational practices that is not likely to harm students' opportunity to learn or the assessment of educators; (d)(2) educational tests, surveys, interviews or observation, with conditions on identifiability and risk. The IRB, not the researcher, makes the determination.
- **FERPA, 34 CFR Part 99.** Grades, submissions, prompt logs and journals are education records. Research use needs written consent, a FERPA exception (e.g. the studies exception, which needs a written agreement), or properly de-identified data. HANDOFF → privacy-compliance-counsel.
- **Florida public-records law** may reach research records at a public college. HANDOFF → privacy-compliance-counsel.

## Readiness workflow

1. Separate **teaching** from **research**: every student does the AIAA task as coursework; only research use of their data needs consent.
2. **Consent without pressure:** the instructor is the researcher, so a third party collects consent forms and holds them until final grades are posted. No grade impact for declining.
3. **Data minimization:** collect only what an RQ needs (`running-design-based-research`).
4. **De-identify** before analysis: replace names and IDs with study codes; keep the key separate and access-limited; scrub free text in prompt logs, journals and videos (names, employers, places); suppress small cells in group reports (`analyzing-equity-gaps`).
5. **AI tools:** VARIA sends text to `api.anthropic.com` from the browser with the user's key (`docs/team/varia-app.md`). Do not send student names or records to any model or outside service (`docs/team/README.md` rule 5).
6. **Public repository:** never commit student data to this repo (README rule 5).
7. **Employer sharing is opt-in:** the walkthrough's employer reporting module is a "student-opt-in competency profile" (`docs/team/context.md`). Opt-in is separate from research consent.
8. **Cohort sharing:** share only de-identified or aggregate data with cohort partners, under an agreement.

## Output template (IRB readiness checklist)

```
**Study:** .. | **PI:** .. | **Course/term:** ..
Exempt category proposed: [46.104(d)(n), verify] — IRB decides
Data collected → RQ it serves: ..
Consent: who collects, when instructor sees it ..
FERPA basis: consent / exception / de-identified ..
De-identification steps: ..
Storage, access, retention: ..
Employer opt-in (separate): ..
Open questions for MDC IRB / counsel: ..
```
