---
name: governing-ai-in-assessment
description: "Designs and applies governance for AI in assessment at MDC using Governance v1.1: three core bodies and two subgroups described by role, a single-column decision matrix, five policy guardrails, decision rights, review cycles and alignment with SACSCOC accreditation. Use for policy drafts, who-decides questions, approval workflows, AI tool or model approval, release-over-threshold rules, guardrail reviews, or accreditation evidence."
---

# Governing AI in assessment

Decided (`docs/team/context.md`, `decision-log.md`, 2026-05): Governance v1.1 has three core bodies and two subgroups, described by role rather than named individuals; a single-column decision matrix; five policy guardrails: AI tool approval, integrity, data retention, IP, equity.

## Bodies (by role)

| Body | Role |
|---|---|
| Steering Committee | Direction, policy approval, resources (proposed scope) |
| Design Team | Builds blueprints and rubrics with employers; turns employer feedback into the next blueprint version (`context.md` walkthrough) |
| Equity Council | Reviews disaggregated results (RQ4) and owns the equity guardrail (proposed scope) |
| Two subgroups | Not named in the repository. Propose names and scope, labelled "proposed". |

Never put individuals' names in governance documents.

## Single-column decision matrix

One accountable body per decision; consultation lives in the policy text, not in extra columns. Every row is a proposal until recorded in `decision-log.md`.

| Decision | Decides |
|---|---|
| Approve an AI model or tool for assessment use | [body] |
| Set or change release thresholds for P1, P2, P4 | [body; the app says the assessment office owns thresholds] |
| Approve a release over threshold | [role] (VARIA requires a written reason and audits it) |
| Approve a blueprint version for use | [body] |
| Share student evidence with employers | Student (opt-in), within policy set by [body] |

## Guardrails and how VARIA supports them

- **AI tool approval:** generator and judge models are set in `src/shared/models.ts`; any model change means re-running the integrity checks.
- **Integrity:** release gated on P1, P2 and P4 individually; P3 advisory; overrides need a written reason and are audited in `/console`; threshold changes are versioned and never silently re-clear released work.
- **Data retention:** browser-only; workspace in localStorage; records leave only when a student shares them; a durable college-held store is an open decision.
- **IP:** student work, employer scenarios and blueprint licensing (`packaging-for-replication`).
- **Equity:** P4 difficulty parity; appeals decided on reading-ease numbers; AI-suggested grades never count toward credentials; disaggregated review.

## Accreditation alignment

SACSCOC (Southern Association of Colleges and Schools Commission on Colleges) Principles of Accreditation: verify the current edition and standard numbers at sacscoc.org. Areas usually relevant: institutional effectiveness and assessment of student learning outcomes, faculty responsibility for curriculum and academic quality, and substantive-change policy if delivery changes. Check for any current SACSCOC statement on AI. Say VARIA "provides evidence for" a standard, never that it makes MDC compliant.

## Review cycles

- **Each release:** integrity report filed; overrides reviewed.
- **Each term:** Design Team reviews blueprints and employer feedback; Equity Council reviews disaggregated results.
- **Yearly:** Steering Committee reviews guardrails, thresholds and approved models.
- **On trigger:** model change, incident, law or standard change, repeated overrides.

## Policy entry template

```
Policy: [title]   Guardrail: [one of five]
Rule: [one or two sentences]
Decides: [one body]   Consulted: [roles]
Evidence and log: [where it is recorded]
Review: [cycle or trigger]
Status: proposed | decided ([decision-log date])
```

Legal and privacy questions: `navigating-ferpa-and-privacy`. Course-level AI rules: `setting-ai-use-policy`.
