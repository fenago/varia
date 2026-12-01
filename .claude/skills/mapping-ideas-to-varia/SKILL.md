---
name: mapping-ideas-to-varia
description: "Field guide to the VARIA app as built (December 2026): every page, what to put in, what you'll see, and what comes back to instructors, students, employers and the college; the employer-to-classroom-to-employer loop; the Canvas builder; current limits and workarounds; and worked examples (a math professor with a student interning at a defense contractor, a CIOL workshop, an employer contributing a problem, a dean deciding on a pilot). Use when turning an idea into exact steps."
---

# Mapping ideas to VARIA

Source: the app itself (varia.cloud), `docs/team/varia-app.md`, `CLAUDE.md`. If the app and this file disagree, the app wins; say "verify on the page".

## The pages, what to put in, what you'll see

| Step / page | Put in | You'll see |
|---|---|---|
| **1 · Load your assignment** `/import` | Under **Upload my own** → **Switch to this**: the assignment sheet (with its rubric), your model answer, and a class list CSV (`name,email`). Word, PDF, plain text or Markdown; or **Paste text instead** (an employer's brief works too: VARIA drafts the rubric and model answer for you to edit). Or **Try an employer's problem** (five ready-made samples). | "Here is what we found": the skill measured, the rubric criteria and levels, your model answer, the students; **Looks right, continue** |
| **2 · Check what we found** `/blueprint` | Fix anything wrong in the blueprint (skill, rubric, model answer, what may vary) | The blueprint every version keeps constant |
| **3 · Make the versions** `/generate` | Answer **What are you most worried about?** (*Students copying from each other* / *Getting a fair, defensible grade* / *I know which strategy I want*), choose how many (**All N students**), press **Make the versions** | Live progress and cost; the Claude model is chosen in the header (default Claude Opus 5.5) |
| **4 · Check the versions** `/report` | Read the verdict | The four checks (versions look different; same skill measured; one rubric grades them all, estimated; equally hard to read). **Release N versions** when they pass; otherwise **Fix the named versions**, or **Release anyway** with a written reason that goes on the record |
| **5 · Release to students** `/roster` | **Copy all student links** (one private link each) or **Download all as Word documents**; post in Canvas or email. Later, **Import submissions** (files named with the student's surname or version number) | Who has which version; work handed in |
| **6 · Grade the work** `/grade/...` | **Suggest scores** → **Apply suggestions** → adjust → **Save score** | Suggested level and reason per criterion; you stay the grader |
| Evidence record `/evidence/...` | **Issue record** (then sign) | A record of demonstrated skill: task, rubric result, skills, employer validation; **Download Open Badges 3.0 bundle** on `/credential/...` |
| Verify `/verify/...` | (an employer opens the link) | "Record verified": issued by the college, unchanged |
| Employer validation `/employer` | **Contribute challenge** (a real problem, its skills, the stakeholder), **Add partner**; open a blueprint's **review link** for a partner | Challenges, blueprints and their validation status; the funnel (completed → shared → endorsed → interviewed → hired) |
| Employer review `/review/...` | The employer reads what it measures, the rubric, sample versions and integrity, then **Sign off** and answers **Five quick questions** | "Your review is ready to send back" |
| Talent view `/talent` | (employer) read shared work samples, endorse, log interview / offer / hire | Candidates who did *their* kind of work, only when students chose to share |
| Student: task, share, portfolio `/task/...`, `/share`, `/portfolio` | The student does their own version; later chooses whom to share the record with | Their version only (no model answer); their verified work |
| **Build a Canvas assignment** `/canvas` | Talk or type: what students do, points, due date, how they submit, rubric | **Download for Canvas** → one `.imscc` file; import via Settings → Import Course Content → *Canvas Course Export Package* (steps on the page) |
| Guides `/guides` | — | One step-by-step PDF per discipline (data analytics, computer science, applied math, history, marketing) |
| Expert team `/agents` | Any question | Marisol and the experts; spoken 15–30 s summaries |
| Oversight `/console`, `/outcomes`, `/strategy`, `/value` | — | Every release across courses; grant outcome measures; the strategy; the value for college and employers |

## What comes back, to whom

| What | To whom | When |
|---|---|---|
| One version per student, with integrity numbers | Instructor | Minutes after **Make the versions** |
| A private task link | Each student | When the instructor releases |
| Suggested scores with reasons | Instructor | When grading |
| A signed evidence record (Open Badges 3.0 bundle) | Student (owns it) | After grading and **Issue record** |
| The verified record and work sample | Employer | Only when the student shares it |
| Validation status, funnel (endorsed → hired) | Employer and college | As employers review and log outcomes |
| Every release, with any written reasons | College (compliance console) | Continuously |

## Current limits (say them, with the workaround)

- Records and the workspace live in the browser that made them: export the workspace JSON from Settings to move or keep it.
- The signing key is a demonstration key; a college-held key and public verify service are planned.
- Canvas: per-student links or the `.imscc` from `/canvas`; no LTI integration yet.
- Classroom copy-resistance and rubric stability (P3) are not yet measured (paper §7): say "designed to", not "proven to".

## Worked example: a math professor, a student interning at a defense contractor

Idea: "I'm a math professor at MDC. A student is interning at a defense contractor, working on reliability analysis. What do they need to do, and how does it come back?"

- **Plan shape:** the *employer's problem* becomes a course assessment; the *intern's* work becomes verified evidence the company can check.
- **Keep out first:** defense work is often export-controlled (ITAR/EAR) or controlled unclassified information. Nothing from the actual program, data, drawings or documents goes into VARIA. The supervisor writes a **sanitized, public version** (e.g. "estimate failure rates and maintenance intervals for a fleet of generic sensors from this made-up test data") and confirms in writing it contains nothing controlled.
1. **Professor + supervisor (30 min):** agree the skill (e.g. reliability modelling with exponential/Weibull failure, interpreting results for a manager) and the deliverable. Supervisor sends the sanitized brief.
2. **Professor:** `/employer` → **Contribute challenge** with the sanitized brief (skills, stakeholder). Then `/import` → **Paste text instead** with the brief, your rubric (or let VARIA draft it) and your model answer → **Looks right, continue**.
3. **Professor:** `/blueprint` check → `/generate`: worry *Getting a fair, defensible grade* → **All N students** (the whole class gets equivalent versions, not just the intern) → **Make the versions** → `/report` → **Release**.
4. **Employer:** professor opens the blueprint's review link on `/employer` for that partner; supervisor reviews on `/review/...` and **Sign off** (once per assessment).
5. **Students (incl. the intern):** each opens their private link, submits; professor imports submissions on `/roster`.
6. **Professor:** `/grade/...` → **Suggest scores** → adjust → **Save score**; then **Issue record** on `/evidence/...`.
7. **Back to the employer:** the intern (and any classmate who wants to) shares the record from `/share`; the company verifies it on `/verify/...` and sees it in `/talent`, where it can endorse and log interview or hire.
- **Connects to:** the grant's career-connected assessment and employer-confidence outcomes (`/outcomes`); the integrity checks make every student's version fair.
- **Handoffs:** `privacy-compliance-counsel` (sharing consent, internship records), `employer-partnerships-lead` (supervisor sign-off, export-control confirmation), `instructional-designer` (rubric).

## Other quick patterns

- **CIOL workshop:** pick two Guides PDFs for the room's disciplines → 20-minute demo on a sample (`/import` → *Try an employer's problem*) → each faculty member uploads one real assignment with 3 versions → debrief with the four checks → follow up via `/console`. Handoff: `faculty-development-lead`.
- **Employer with a problem:** `/value` (employer half) → meet an instructor → **Contribute challenge** → review link → endorse in `/talent`. Handoff: `employer-partnerships-lead`.
- **Dean deciding on a pilot:** `/value` (college) → `/strategy` → pick 2–3 courses → monitor in `/console` and `/outcomes`. Handoff: `operationalization-lead`.
- **Just want a Canvas assignment:** `/canvas`, talk it through, download, import.
