---
name: managing-risks
description: "Keeps VARIA's risk register: rates likelihood and impact, assigns an owner, mitigation and trigger for pedagogical, technical, legal, equity and reputational risks, seeded from the VARIA paper's limitations and the app's honest gaps. Use for risk reviews, go/no-go decisions, pilot planning, launch readiness, grant risk sections, or when a new threat, incident or concern appears."
---

# Managing risks

Score = likelihood (1–5) × impact (1–5). Sort high to low. Every risk has one owner (an agent in `.claude/agents/`), one mitigation, one trigger (the observable sign it is happening) and a status. Seed ratings below are estimates: re-rate them at the first review. Save a kept register to `deliverables/risk/risk-register.md` and update it in place.

## Template

| ID | Category | Risk | L | I | Score | Owner | Mitigation | Trigger | Status |
|---|---|---|---|---|---|---|---|---|---|

## Seed register (sources in brackets)

| ID | Category | Risk | L | I | Owner | Mitigation | Trigger |
|---|---|---|---|---|---|---|---|
| R01 | Pedagogical | One rubric may not grade every version equally; P3 is not measured [paper §7] | 3 | 5 | psychometrician | Run the pre-registered P3 protocol with a blinded human panel; keep P3 labelled provisional | Appeals or score gaps cluster by variant |
| R02 | Pedagogical | Variation may not deter copying in a live class [paper §7] | 3 | 4 | dbr-methodologist | Randomised classroom study | Matching submissions across different versions |
| R03 | Technical | Results from one draw at N=10 may not hold at 35–100 versions [paper §7; GAPS] | 3 | 4 | ai-evaluation-engineer | Run `experiments/run_followup.py` at scale before class-size release | Gate failures rise with N |
| R04 | Technical | Lexical diversity metrics miss versions that differ in words but not substance [paper §7] | 2 | 4 | llm-generation-engineer | Full-set embedding check; human review of a sample | Students report "same task, new words" |
| R05 | Technical | Judge shares a family with a generator and hits a ceiling [paper §7] | 3 | 3 | ai-evaluation-engineer | Cross-family judge panel; human validation sample | Judge scores cluster at the top |
| R06 | Equity | Diversity-first strategies drift in reading difficulty (Flesch σ about 10–11) [paper §5–6] | 3 | 4 | equity-udl-specialist | Keep the P4 gate; choose strategy by threat profile | Reading-ease outliers in a set |
| R07 | Equity | The framework could widen gaps for some groups; RQ4 untested [context.md] | 2 | 5 | equity-udl-specialist | Disaggregated analysis each term | Gaps by entry pathway grow |
| R08 | Legal | Student work sent to an AI vendor under personal keys may not meet FERPA conditions [varia-app.md] | 3 | 5 | privacy-compliance-counsel | Counsel review; pseudonymize; approved agreement | Student names or IDs appear in prompts |
| R09 | Technical | Demo signing key and no college-hosted verify endpoint undermine credential trust [GAPS] | 4 | 4 | security-privacy-engineer | Institution-held key; hosted verify; revocation | An employer questions a record's issuer |
| R10 | Technical | Records live only in the browser and can be lost [GAPS] | 3 | 4 | solutions-architect | Decide the college-held record store | Student loses a record after clearing the browser |
| R11 | Reputational | Overclaiming ("math proves fair") beyond what was measured [video; paper §7] | 3 | 4 | communications-lead | Claim discipline in `telling-the-varia-story` | Public copy omits limits |
| R12 | Pedagogical | Employer participation falls short; no partner named yet [people.md] | 3 | 5 | employer-partnerships-lead | First co-design session; 20-minute asks | `emp-validated` below pace for 75% |
| R13 | Technical | Outcomes not instrumented and no baselines, so "+20%" and "+10%" cannot be reported [GAPS; outcomes.ts] | 4 | 4 | learning-analytics-engineer | Baseline plan with institutional research | Term ends without a baseline |
| R14 | Pedagogical | Faculty time and caution limit adoption [people.md] | 3 | 4 | faculty-development-lead | Community of practice; start with one assignment | `fac-trained` below pace for 100+ |

## Review

Re-score each term, after any incident, and before any go/no-go. Close a risk only with evidence. New risks need a source or an "estimate" label.
