# How to talk to your experts

## In the VARIA app (Agents tab)

1. Open **Setup → API key & models** and paste your Anthropic key (required). Optional: a GitHub token (to add knowledge) and a Deepgram key (voice).
2. Open **Expert team → Agents**.
3. **Ask Marisol (the whole team):** she picks the experts, they answer in parallel, debate each other, Clarence stress-tests big decisions, and Marisol writes one answer. **Live view** shows it as a room you can watch; **Chat view** shows a simple thread. Under every answer, **Marisol's summary** reads a 15–30 second version aloud.
4. **Talk to one expert:** pick anyone in the list. Each answers in their own voice from their skills, their knowledge folder, the research pack and the paper.
5. **Teach an expert:** on any expert, use **Add knowledge** to save a note or a text file into `knowledge/<agent>/` on GitHub. The expert uses it after the site redeploys.

## In Claude Code (in this repository)

- Whole team: `@agent-orchestrator <question>` or `claude --agent orchestrator`.
- One expert: `@agent-varia-research-expert <question>`, `@agent-dr-lee-twin <question>`, and so on.
- Grow or fix the team: ask `@agent-meta-agent`, then run `python3 scripts/validate_team.py`.

## Good questions

- "Plan the first employer co-design session for the ML lending fairness audit: agenda, who to invite, what we need them to sign off."
- "What exactly did the VARIA paper find about few-shot prompting, and what does it mean for a high-stakes final?"
- "Draft the IRB-ready methods for the spring pilot, including the equity analysis."
- "What would Dr. Lee say to a dean who thinks different versions of a test can't be fair?"
- "Write the 2-minute version of VARIA for an employer breakfast."
