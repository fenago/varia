---
name: authoring-skills
description: "Creates or improves a skill in .claude/skills/ following the Agent Skills best practices: valid frontmatter, third-person what-and-when descriptions, concise bodies under 500 lines, one-level references and tested behavior. Use when adding a capability to the VARIA team or fixing a skill that agents misuse or ignore."
---

# Authoring skills

Official guide: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices

## Structure

`.claude/skills/<name>/SKILL.md`, optional reference files beside it (one level deep, linked from SKILL.md; add a contents list to any reference file over 100 lines).

```yaml
---
name: gerund-or-noun-phrase      # ≤64 chars, lowercase letters, digits, hyphens; must not contain "anthropic" or "claude"; equals the folder name
description: "Third person. What it does AND when to use it, with the key terms a request would contain. ≤1,024 characters, no XML tags."
---
```

This team names skills in gerund form (`checking-construct-equivalence`, `writing-for-journals`). Keep that pattern.

## Writing the body

- **Concise:** the model is already smart. Add only what it wouldn't know: VARIA's specifics, numbers with sources, checklists, templates, examples, decision rules.
- **Right freedom:** high-level steps for judgment work; exact templates where consistency matters (memos, verdicts, ADRs).
- **One default** with an escape hatch, not a menu.
- **Consistent terms** (always "variant", "blueprint", "construct equivalence").
- **No undated time-sensitive claims;** date anything that changes.
- **Workflows** as numbered steps or a copyable checklist; add a validation loop for quality-critical work.
- Keep under 500 lines; split detail into reference files.

## Process

1. Write 3 evaluation questions first (`evaluating-agents`) and note how the agent fails without the skill.
2. Write the minimum that fixes those failures.
3. Add the skill to the agents that need it (frontmatter `skills:`) and to `docs/team/expert-roster.md`.
4. Run `python3 scripts/validate_team.py`; re-test; refine from observed behavior.

## Checklist

```
- [ ] name valid and equals folder; description third person, what + when, key terms
- [ ] body concise, project-specific, consistent terminology
- [ ] references one level deep
- [ ] used by at least one agent; listed in the roster
- [ ] validator passes; tested with real questions
```
