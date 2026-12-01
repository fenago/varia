---
name: integrating-with-canvas-lti
description: "Plans how VARIA connects to Canvas: LTI 1.3 core launches and LTI Advantage services (Deep Linking 2.0, Assignment and Grade Services, Names and Role Provisioning Services), Canvas developer keys, what MDC's Canvas administrators must approve, why a launch endpoint needs a server, and a phased plan that starts with export and import. Use for any Canvas, LMS, LTI, roster sync, grade passback or single sign-on question."
---

# Integrating with Canvas (LTI 1.3)

Today Canvas integration is a **non-goal** (`CLAUDE.md` Non-goals); the Import page's "Import from Canvas" button is disabled ("Not in this prototype"). The target state puts Canvas in front as the Assessment Engine (`docs/team/context.md`). Anything beyond file export/import needs a server, so it needs an ADR (`writing-decision-records`) before code.

Terms: **LTI** (Learning Tools Interoperability, 1EdTech standard), **platform** = Canvas, **tool** = VARIA, **OIDC** = OpenID Connect, **JWT** = signed JSON token, **JWKS** = published public keys. Specs and Canvas behaviour change: mark every external specific "verify current version".

## LTI 1.3 core launch (why it needs a server)

1. Canvas calls the tool's **login initiation URL** (OIDC third-party login).
2. Tool redirects back to Canvas's auth endpoint with `state` and `nonce`.
3. Canvas **POSTs an `id_token` JWT** to the tool's redirect (launch) URL.
4. Tool validates signature against Canvas's JWKS, issuer, audience (client ID), deployment ID, nonce and expiry, then shows the right page.

A static Netlify site cannot safely do steps 2–4: it must receive a form POST, keep state/nonce server-side, and hold the **tool's private key** (used for LTI Advantage service tokens and deep-linking responses). A private key in browser code is public. Minimum backend: login, launch, JWKS endpoint, a token client, and a small store mapping Canvas user and context to VARIA runs.

## LTI Advantage services

| Service | What VARIA would use it for | Replaces today |
|---|---|---|
| Deep Linking 2.0 | Instructor picks a released VARIA set while creating a Canvas assignment; tool returns a signed content item | Manually pasting task links |
| Assignment and Grade Services (AGS) | Create line items and post each student's rubric score back to the gradebook | Roster CSV export + manual gradebook entry |
| Names and Role Provisioning Services (NRPS) | Pull the course roster to assign one version per student | Roster CSV upload on Import |

Service calls use an OAuth 2 client-credentials token obtained with a JWT signed by the tool's private key, scoped per service (verify exact scope strings in Canvas docs).

## Per-student versions inside Canvas

At launch, map the LTI user (`sub`) to a variant the same way the Roster maps `studentIds` onto `v-01…` (`src/lib/store/orchestrator.ts`). Keep the student-to-version map in the backend store, not in the URL. Never send names or emails from NRPS to the model; generation needs none (see `securing-student-data`).

## What MDC's Canvas administrators must approve (verify each with MDC)

- [ ] Creating an **LTI developer key** (Canvas Admin → Developer Keys → + LTI Key; verify) with the tool's redirect URIs, login URL, JWKS URL and placements
- [ ] **Enabling** the key (keys are off until an admin turns them on; verify) and sharing its **client ID**
- [ ] **Scopes** for AGS and NRPS
- [ ] **Privacy level / PII claims** sent at launch (prefer the minimum: opaque user ID, role, context)
- [ ] **Placements** (for example assignment selection, link selection; verify names)
- [ ] **Deployment** at account or sub-account level, and a test course or beta instance first
- [ ] Institutional security review and data agreement for a vendor or college-hosted backend (handoff: `privacy-compliance-counsel`)

## Phased plan

1. **Export/import (now, no server).** "Download all versions" (one document per student + CSV map) and per-student `/task/:variantId#pkg=` links posted in Canvas; roster CSV in; grades out as CSV for the Canvas gradebook import (verify the gradebook CSV columns). Pairs with the manual pilot in the decision log.
2. **Low-touch import (no server).** Package versions in a Canvas-importable format if the LMS team supports it (verify, for example Common Cartridge or QTI for quizzes). Still no launches.
3. **LTI 1.3 tool (server, ADR required).** Launch + Deep Linking first, then AGS grade passback, then NRPS roster. Run in a test instance with one course before account-wide deployment.

## Output

For a Canvas question: the phase it belongs to, data that crosses the boundary (and why the minimum), admin approvals needed, backend components needed, and "verify" flags on every Canvas UI step or spec detail. Handoffs: `solutions-architect` (ADR), `security-privacy-engineer` (keys, threat model), `instructional-designer` (module layout).
