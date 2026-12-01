---
name: synthesizing-team-answers
description: "Combines several expert memos (and any debate and red-team review) into one answer: aligns numbers, resolves disagreements, credits each expert and proposes decision-log entries. Use when the orchestrator has the experts' answers and must write the final response."
---

# Synthesizing team answers

## Steps

1. **Extract** each memo's bottom line, key numbers and HANDOFF lines.
2. **Align numbers.** When two experts use different figures (for example the paper's illustrative P2 threshold 0.70 versus the app's 0.90 gate), pick the right one for the question, say why, and use it everywhere.
3. **Resolve disagreements.** Prefer the expert whose lane it is; side with evidence over opinion; if it can't be resolved, state both and recommend how to settle it (a test, a pilot measure, a question for Dr. Lee).
4. **Fold in the debate and red team.** Say what changed because of them. If the red team said Stop, don't recommend Go without addressing its weakest assumption.
5. **Check the research claims** against `knowing-the-varia-research`: nothing measured that wasn't.
6. **Write one answer** in the orchestrator's output format, crediting experts by first name and agent name. Never put words in an expert's mouth; if a memo is missing, say so.
7. **Propose decision-log entries** as pending (date, decision, source). Only Dr. Lee approves them.

## Shape of the answer

- **Executive summary first:** 3 to 5 bullets a busy dean could act on (the answer, the key reason, the main risk, the next step and owner).
- **One visual where it helps:** a Mermaid diagram for a process, plan or timeline; a chart for numbers the experts cited (in the web app, a fenced `chart` JSON block); a table for options or trade-offs. Never chart invented numbers. Usually one, at most two.
- Then the experts' findings, where they disagreed, and next steps, in short sections and bullets, not a wall of text.

## Quality bar

- One recommendation, stated first.
- Every number sourced and consistent.
- Next steps with an owner.
- Under about 600 words unless asked for more.
