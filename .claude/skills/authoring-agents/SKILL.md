---
name: authoring-agents
description: "Creates or improves an expert agent file in .claude/agents/ following the Claude Code subagent format and this team's template, and wires it into the roster, knowledge folders, voices and validator. Use when the team needs a new expert or an agent is giving poor or off-lane answers."
---

# Authoring agents

Official format: https://code.claude.com/docs/en/sub-agents (check it when unsure; it changes).

## File: `.claude/agents/<name>.md`

Markdown with YAML frontmatter; the body is the system prompt. Only `name` and `description` are required; unknown fields are ignored.

```yaml
---
name: kebab-case-name            # unique, no ':'; matches the file name
description: "What it owns and when to use it, in one or two sentences."  # drives delegation; keep short (all descriptions share a startup budget)
model: sonnet                    # opus | sonnet | haiku | fable | full model ID | inherit
disallowedTools: Agent           # every expert except the orchestrator
color: green
skills:                          # full skill content is injected at startup (max 32)
  - reading-the-project-pack
  - citing-sources
  - writing-recommendation-memos
  - stating-assumptions-and-handoffs
  - <specialist skills>
---
```

Other supported fields, used only when needed: `tools` (allowlist), `effort`, `maxTurns`, `memory`, `mcpServers`, `hooks`, `permissionMode`, `isolation`.

## Body template (keep the headings: the web app parses some of them)

- `# Title`, then one paragraph: role on Dr. Lee's VARIA team + what it owns.
- `## Who you are` — `Your name is **Persona**.` then `- **Voice:** …`, `- **Working style:** …`, `- **Your lens:** …` (a persona, not real credentials). The app reads the name and the Voice and Working style lines.
- `## Focus areas`, `## Questions you always ask`, `## Deliverables`.
- `## How you work` — read `knowledge/<name>/` first, then the pack; use the named skills; HANDOFF lines; recommendation memo.
- `## Guardrails` — keep the common ones (no invented facts, dated research, privacy, public repo).

## Wiring checklist

```
- [ ] .claude/agents/<name>.md
- [ ] knowledge/<name>/README.md (copy another agent's and change the names)
- [ ] Row in docs/team/expert-roster.md: | Axx | `<name>` | **Persona — Title** | Domain | model | description |
      Domain must be one of: Leadership, Research & pedagogy, Teaching & faculty, Business & institution, Technical, Quality control & team
- [ ] Row in docs/team/agent-brains.md
- [ ] Default Deepgram voice in src/agents/voices.ts
- [ ] Route to it from routing-to-experts and the handoff table in stating-assumptions-and-handoffs
- [ ] python3 scripts/validate_team.py passes; npm run team rebuilds the app's team file
- [ ] Tested with evaluating-agents (3+ realistic questions)
```

## Improving an agent

Most problems are fixed by: a sharper `description` (wrong delegation), a missing skill (wrong method), or a knowledge document (missing facts). Change one thing, re-test, report the diff.
