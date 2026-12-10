# VARIA

A working prototype of the VARIA assessment-variant workflow described in
`varia_paper_v1.pdf`: upload the assignment you already give, get one surface-different but
construct-equivalent version per student, and release the set only when it passes the paper's
four integrity checks.

## Run it

```
npm install
npm run dev          # http://localhost:5173
```

The app opens in **demo mode** with a seeded course, roster, blueprint and a finished run, so
every page works immediately.

## Use your own Claude key

On the deployed site nobody pastes a key: the site's keys live in Netlify environment variables
and are used only by the Edge Functions in `netlify/edge-functions/`.

| Netlify environment variable | Used for |
|---|---|
| `ANTHROPIC_API_KEY` | Live mode everywhere: extraction, generation, judging, the expert team (through `/api/anthropic`) |
| `GITHUB_TOKEN` | "Add knowledge" in the Agents tab (fine-grained, Contents read/write on the repo) |
| `DEEPGRAM_API_KEY` | Voice questions and spoken answers in the Agents tab |
| `KNOWLEDGE_UPLOAD_CODE` (optional) | Makes "Add knowledge" ask for a team code |

With `ANTHROPIC_API_KEY` set, the app is in **live mode**: the Import step really extracts a
blueprint, Generate really produces variants with Claude, and the judge really scores them.
Without it, every page runs in demo mode on recorded data. A visitor may still paste their own
Anthropic key in **Setup → API keys & models**; it stays in their browser and goes straight to
Anthropic. Locally, `npx vite` has no functions (demo mode or your own key); `netlify dev` runs them
with a `.env` file (never commit it).

Set a monthly spend limit for the site's key in the Anthropic Console: the proxy only accepts
requests from the site's own pages, but the site is public.

## Deploy on Netlify

The site is static files plus thin Netlify Edge Functions that hold the keys. There is no
database. Connect the repository and Netlify picks up `netlify.toml`:

- build command `npm run build`, publish directory `dist`
- every route redirected to `index.html` so deep links and refresh work
- the page shell is never cached; hashed asset files are cached permanently

Then set `ANTHROPIC_API_KEY` (and the optional keys above) under **Site configuration →
Environment variables** and redeploy. Without it, the site runs in demo mode.

Application state lives in the browser: the workspace, exams and skill maps in localStorage,
saved course-search results in IndexedDB. Use **Settings → Export workspace** to move work
between machines.

For what runs where, what data goes to Anthropic, the security controls, the standards VARIA
reads and writes, and what production needs, see **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Employers, students, and the evidence records

Beyond the instructor flow, the app carries an employer bridge:

- **Employer validation** (`/employer`): partners contribute real problem briefs that feed the
  scenario bank, validate a blueprint's rubric once through a self-contained review link
  (`/review`), sign off with a work email, and answer a five-question satisfaction survey. The
  three Axim employer outcomes (validated blueprints, adoption, satisfaction) are computed here.
- **Evidence records** (`/evidence/:variantId`): each graded task becomes a work sample with a
  stable learner ID (not the name), skills, an optional submission by consent, a SHA-256 hash and
  an ES256 signature, exportable as an Open Badges 3.0 credential and checkable at `/verify/:id`.
- **Portfolio** (`/portfolio`) and **talent view** (`/talent`): students choose which employers see
  which samples; employers read the work, endorse it against their own bar, and log interviews,
  offers, hires and ramp time where they happen.

What is demo-grade: the signing key is generated in the browser and labelled as such; records live
in the browser until a student shares them; students and employer reviewers are not authenticated.
A durable, college-held record store and a college signing key are the next structural steps.

## Research: paper and experiments

The benchmark research behind the app lives in this repository:

- **`paper/paper_final.md`** and **`paper/paper_final_V3.pdf`** — the current revision of the
  VARIA benchmark paper (supersedes `varia_paper_v1.pdf`), with per-model results, exact
  permutation tests with Holm correction, bootstrap CIs, threshold gating, and ranking
  sensitivity analyses. Figures are in `paper/charts/`, citations in `paper/references.bib`.
- **`experiments/`** — the full pilot code (generation, judging, metrics, merge, gap analysis),
  the blueprints, the pre-registered follow-up harness (`run_followup.py`), and the raw result
  JSONs in `experiments/outputs/`. Requires `OPENROUTER_API_KEY` for live runs; see
  `experiments/README.md`.
- **`experiments/demo_variants.py`** — a live cross-discipline demo: pick a stored blueprint, a
  named preset (pre-algebra, student-teaching reflection, nursing SBAR handoff, business
  cash-flow memo), or any one-line `--topic`, and it drafts the blueprint and generates
  surface-distinct, construct-equivalent variants with Claude Sonnet 5.5, printing the paper's
  quick diversity and difficulty-parity checks.

## Expert team (Agents tab)

34 AI experts work on VARIA with you: talk to **Marisol**, the orchestrator, and she brings in the right experts. They answer in parallel, debate each other, and Clarence stress-tests big decisions before Marisol writes one answer and a 15–30 second spoken summary. Or talk to any expert directly, including **Sofía** (the authority on the VARIA paper) and the **Dr. Lee Twin** (a labelled simulation of Dr. Lee's views).

- **Keys:** on the deployed site the team uses the site's keys (see above). Running locally without functions, paste your own Anthropic key (and optionally GitHub and Deepgram keys) in **Settings → API keys & models**; they stay in your browser.
- **The same team runs in Claude Code:** `@agent-orchestrator <question>`. Agents are in `.claude/agents/`, skills in `.claude/skills/`, each expert's documents in `knowledge/<agent>/`, the shared research pack in `docs/team/`.
- **Check the team:** `python3 scripts/validate_team.py`. **Test the tab without keys:** start `npx vite --port 5199`, then `npm run qa:agents`.

## Layout

See `CLAUDE.md` for the architecture, the page-by-page spec, the domain rules from the paper, and
the multi-agent build plan.
