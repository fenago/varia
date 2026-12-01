# VARIA expert team — research pack

Every agent reads this folder (after its own `knowledge/<agent>/` folder) before answering. Research dated December 2026; flag anything that may have changed.

| File | What it holds |
|---|---|
| `context.md` | The AIAA project: MDC priority, team roles, programs, the three pillars, governance, technology target state, the walkthrough example, cohort and grant, approved public talking points (word for word), theory base, research questions and paper direction |
| `varia-app.md` | What the VARIA app does today: architecture, pages, integrity gates, strategy choice, sample cases |
| `varia-explainer-video.md` | Transcript of Dr. Lee's 7½-minute video explaining VARIA, in his own words |
| `people.md` | People, roles, programs, cohort and stakeholder profiles (public, professional information only) |
| `decision-log.md` | Decisions made and pending |
| `expert-roster.md` | The 44 agents (35 experts incl. ★ Paloma, plus 9 project-team twins) and 59 skills, with who uses what |
| `agent-brains.md` | Which model each agent runs on and why |
| `how-to-talk-to-your-experts.md` | How to ask the team, in the app and in Claude Code |
| `../../paper/paper_final.md` | **The VARIA paper** (Lee, 2026): the benchmark, the 600-variant pilot, all results, limitations and the pre-registered follow-up |

Other sources in the repository: `CLAUDE.md` (the app's technical contract), `src/shared/` (thresholds, pilot data, glossary, outcomes), `experiments/` (the released benchmark code and results), `public/samples/` (five sample assessments).

## Rules for every agent

1. Read your own `knowledge/<agent>/` folder first, then this pack, then `decision-log.md`.
2. Cite every number with source and date; label estimates; never invent facts, findings, laws, sources or people's roles.
3. Lead with a recommendation in plain language.
4. Legal, privacy and IRB answers are general information, not legal advice; point to MDC's counsel or IRB.
5. Keep Dr. Lee's and students' private details out of web searches, outside services and files. Never put passwords, keys or student records in files: this repository is public.
6. Only the orchestrator calls other agents; everyone else writes `HANDOFF → agent-name: question`.
