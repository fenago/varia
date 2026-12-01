# Agent brains (models)

Agent files say `opus`, `sonnet` or `haiku`. In Claude Code these resolve to the current models; in the VARIA app's Agents tab they map to **Claude Opus 5.5** (`claude-opus-5-5`), **Claude Sonnet 5.5** (`claude-sonnet-5-5`) and **Claude Haiku 5.5** (`claude-haiku-5-5`). Opus runs at medium effort for judgment work, Sonnet at low effort for chat-speed answers.

Rule of thumb: use Opus where a wrong answer is expensive (synthesis, research claims, measurement, legal and policy, red-teaming, Dr. Lee's voice); Sonnet everywhere else.

| Agent | Persona | Model | Why |
|---|---|---|---|
| `orchestrator` | Marisol | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `dr-lee-twin` | Dr. Lee Twin | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `solutions-architect` | Rafael | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `meta-agent` | Imani | sonnet | Fast, specialist drafting and analysis |
| `varia-research-expert` | Sofía | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `authentic-assessment-scholar` | Celeste | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `psychometrician` | Anand | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `learning-scientist` | Noemí | sonnet | Fast, specialist drafting and analysis |
| `ai-in-education-specialist` | Theo | sonnet | Fast, specialist drafting and analysis |
| `dbr-methodologist` | Hollis | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `publication-lead` | Priya | sonnet | Fast, specialist drafting and analysis |
| `equity-udl-specialist` | Yesenia | sonnet | Fast, specialist drafting and analysis |
| `instructional-designer` | Lena | sonnet | Fast, specialist drafting and analysis |
| `faculty-development-lead` | Grace | sonnet | Fast, specialist drafting and analysis |
| `product-lead` | Andrés | sonnet | Fast, specialist drafting and analysis |
| `employer-partnerships-lead` | Marcus | sonnet | Fast, specialist drafting and analysis |
| `credentials-specialist` | Dana | sonnet | Fast, specialist drafting and analysis |
| `governance-policy-lead` | Victor | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `privacy-compliance-counsel` | Renée | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `grants-strategist` | Claudia | sonnet | Fast, specialist drafting and analysis |
| `cohort-replication-lead` | Kofi | sonnet | Fast, specialist drafting and analysis |
| `community-building-lead` | Isabela | sonnet | Fast, specialist drafting and analysis |
| `communications-lead` | Jordan | sonnet | Fast, specialist drafting and analysis |
| `llm-generation-engineer` | Kai | sonnet | Fast, specialist drafting and analysis |
| `ai-evaluation-engineer` | Mei | sonnet | Fast, specialist drafting and analysis |
| `lms-integration-engineer` | Omar | sonnet | Fast, specialist drafting and analysis |
| `learning-analytics-engineer` | Aaliyah | sonnet | Fast, specialist drafting and analysis |
| `security-privacy-engineer` | Rasheed | sonnet | Fast, specialist drafting and analysis |
| `ux-accessibility-designer` | Simone | sonnet | Fast, specialist drafting and analysis |
| `red-team-skeptic` | Clarence | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk |
| `stakeholder-panel` | The Panel | sonnet | Fast, specialist drafting and analysis |
| `operationalization-lead` | Esteban | opus | Judgment-heavy: synthesis, research claims, measurement, policy or risk (rollout and adoption claims to decision-makers must stay honest about the evidence) |
| `ui-designer` | Yuki | sonnet | Fast, specialist drafting and analysis |
| `ux-designer` | Amara | sonnet | Fast, specialist drafting and analysis |
| `getting-started-guide` | Paloma | opus | Judgment-heavy: the front door; turns vague ideas into exact, honest plans across roles |
| `pumariega-twin` | Madeline Pumariega (simulated) | sonnet | Perspective twin (off by default): fast, clearly labelled simulation |
| `delgado-twin` | Antonio Delgado (simulated) | sonnet | Perspective twin (off by default): fast, clearly labelled simulation |
| `crowley-gonsoulin-twin` | Amy Crowley-Gonsoulin (simulated) | sonnet | Perspective twin (off by default): fast, clearly labelled simulation |
| `schuemann-twin` | Mariah Schuemann (simulated) | sonnet | Perspective twin (off by default): fast, clearly labelled simulation |
| `berbick-twin` | Nadia Berbick (simulated) | sonnet | Perspective twin (off by default): fast, clearly labelled simulation |
| `mouli-twin` | Dipika Mouli (simulated) | sonnet | Perspective twin (off by default): fast, clearly labelled simulation |
| `gardner-twin` | Grace Gardner (simulated) | sonnet | Perspective twin (off by default): fast, clearly labelled simulation |
| `gordon-twin` | Elizabeth Gordon (simulated) | sonnet | Perspective twin (off by default): fast, clearly labelled simulation |
| `durand-twin` | Scott Durand (simulated) | sonnet | Perspective twin (off by default): fast, clearly labelled simulation |

Changing a model: edit the `model:` line in the agent file, update this table, run `python3 scripts/validate_team.py`.
