# The VARIA app — what it is and how it works

Source: the repository's `CLAUDE.md`, `src/shared/about.ts` and the app itself (December 2026). When this file and the code disagree, the code and `CLAUDE.md` win.

## In one paragraph

VARIA is the working product behind Dr. Lee's paper. An instructor uploads the assignment they already give; VARIA extracts a **blueprint** (the competency, an analytic rubric and a model answer), generates a different-looking version for every student, and refuses to release the set until it passes the paper's integrity checks. Oversight roles see the same numbers across an institution. Employers contribute the real problems the versions are built from, validate the rubric once, and read, endorse and hire from the work in a talent view. Students leave with signed work samples in a portfolio they control, exported as Open Badges 3.0 credentials any employer can verify. Public site: varia.cloud.

## Architecture (decided)

- A static React + TypeScript site (Vite) deployed on **Netlify**. **No server, no database, no serverless functions.**
- Each user pastes their own **Anthropic API key** on the Settings page. It stays in the browser (localStorage or sessionStorage) and is only sent to `api.anthropic.com` by the official SDK.
- No key → **demo mode** with seeded data. Key present → **live mode**.
- State is one workspace object in localStorage, exportable as JSON.
- The **Agents** tab (this expert team) follows the same rule: Claude, GitHub (Add knowledge) and Deepgram (voice) are all called from the browser with keys the user pastes in Settings.

## Pages

- **Orientation:** Home (with Dr. Lee's explainer video), Who it's for, Getting started, Design notes, Research grounding, Glossary, About.
- **Instructor journey (6 steps):** 1 Load the assignment you already give → 2 Check what we found (blueprint) → 3 Make the versions → 4 Check the versions (integrity report) → 5 Release to students → 6 Grade the work.
- **Oversight:** Strategy trade-off surface, Institution compliance console, Employer validation, Grant outcomes report.
- **Employer and student views:** Employer review, Evidence record, Verify, Credential, Share, Portfolio, Task, Talent view.
- **Expert team:** Agents (chat with one expert or ask Marisol to bring in the whole team).

## Integrity checks as the app applies them

| | Paper | Instructor sees | Measured by | App gate |
|---|---|---|---|---|
| P1 | Surface diversity | Versions look different | mean pairwise TF-IDF cosine (↓) + 4-gram Jaccard (↓) + most-similar pair | cosine ≤ 0.15, 4-gram overlap ≤ 0.35, most-similar pair ≤ 0.5 |
| P2 | Construct equivalence | Same skill measured | LLM judge, 5 samples, median, normalised to [0,1] (↑) | ≥ 0.90 |
| P3 | Rubric stability | One rubric grades them all | proxy: σ of Flesch across adapted model answers | advisory only |
| P4 | Difficulty parity | Equally hard to read | σ of Flesch reading-ease across variants (↓) | ≤ 8.0 |

- Release is gated on P1, P2 and P4 passing individually. P3 is advisory and labelled "provisional proxy". The joint score J is shown for context (frontier band 0.81–0.88) and is never the gate.
- Gate values live in `src/shared/thresholds.ts` (versioned; editing them in the compliance console creates a new version and never re-scores released runs).
- The app's gates differ from the paper's illustrative pilot thresholds (paper: cosine ≤ 0.25 and 4-gram overlap ≤ 0.15 for P1, equivalence ≥ 0.70 for P2, Flesch σ ≤ 10 for P4). The app also judges every version with 5 samples, while the pilot made one set-level judge call over six variants, and the app's J divides Flesch σ by 45 and includes the P3 proxy, while the paper divides by 20 with no P3 term — never compare an app J with a paper J directly. Say which set you mean.
- If a check fails, VARIA names the outlier variants and offers "Regenerate k and release"; releasing anyway requires a written reason and is audited.

## Strategy choice (threat profile → prompting strategy)

| Instructor's threat | Strategy | Why (paper §6) |
|---|---|---|
| Passing off someone else's answer (high-stakes) | structured chain-of-thought | highest equivalence (0.96), tightest Flesch σ (5.5) |
| Group chat, copy-pasted at scale | dimension-preserving | lowest cosine (0.05), accepts difficulty drift |
| Set it myself | any of the four | expert override |

## Models

The app's generator and judge defaults are set in `src/shared/models.ts` (Claude Opus and Sonnet families). The pilot in the paper used Claude Opus 4.7, GPT-5.5 and Gemini 3.1 Pro as generators and Claude Sonnet 4.6 as judge. The Agents tab uses Claude Opus 5.5 for judgment-heavy experts and Claude Sonnet 5.5 for the rest.

## Sample cases in the app

Five sample assessments ship with the app (`public/samples/`): AI in business vendor case, data-mining churn, marketing web-analytics attribution, ML lending fairness audit (the bank case Dr. Lee uses in his video) and NLP support-ticket triage. Each has an assignment, an employer brief, a model answer and a roster.
