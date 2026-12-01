# Decision log

Decisions made for VARIA and the AIAA work. Newest first. The orchestrator proposes entries as "pending"; only Dr. Lee approves them.

| Date | Decision | Status | Source |
|---|---|---|---|
| 2026-12-01 | Visitors don't paste keys: the site's Anthropic, GitHub and Deepgram keys live in Netlify environment variables and are used through Netlify Edge Functions (`/api/anthropic`, `/api/knowledge`, `/api/speak`, `/api/transcribe`). Replaces "each user brings their own key"; a pasted key still works as an override. Every Claude call is streamed (Edge Functions must start responding within 40 s). | Decided (Dr. Lee) | `CLAUDE.md`, `netlify/edge-functions/` |
| 2026-12-01 | Add an expert team (31 agents) and an Agents tab to VARIA, following the browser-only architecture: Claude, GitHub (Add knowledge) and Deepgram (voice) keys are pasted by each user in Settings. | Decided | Dr. Lee, this build |
| 2026 (app build) | VARIA runs entirely in the browser: no server, no database, no serverless functions; each user brings their own Anthropic key. | Superseded 2026-12-01 (site keys via Edge Functions) | `CLAUDE.md` |
| 2026 (app build) | Release is gated on P1, P2 and P4 individually; P3 is an advisory proxy; the joint score J is never the gate. | Decided | `CLAUDE.md` |
| 2026 (app build) | Strategy follows the threat profile: structured chain-of-thought for high-stakes, dimension-preserving for copy-at-scale. | Decided | `CLAUDE.md`, paper §6 |
| 2026-05 | Phase 1 runs the pedagogical model on the existing LMS and faculty time before investing in tooling; next steps are the first employer co-design session and a manual pilot in a live course. | Decided | `docs/team/context.md` |
| 2026-05 | Governance v1.1: three core bodies and two subgroups described by role, a single-column decision matrix, five policy guardrails (AI tool approval, integrity, data retention, IP, equity). | Decided | `docs/team/context.md` |

## Pending

(none yet)
