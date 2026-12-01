# MDC AI-Integrated Authentic Assessment — Project Context

Source: Dr. Lee's project notes, captured 2026-05-12. Updated 2026-12-01 with the grant details from the VARIA app (src/shared/about.ts).

---

## Institutional context (Miami Dade College)

**Priority:** Develop AI-enhanced authentic assessment frameworks that bridge the gap between academic evaluation and workplace competency demonstration.

**Problem being solved:**
- Traditional assessments emphasize recall over application; generative AI makes conventional testing methods obsolete.
- Need to scale personalized, meaningful feedback to diverse learner populations while maintaining integrity in an AI-abundant environment.

**Approach:** Design assessments that are AI-resistant yet AI-integrated — requiring higher-order thinking, process documentation, and metacognitive reflection that AI cannot easily replicate, while using AI tools for adaptive feedback and complex performance data analysis.

**Opportunity:** Co-design industry-validated performance tasks with employer partners, scaled through AI-generated variations. Produce competency evidence employers trust and that predicts job success. Build a replicable framework other institutions can adopt.

## Team

- **Executive sponsor:** Antonio Delgado, VP of Innovation and Tech Partnerships
- **Faculty leads:**
  - Dr. Ernesto Lee, AI Faculty
  - Amy Crowley-Gonsoulin, Director of Faculty Development
  - Mariah Schuemann, Instructional Designer

## Programs in scope

- Bachelor of Science in Applied Artificial Intelligence
- Applied AI Associate in Science
- AI Practitioner College Credit Certificate
- Bachelor of Science in Data Analytics
- Business Intelligence Associate in Science

## Assessment types

- Course evaluation assessment
- Performance-based assessments
- Employer-validated competency evidence
- AI-integrated applied tasks

## Employer connections

MDC leverages local/regional employer partners across healthcare, finance, logistics, technology, hospitality, and public-sector industries. Partners serve as co-designers and validators of AI-enhanced authentic assessments — providing real-world performance scenarios, competency expectations, and feedback on assessment relevance. Data flows from employer advisory boards, internships, and customized training partnerships into assessment design.

---

## The framework — three pillars

1. **Process-documented assessment** — grade the thinking, not just the final artifact (prompt logs, reflection journals, checkpoint drafts with revision history).
2. **AI-integrated tasks** — students must use AI and demonstrate they can use it effectively, catch errors, and make judgment calls AI cannot.
3. **Employer co-validated rubrics** — what gets graded maps directly to what gets evaluated on the job.

**Mechanism that ties them together:** variation-at-scale. The AI variation generator creates a unique scenario per student from a single blueprint, so integrity works without surveillance.

## Core principles (eight)

Anchored around "process over product," employer co-validation, the idea that AI-resistant and AI-integrated aren't opposites, and variation-at-scale as the integrity mechanism.

## Governance (toned-down v1.1)

- 3 core bodies + 2 subgroups (Steering Committee, Design Team, Equity Council described by role rather than named individuals)
- Single-column decision matrix
- 5 essential policy guardrails (AI tool approval, integrity, data retention, IP, equity)

## Technology framework

**Status: aspirational target state. No tech selected. Building up incrementally.**

Target architecture (three layers):
- **Assessment Engine** (Canvas as front door via LTI 1.3)
- **AI Services layer** (variation generator, adaptive feedback engine, process log analyzer, rubric engine)
- **Data Pipeline** (competency growth map, equity analytics, employer reporting module)

Phase 1 deliberately runs the pedagogical model on existing LMS + faculty time before investing in tooling.

---

## Walkthrough example — "AI Solution Audit for a Real Business"

**Course:** Applied AI Practitioner (CCC)
**Student:** career-changer from hospitality, 10 weeks into program
**Assessment scenario (one of 35 unique variations):** Audit a hotel chain's AI-powered dynamic pricing system. Revenue up 12%, but front-desk staff report rate-inconsistency complaints and revenue manager suspects systematic underpricing in predominantly Hispanic zip codes. Deliver findings to a non-technical COO.

**Timeline:**
- **Week 1 — Blueprint built:** Design team + employer advisors (regional healthcare network VP, hospitality company data lead) define the assessment. Rubric has four dimensions: technical evaluation quality, ethical risk identification, stakeholder communication, documented reasoning process. Employers sign off that dimensions map to a 90-day performance review.
- **Week 6 — Variation generator fires:** 35 unique scenarios from one blueprint. Same competencies, same rubric, different contexts.
- **Weeks 7–9 — Process trail captured:**
  - Checkpoint 1: 500-word problem decomposition + reflection on how thinking shifted.
  - Checkpoint 2: AI tool usage log — prompts evolved from vague to sharper to refining outputs based on data access constraints. Quality of prompt sequence is part of the grade.
  - Checkpoint 3: Draft findings; Adaptive Feedback Engine responds with questions, not answers.
  - Throughout: reflection journal entries documenting decision points (e.g., rejecting Claude's executive summary because it smoothed over the revenue/discrimination tradeoff).
- **Week 10 — Submission:** Four artifacts — final audit report, 5-minute video walkthrough to fictional COO, complete process documentation, one-page lessons-learned summary. Process Log Analyzer validates authenticity. Rubric Engine captures structured competency data.
- **After grading — Data flows four places:** competency growth map (student dashboard), equity analytics (disaggregated by entry pathway), employer reporting module (student-opt-in competency profile), framework version-up loop (employer feedback → Design Team → v2 blueprint).

## Replication loop

Other institutions can adopt the published blueprint, swap in their own employer partners and scenarios, run it through the same governance process. Architecture travels; specific scenarios don't have to.

---

## Cohort context

MDC is part of a national cohort: **MDC + WGU + LCCC + Rio Salado**. Four institutions building this together over an **18-month horizon**, producing shareable frameworks any peer institution can adopt without starting from scratch.


## The AI Assessment Grant (from the VARIA app, src/shared/about.ts — newer than the cohort note above)

- **Initiative:** "Building a Foundation for Dynamic, Career-Connected Assessments in the Age of AI" — an 18-month national initiative that began in March 2026.
- **Consortium:** led by Western Governors University (WGU) with Harvard, MIT, Axim Collaborative and several broad-access colleges; Miami Dade College is a partner institution. (The earlier project note lists the cohort as MDC + WGU + LCCC + Rio Salado; treat the about.ts wording as current and confirm with Dr. Lee when it matters.)
- **MDC status:** proposal approved for funding; in cohort implementation, with Dr. Ernesto Lee as lead faculty member, supported by the Office of Innovation and Technology Partnerships and CIOL.
- **What partners contribute:** faculty innovators, courses with employer connections, workforce partners and assessment prototypes. WGU and partners embed successful approaches into open, interoperable tools and share frameworks, templates, demonstrations and design principles.
- **Expected outcomes:** stronger engagement, persistence and completion; better workforce readiness and job placement; greater employer confidence that credentials reflect job-relevant skills.
- **Citation for the paper:** Lee, E. (2026). VARIA: Benchmarking Frontier LLMs on Construct-Equivalent Assessment Variant Generation. EdArXiv. https://osf.io/preprints/edarxiv/u6xef_v1

## Current status (as of the May 2026 project note)

We're early and intentionally so:
- Team assembled
- Core principles defined
- Framework architecture built
- **Next step:** first employer co-design session, then a manual low-tech pilot in a live course (prove pedagogical model before investing in tooling)

---

## Public-facing talking points (preserved word-for-word from approved version)

**What's driving this:**
Traditional assessments are broken — AI made them obsolete overnight. Students can pass tests without learning, and employers don't trust grades to predict job performance. We're building assessments that prove what students can actually do, not what they can Google. This isn't just an MDC problem — it's a sector-wide failure that hits working adults and first-generation learners the hardest, the exact students who most need credentials that actually open doors. AI created the crisis, but it also created the opportunity to redesign assessment around what matters: applied skill, not recall.

**How it connects to public/private partnerships:**
Employers co-design the assessments, so what students demonstrate in class maps directly to what hiring managers evaluate on the job. The competency evidence students produce becomes a currency both sides trust — the college validates the rigor, the employer validates the relevance. MDC is doing this as part of a national cohort alongside WGU, LCCC, and Rio Salado — four institutions building this together over 18 months so we produce practical, shareable frameworks that any peer institution can adopt without starting from scratch. The goal isn't one college's solution. It's a shared scalable model for the field.

**Where we are right now:**
We're early and intentionally so. The team is assembled, the framework is designed, and our core principles are set. Our next move is the first employer co-design session followed by a manual pilot in a live course — no new technology, just the pedagogical model running on what we already have. We prove it works with students and employers first, then we layer in tooling. Everything we build gets documented as a replicable asset for the cohort and the broader field.

**What the new assessments look like (simple version):**
We give students a real business problem — the same kind of problem they'd get in their first week on the job. Every student gets a different version so they have to do their own thinking. They're expected to use AI, but they also have to show their work: why they made the choices they made, where the AI got it wrong, and what they did about it. We're not grading the final answer. We're grading the thinking. And the rubric was built with employers, so what earns the grade is the same thing that earns the job.

---

## Research grounding (theory base)

Every design decision maps to established theory:

- **Authentic Assessment** — Wiggins, Mueller
- **Situated Learning** — Lave & Wenger
- **Problem-Based Learning** — Hmelo-Silver
- **Variation Theory** — Marton
- **Universal Design for Learning** — CAST
- **Self-Regulated Learning** — Zimmerman
- **Metacognition** — Flavell
- **TPACK** — Mishra & Koehler
- **Bloom's Revised Taxonomy** (upper levels: evaluate, create)
- **Productive Struggle**
- **Backward Design** — Wiggins & McTighe
- **Competency-Based Education** — Johnstone & Soares
- **Assessment for Learning** — Black & Wiliam

---

## Research paper direction

**Methodology:** Design-Based Research (DBR) — building an intervention in a real educational environment, piloting, collecting data, iterating.

**Research question (draft):** _"How does an employer co-validated, process-documented assessment framework affect competency demonstration, learner engagement, and employer confidence in credential value across AI and data analytics programs?"_

**Candidate model names:**
- AI-Integrated Authentic Assessment (AIAA) Model
- Process-Evidence Competency Framework (PECF)

**Working title:** _"Grading the Thinking: A Design-Based Study of Process-Documented, AI-Integrated Authentic Assessment for Workforce-Aligned Competency Evidence."_

**Alternate title angles:**
- AI disruption: _"Beyond the Prompt: Designing AI-Resistant, AI-Integrated Authentic Assessments for Workforce-Aligned Competency Evidence"_
- Employer co-design: _"Shared Currency: A Framework for Employer Co-Validated Assessment in AI-Abundant Higher Education"_

**Paper sections:** Introduction & problem statement; literature review (five threads); theoretical framework (the AIAA/PECF model); context & setting (MDC + cohort); methodology (DBR cycles, artifact-based data sources); findings (organized by RQ); discussion (theory connections, surprises); implications & replicability.

**Target venues:** _Assessment & Evaluation in Higher Education_, _The Journal of Higher Education_, _Computers & Education_, _International Journal of AI in Education_, _Journal of Competency-Based Education_; practitioner: _EDUCAUSE Review_, _Change Magazine_.

**Timeline:** Theoretical framework + methodology sections writable before pilot launches. Findings after first full cycle. Publishable paper within ~12 months of first pilot.

---

## What's being tested (four research questions)

1. Does capturing the thinking process produce better competency evidence than traditional exams?
2. Does letting students use AI (and grading _how_ they use it) differentiate skill levels better than banning it?
3. Do employers actually trust and use this evidence when hiring?
4. Does it work equitably across MDC's diverse population?

## Where the value lands

- **Students:** portable proof of ability
- **Employers:** reduced hiring risk
- **MDC:** integrity without policing
- **Cohort (WGU, LCCC, Rio Salado):** shared replicable assets
- **Field:** a model that travels

---

## Visuals

### The AIAA framework — three things that don't usually go together


Three pillars feed into the AIAA framework:
- **AI-resistant depth** — process documentation, metacognitive reflection, decision trail captured
- **AI-integrated practice** — students use AI tools, prompt quality graded, output evaluation scored
- **Employer co-validated** — scenarios from real jobs, rubrics map to hiring, competencies employers set

These converge into the **AIAA framework** (variation at scale per student; same rubric, unique scenario), which produces **competency evidence** — not a grade, but a documented proof of ability. That evidence simultaneously earns trust from the institution (rigor) and the employer (relevance).

### What we're testing & how we measure it


**Four research questions, each with an expected finding:**
1. **Does process capture work?** (RQ1: quality of competency evidence) → Process-documented submissions show richer skill differentiation.
2. **Does AI integration help?** (RQ2: AI use vs. AI avoidance) → AI-integrated tasks differentiate skill levels better than AI bans.
3. **Do employers trust it?** (RQ3: employer confidence in evidence) → Co-designed competency profiles influence hiring decisions.
4. **Is it equitable?** (RQ4: equity across populations) → Framework narrows performance gaps vs. traditional assessments.

**Four measurement streams feed a publishable evidence base:**
- Rubric data (competency scores)
- Process artifacts (prompt logs, drafts)
- Employer surveys (hiring confidence)
- Equity analysis (disaggregated gaps)

### Missing from source

The shared conversation included a third "where the value lands" visual that was not captured. Surrounding narrative is preserved in the "Where the value lands" section above.
