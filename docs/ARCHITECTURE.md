# VARIA architecture and integration specification

Version 1.0 · December 2026 · Miami Dade College, Axim Collaborative "Dynamic Assessments in the Age of AI" cohort

VARIA is a static web application with a thin server layer that holds API keys. It has no database:
each person's work lives in their own browser until they export or share it. This document is the
technical integration document for the December 2026 v1 prototype milestone. It describes what runs
where, what data goes where, which standards VARIA reads and writes, and what must change before a
production pilot.

Live site: <https://varia.cloud> · Code: <https://github.com/fenago/varia>

## 1. System overview

```mermaid
flowchart LR
  subgraph Browser["User's browser"]
    UI["React app<br/>(instructor, oversight, employer, student, /axim, /exams)"]
    LS[("localStorage<br/>workspace, exams, skill maps")]
    IDB[("IndexedDB<br/>saved course-search results")]
    WC["WebCrypto<br/>ES256 signing and SHA-256"]
    UI --- LS
    UI --- IDB
    UI --- WC
  end
  subgraph Netlify["Netlify (static hosting + Edge Functions)"]
    STATIC["Static bundle<br/>(HTML, JS, CSS, samples)"]
    P1["/api/anthropic<br/>Claude proxy"]
    P2["/api/status"]
    P3["/api/knowledge<br/>(expert team)"]
    P4["/api/speak · /api/transcribe<br/>(voice)"]
  end
  ANTH["Anthropic API<br/>Claude Opus 5.5 / Sonnet 5.5"]
  WEB["College websites (.edu)<br/>and Florida SCNS"]
  GH["GitHub repository"]
  DG["Deepgram"]
  UI -->|page load| STATIC
  UI -->|prompts| P1 --> ANTH
  ANTH -->|server-side web search and fetch| WEB
  UI --> P2
  UI --> P3 --> GH
  UI --> P4 --> DG
```

- **Front end:** React 18, TypeScript and Vite, served as static files. Every route is a real URL.
- **Server layer:** six Netlify Edge Functions (`netlify/edge-functions/`). They hold the site's keys
  and forward requests. They store nothing.
- **AI:** Anthropic's Claude, reached through `/api/anthropic` with the official Anthropic SDK.
- **State:** in the browser (localStorage and IndexedDB). There is no application database.

## 2. Components

| Area | Routes | What it does | Main code |
|---|---|---|---|
| Instructor journey | `/import` → `/blueprint` → `/generate` → `/report` → `/roster` → `/grade` | Reads an existing assignment into a blueprint (competency, analytic rubric, model answer), generates one version per student, runs the four integrity checks, releases, grades | `src/ui/pages/`, `src/lib/llm/`, `src/lib/metrics/`, `src/lib/release/` |
| Exam versions | `/exams` | Fair versions of an existing exam, exported to Canvas | `src/exams/` |
| Oversight | `/console`, `/surface`, `/outcomes`, `/programs` | Compliance console, thresholds, audit trail, grant outcome measures | `src/ui/pages/Console.tsx`, `src/shared/thresholds.ts` |
| Employer bridge | `/employer`, `/review`, `/talent` | Employer problem briefs, one-time rubric validation by link, satisfaction survey, endorsements and hiring outcomes | `src/lib/store/employer.ts`, `src/lib/share/` |
| Evidence records | `/evidence`, `/verify`, `/credential`, `/share`, `/portfolio` | Signed work samples, exported as Open Badges 3.0, verifiable by anyone | `src/lib/badges/` |
| Skills to courses | `/jobs`, `/axim/skills`, `/axim/courses`, `/axim/insights` | Extracts skills from a job posting (LearnGraph method), maps them to a college's courses, and derives course order, gap reports, cross-college equivalents, assessment plans, advising, and RSD and CASE exports | `src/lib/learngraph/`, `src/lib/jobs/` |
| Research instrument | `/survey` | The effectiveness survey modules, and links to them at the moment each audience should answer | `src/lib/survey/`, `src/ui/pages/Survey.tsx` |
| Expert team | `/agents` | AI expert panel for the project team | `src/agents/` |

### Integrity checks

Every version set passes four checks before release. P1, P2 and P4 gate release; P3 is advisory.
Gate values are versioned in `src/shared/thresholds.ts`, and editing them never re-scores a released
set.

| Check | Measures | Gate |
|---|---|---|
| P1 Surface diversity | TF-IDF cosine, 4-gram overlap, most-similar pair | cosine ≤ 0.15, overlap ≤ 0.35, pair ≤ 0.5 |
| P2 Construct equivalence | Claude judge, 5 samples, median | ≥ 0.90 |
| P3 Rubric stability | Proxy: spread of reading ease across model answers | advisory |
| P4 Difficulty parity | Spread of Flesch reading ease across versions | ≤ 8.0 |

Releasing a set that fails requires a written reason, which is recorded in the audit trail.

## 3. Data: where it lives and where it goes

| Data | Stored where | Leaves the browser? |
|---|---|---|
| Workspace: courses, blueprints, runs, grades, employer validations, evidence records, audit trail | localStorage `varia.workspace.v1` | Only by export (JSON) or a share link the user creates |
| Exams and versions | localStorage `varia.exams` | Only by download |
| Skill maps | localStorage `varia.learngraph.v1` | Only by download |
| Saved course-search results (per college and skill, 120-day expiry) | IndexedDB `varia-courses` | No |
| Survey responses | The college's survey platform | Collected there, linked only by a VARIA ID |
| Assignment text, rubrics, job postings, exam questions, and submissions sent for AI grading | Not stored by VARIA's server | Yes: through `/api/anthropic` to Anthropic for processing |
| Signing key (demo) | Workspace | No |

**What the proxy forwards to Anthropic.** Prompt text only. The proxy stores nothing and logs
nothing beyond Netlify's standard request logs. Under Anthropic's commercial terms, API inputs are
not used to train models. Student names should not be sent: evidence records use a learner ID
(`L-` + 12 hex characters of a SHA-256 hash), not a name.

**Institutional review.** Before a pilot with student data, MDC IT and the privacy office should
review (a) sending student submissions to the Anthropic API for AI-assisted grading, and (b) where
evidence records will be stored once they leave the browser. See section 7.

## 4. Security controls

- **Keys stay on the server.** `ANTHROPIC_API_KEY`, `GITHUB_TOKEN` and `DEEPGRAM_API_KEY` are Netlify
  environment variables, used only by the Edge Functions. `/api/status` reports which exist, never
  their values.
- **Same-origin only.** The proxies reject requests that do not come from the site's own pages.
- **Model allowlist.** Only listed Claude models are accepted; `max_tokens` is capped at 32,000 and
  request bodies at 4 MB.
- **Tools locked down.** Requests may carry tools only for course search: Anthropic's server-side web
  search and web fetch, limited to college (`.edu`) sites and Florida's course numbering site, at most
  8 uses, called directly. No code execution, MCP, computer use or client tools. Anything else is
  rejected before it reaches Anthropic (`netlify/shared/proxyRules.ts`, tested in
  `src/lib/llm/proxyRules.test.ts`).
- **Spend limit.** Set a monthly limit on the site's key in the Anthropic Console, because the site
  is public.
- **Headers.** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a strict referrer policy,
  and `no-store` on every `/api/*` response.
- **Signed evidence.** Each evidence record carries a SHA-256 hash and an ES256 (ECDSA P-256)
  signature as a compact JWS, checked by `/verify`.

## 5. Standards and integration points

| Standard or format | Direction | Where | Purpose |
|---|---|---|---|
| Canvas Common Cartridge (IMSCC 1.1, Canvas-flavoured) | Export | `/canvas` | One assignment with its rubric and settings, imported through Canvas course import |
| QTI 1.2 (Canvas) | Export | `/exams` | Exam versions for Classic or New Quizzes |
| Canvas quiz export (.zip), Word, PDF, text | Import | `/exams`, `/import` | Read an existing exam or assignment |
| Open Badges 3.0 (W3C Verifiable Credential) | Export | `/evidence`, `/credential` | Portable, verifiable work samples |
| Rich Skill Descriptors (Open Skills Network, OSMT-compatible) | Export | `/axim/insights` | Skills as open, shareable records |
| 1EdTech CASE 1.0 (CFPackage) | Export | `/axim/insights` | Skills, courses, prerequisites and alignments |
| LearnGraph skill map (JSON) | Import and export | `/axim/skills` | Skill maps that move between tools |
| CSV | Import and export | Roster, integrity report, gap report | Rosters in; reports out |
| JSON workspace and review packages | Import and export | `/settings`, `/employer`, `/review` | Move work between machines; employer review without an account |

**Not yet built:** LTI 1.3 launch, the Canvas REST API (grades flowing back), and Open edX export.

## 6. Deployment

1. Connect the repository to Netlify. `netlify.toml` sets the build command (`npm run build`), the
   publish folder (`dist`), the redirects and the cache headers.
2. In Netlify, set the environment variables: `ANTHROPIC_API_KEY` (required for live mode);
   optionally `GITHUB_TOKEN`, `DEEPGRAM_API_KEY` and `KNOWLEDGE_UPLOAD_CODE`.
3. Deploy. Without `ANTHROPIC_API_KEY`, the site runs in demo mode on recorded data.

The page shell is never cached and the asset files are cached permanently with hashed names. If a
visitor has an old page open during a deploy, the app reloads itself once instead of showing a blank
page.

An institution can run its own copy: the same repository, its own Netlify site, its own key. Nothing
else needs hosting.

## 7. Demo-grade today, and what production needs

| Area | Today | Needed for a production pilot | Owner |
|---|---|---|---|
| Records | In each browser; shared by link or file | A college-held record store for employer validations, evidence records and outcome events | Decision: MDC IT |
| Signing key | Generated in the browser, labelled "demo key" | A college-held key and a public verify endpoint | Decision: MDC IT |
| Identity | Employer reviewers give a work email; students use a share page | Single sign-on for faculty and students | MDC IT |
| LMS | Export files imported into Canvas by hand | LTI 1.3 launch and grade return, or the Canvas API | Pilot cycle |
| Open edX | Not supported | Export for Open edX partners | Cohort request |
| AI-assisted grading | Not checked against human graders | Agreement study before any grade relies on it | Research team |
| Rubric stability (P3) | Proxy measure | The pre-registered protocol | Research team |
| Privacy review | Not yet done | Review of student data sent to the Anthropic API | MDC privacy office |

## 8. Tests

- `npm test`: unit tests for the metrics, integrity checks, proxy rules, exports, signing and the
  skills-to-courses analysis.
- `npm run typecheck`: the TypeScript compiler over the whole app.
- `scripts/qa-*.mjs`: browser tests run against a local server with Playwright.
