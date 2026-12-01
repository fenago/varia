---
name: architecting-varia
description: "Explains VARIA's architecture as built (browser-only static site, user-held Anthropic key, one localStorage workspace, demo vs live mode) and the target three layers (Assessment Engine via Canvas LTI 1.3, AI Services, Data Pipeline), with build-vs-buy rules, phasing and when a small backend is justified. Use for architecture questions, tech-stack or hosting choices, Canvas or server proposals, scaling, or any change that would touch the browser-only decision."
---

# Architecting VARIA

## As built (decided, do not relitigate without a decision record)

Source: `CLAUDE.md` "Architecture (decided)", `docs/team/decision-log.md`.

| Concern | How it works today | Where |
|---|---|---|
| Hosting | Static React 18 + TypeScript + Vite 6 site on Netlify; `netlify.toml` + `public/_redirects` route every path to `index.html` | repo root |
| Server | None: no server, no database, no serverless function | `CLAUDE.md` |
| Model calls | `@anthropic-ai/sdk` in the browser, `dangerouslyAllowBrowser: true`, `maxRetries: 0` (retry lives in `withRetry`) | `src/lib/llm/client.ts`, `errors.ts` |
| Key | Pasted on `/settings`; `localStorage` if "Remember on this device", else `sessionStorage`, under `varia.settings`. Never from `import.meta.env`, never bundled | `src/lib/store/settings.ts` |
| Mode | No key → demo mode (recorded fixtures in `src/lib/store/fixtures/`); key → live mode | `src/lib/llm/index.ts`, `src/lib/store/demoProvider.ts` |
| State | One `Workspace` in `localStorage["varia.workspace.v1"]` via zustand `persist`; export/import JSON from Settings | `src/lib/store/workspace.ts` |
| Sharing | Self-contained links in the URL fragment (`#pkg=`, `#result=`, `#share=`); nothing uploaded | `src/lib/share/` |
| Metrics, parsing | TypeScript in the browser (docx via mammoth, pdf via pdfjs-dist, csv via papaparse) | `src/lib/metrics/`, `src/lib/ingest/` |
| Agents tab | Claude, GitHub (Add knowledge) and Deepgram (voice) called from the browser with keys pasted in Settings | `docs/team/varia-app.md` |

Why browser-only: the key must never touch a server we run, and Netlify Functions time out before a long run (many variants × 5 judge samples) finishes (`CLAUDE.md`). `CLAUDE.md` "Non-goals" lists Canvas/LMS integration, authentication, multi-tenant institutions and any server component.

## Target state: three layers

Source: `docs/team/context.md` "Technology framework". Status there: aspirational, no tech selected, build incrementally.

| Layer | Contents | Today's nearest piece |
|---|---|---|
| Assessment Engine | Canvas as the front door via LTI 1.3 (launch, deep linking, grades, rosters) | Import, Roster, `/task/:variantId#pkg=` links, CSV export |
| AI Services | Variation generator, adaptive feedback engine, process log analyzer, rubric engine | `src/lib/llm/`, `src/lib/store/orchestrator.ts`, AI pre-scoring (`prompts/prescore.ts`) |
| Data Pipeline | Competency growth map, equity analytics, employer reporting module | Console, Employer, Outcomes pages; evidence records (`src/lib/store/employer.ts`) |

## Phasing (default plan)

1. **Phase 1, manual pilot.** Pedagogical model on the existing LMS and faculty time (decision log, 2026-05). VARIA is used as-is; versions reach Canvas by "Download all versions" or per-student task links; grades go back by CSV.
2. **Phase 2, file-based bridges.** Canvas-importable exports (verify formats with the LMS team), roster CSV import, research export. Still no server.
3. **Phase 3, integrated.** LTI 1.3 tool, durable record store for verifiable credentials and analytics. Requires a server, so requires a decision record first.

## Build vs. buy

- Buy or reuse for plumbing: LMS (Canvas), identity (MDC single sign-on via Canvas launch), hosting, credential wallets (Open Badges 3.0 importers).
- Build what differentiates: blueprint extraction, the four-strategy generator, the integrity gate, evidence records.
- Prefer configuration of what MDC already runs over new vendors; every new vendor that sees student data needs a data agreement (hand off to `privacy-compliance-counsel`).

## When a small backend is justified

A server is justified only when a requirement cannot be met in the browser. Known cases:

- **LTI 1.3 launch**: the platform POSTs a signed id_token to a tool endpoint; the tool must validate it against platform keys and hold its own private key for LTI Advantage service calls. A static site cannot do this safely (see `integrating-with-canvas-lti`).
- **Durable public records**: verify pages and rich link previews for credentials need a store that outlives one browser (`CLAUDE.md` wave 8 note).
- **Institution-wide analytics**: aggregating across instructors needs shared storage with access control.
- Not a reason: "it would be cleaner". Long runs, metrics and key handling already work client-side.

Keep the backend minimal: launch/token validation and a record store, no model calls server-side unless the institution supplies its own key under an agreement (the user-held key stays in the browser otherwise).

## How to propose a change to the decided architecture

1. Write an ADR with `writing-decision-records`: status **Proposed**, options must include "stay browser-only with a manual bridge".
2. Name what breaks in `CLAUDE.md` (Architecture, Non-goals) and which waves it touches.
3. Add a "pending" row to `docs/team/decision-log.md`; only Dr. Lee moves it to Decided.
4. Hand off: security review (`security-privacy-engineer`), privacy (`privacy-compliance-counsel`), Canvas approvals (`lms-integration-engineer`), risk entry (`managing-risks`).

## Output

A short memo: current state with file paths, the proposed change, options compared (cost, data exposure, effort, reversibility), recommendation, phase it belongs to, and the ADR draft if the browser-only rule is affected.
