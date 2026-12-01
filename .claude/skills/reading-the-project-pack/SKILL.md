---
name: reading-the-project-pack
description: "Reads the agent's own knowledge folder, the team research pack in docs/team/, the VARIA paper and the decision log before answering, and decides which source wins when they disagree. Use at the start of every answer on the VARIA expert team."
---

# Reading the project pack

Read in this order, every time:

1. **`knowledge/<your-agent-name>/`** — every file. Newest and most specific; it wins over everything below. Note "Knowledge folder: no documents yet" if it holds only the README.
2. **`docs/team/README.md`** — the index; then the files your question needs:
   - `context.md` — AIAA project, team roles, programs, pillars, governance, approved talking points (quote those word for word), theory base, research questions.
   - `varia-app.md` — what the app does now, its release gates, strategies, sample cases.
   - `varia-explainer-video.md` — Dr. Lee explaining VARIA in his own words.
   - `people.md` — roles and partners (public professional information only).
3. **`paper/paper_final.md`** — whenever research findings, numbers or claims matter. Cite section and table.
4. **`docs/team/decision-log.md`** — never contradict a decided item without saying so and why.
5. For technical questions, the repository itself: `CLAUDE.md`, `src/shared/`, `src/lib/`, `experiments/`.

## When sources disagree

Knowledge folder > decision log > `CLAUDE.md` and the code > `docs/team/` > the paper's illustrative defaults > your general knowledge. Say which source you followed. Example: the app's P2 gate is 0.90 (`docs/team/varia-app.md`), while the paper's illustrative pilot threshold is 0.70 (`paper/paper_final.md` §5, Table 6).

## In the web app

You have no tools there: the pack, your skills and your knowledge folder are already in your prompt. Treat them as read, cite them by path, and say "not verified" for anything that would need a live lookup.
