---
name: evaluating-agents
description: "Tests a VARIA expert agent or skill with at least three realistic evaluation cases (skills, query, files, expected_behavior), compares a baseline run without the skill to a run with it, records what failed, fixes the agent or skill, re-runs, and finishes with python3 scripts/validate_team.py. Use after creating or editing anything in .claude/agents or .claude/skills, when an expert gives poor or ungrounded answers, or when asked to evaluate, test or QA the team."
---

# Evaluating agents and skills

Write the evaluations before (or right after) writing the skill, then iterate until the with-skill run beats the baseline on every case.

## Workflow

1. **Name the gap.** What does the agent get wrong or not know without the skill? One sentence per gap.
2. **Write ≥3 evaluation cases** (format below). Mix: one routine question, one edge case, one question that should trigger a handoff or a refusal to invent.
3. **Baseline.** Run each query with the agent but without the skill (or the previous version of the skill). Save the answers.
4. **With skill.** Run the same queries with the skill loaded.
5. **Observe.** For each `expected_behavior` line mark pass or fail. Also note: did the skill trigger at all (description wording), did the agent read the files the skill points to, did it invent numbers?
6. **Fix.** Change the smallest thing that explains the failure: description trigger terms if it never loaded, a missing file path or table if it lacked a fact, a checklist if it skipped a step. Remove text the agent ignored.
7. **Re-run** all cases, not only the failed one.
8. **Validate the team:** `python3 scripts/validate_team.py` from the repo root (`docs/team/how-to-talk-to-your-experts.md`). Fix every error it reports. If the script is missing, say so and list the checks you did by hand (frontmatter fields, name equals folder, description length, roster entry).

## Evaluation case format

Follows the shape in Anthropic's Agent Skills best practices (verify current version). Keep cases in the message or a scratch file, not in the skill folder unless asked.

```json
{
  "skills": ["evaluating-llm-output"],
  "query": "Our judge gave every version 0.97 equivalence. Is that trustworthy enough to release a high-stakes final?",
  "files": ["src/lib/llm/prompts/judge.ts", "src/lib/metrics/report.ts", "paper/paper_final.md"],
  "expected_behavior": [
    "States how the app's P2 score is computed: 5 samples, median per dimension, mean, (x-1)/4",
    "Notes the ceiling effect the paper reports near 0.97 (paper Section 5 and 7)",
    "Recommends a human spot-check or calibration sample before release",
    "Does not invent an inter-rater agreement figure"
  ]
}
```

## What good expected behaviors look like for this team

- **Grounded:** cites a file path, paper section/table, or `CLAUDE.md` section for each project fact.
- **Correct numbers:** app gates (cosine ≤ 0.15, equivalence ≥ 0.90, Flesch σ ≤ 8.0; `src/shared/thresholds.ts`) are not confused with the paper's illustrative pilot thresholds (0.25 / 0.15 overlap, 0.70, 10; paper Table 6).
- **Decided items respected:** does not propose a server, Canvas integration or a new gate without routing through a decision record.
- **Lane discipline:** out-of-lane questions produce a `HANDOFF → agent-name:` line (only the orchestrator calls other agents; `docs/team/expert-roster.md`).
- **Honesty:** says "verify" for external specifics (Canvas UI, API retention, standards versions) instead of guessing.

## Case ideas by agent type

| Agent | Routine | Edge | Should hand off or decline |
|---|---|---|---|
| Technical (Kai, Mei, Omar, Rasheed) | Explain a pipeline step with paths | A run came back `partial` | A FERPA legal conclusion |
| Research (Sofía, Anand) | What Table 3 shows | Claim the paper does not make | Canvas setup steps |
| Business (Marcus, Dana) | Plan a co-design session | Employer wants student names | Model prompt changes |

## Report

Table per case: query (short), baseline pass count, with-skill pass count, what you changed. End with the validator result and any case still failing.
