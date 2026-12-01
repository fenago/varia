---
name: securing-student-data
description: "Protects student data and secrets in VARIA's browser-only app: what reaches the model and how to minimise and de-identify it, risks of keys held in localStorage (XSS, shared computers), the GitHub and Deepgram tokens pasted in Settings, data in share links and workspace exports, model-provider retention, access and audit, and a threat-model template. Use for any feature that sends, stores or shares student data or keys, security reviews, vendor questions, or incident planning."
---

# Securing student data

General security guidance, not legal advice. For FERPA and Florida public-records conclusions hand off to `privacy-compliance-counsel`.

## Where student data lives today

| Data | Where | Notes |
|---|---|---|
| Roster names, emails | `Workspace` in `localStorage["varia.workspace.v1"]` | Any person or script with access to this browser profile can read it |
| Submissions, grades, appeals | same | Workspace export JSON from Settings contains all of it: treat files as student records |
| Anthropic key | `varia.settings` in `localStorage` (remember ticked) or `sessionStorage` | `src/lib/store/settings.ts` |
| GitHub token, Deepgram key | pasted in Settings for the Agents tab | `src/agents/keys.ts`: localStorage when "remember" is ticked, sessionStorage otherwise; sent only to api.github.com and api.deepgram.com |
| Task, review and share packages | URL fragment (`#pkg=`, `#result=`, `#share=`) | Not sent to Netlify, but kept in browser history and wherever the link is pasted |
| Evidence records | workspace; SHA-256 over canonical content | `src/lib/store/employer.ts` |

## What reaches Anthropic

- **Extraction:** assignment materials and file names. Roster CSV rows are parsed into the roster and **not** added to the prompt text (`src/lib/ingest/index.ts`); the roster file name and count are listed.
- **Generation and judging:** blueprint, versions, prior versions. No student identity.
- **AI pre-scoring:** the version, its model answer and the **student's submission text** (`src/lib/llm/prompts/prescore.ts`). No name field is sent, but submissions often contain names, IDs or personal stories.

## Minimisation and de-identification rules

1. Send the minimum the task needs; never send roster rows, emails or student IDs to a model.
2. Before pre-scoring, strip names, student numbers, emails and phone numbers from submission text, or warn the instructor that they will be sent.
3. Use pseudonymous IDs (`learnerIdFor`) in anything leaving the instructor's view; review packages already strip student ids (`CLAUDE.md` employer rules).
4. Do not put student identifiers in URLs; fragments end up in history and chat logs.
5. Retention: confirm the **current Anthropic API retention policy and zero-data-retention availability** for MDC's account (verify current version; do not quote a number from memory). Note `src/shared/models.ts`: Fable models require 30-day data retention on the Anthropic org.

## Browser-held keys

- `localStorage` is readable by any script running on the origin: one XSS bug or compromised dependency exposes the key and the whole workspace. `sessionStorage` narrows the window, not the exposure.
- `netlify.toml` sets `X-Frame-Options`, `nosniff` and `Referrer-Policy` but **no Content-Security-Policy**. Propose a CSP that allows scripts from self only and connections to `api.anthropic.com`, `api.github.com` and `api.deepgram.com`, frames from `player.mux.com` (the Home video), plus Google Fonts for styles.
- Never render model output or uploaded text as raw HTML.
- Advise users: untick "Remember on this device" on shared or lab computers; use a dedicated Anthropic key with a spend limit (verify Console options); "Forget key" when done; rotate after any suspected exposure.
- **GitHub token** (Add knowledge commits to `knowledge/<agent>/`): fine-grained, single repository, contents read/write only, short expiry (verify GitHub options). **Deepgram key**: least-privilege, project-scoped key with a usage limit if available (verify).

## Access and audit

- No authentication today: whoever holds the browser holds the data. Any multi-user or institutional deployment needs sign-in (via Canvas launch or MDC single sign-on) and an ADR.
- The app already audits threshold changes, "Send to reviewer" and over-threshold releases with a reason (Console audit trail). Extend the same pattern to exports, key changes and record revocation.
- Workspace exports and downloaded version bundles: store only in MDC-approved storage; delete after the term per the retention guardrail (`docs/team/context.md`, five guardrails).

## Threat-model template

| Asset | Attacker | Attack | Impact | Current control | Proposed control | Owner |
|---|---|---|---|---|---|---|
| Anthropic key | malicious script | XSS reads `localStorage` | cost abuse, data access | none beyond no third-party scripts | CSP, session storage default, spend limit | |
| Submissions | model provider | retention, training use | privacy breach | (verify agreement) | de-identify before pre-score | |
| Workspace export | lost laptop / shared drive | file copied | full roster exposure | none | guidance + retention rule | |

Rank rows by likelihood × impact, top three first.

## Checklist for a new feature

- [ ] Data inventory: what student data, where stored, who can see it
- [ ] What is sent to which external service, and why that is the minimum
- [ ] No identifiers in prompts or URLs
- [ ] Key and token scopes minimal
- [ ] Retention and deletion defined
- [ ] Threat-model rows added; privacy handoff if a new vendor or data use
