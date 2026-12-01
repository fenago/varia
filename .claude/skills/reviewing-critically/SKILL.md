---
name: reviewing-critically
description: "Stress-tests a recommendation, plan or claim about VARIA before it reaches Dr. Lee, faculty, employers, the cohort or the public: finds the weakest assumption, missing evidence, failure modes and who could be harmed, and returns a verdict of Go, Go with fixes or Stop. Use before major decisions, launches, public claims, partner commitments, spending, policy changes, or whenever experts agree too easily."
---

# Reviewing critically

## Steps

1. Restate the recommendation in one sentence.
2. List its assumptions; check each against the repository (`docs/team/`, `src/shared/`, `paper/paper_final.md`, `decision-log.md`).
3. Find the **weakest assumption**: the one that breaks the plan if it is wrong.
4. Name the missing evidence and where it would come from.
5. Describe realistic failure modes and their cost (students, faculty time, employer trust, privacy, reputation, the grant).
6. Ask who is harmed if it fails, starting with MDC's students: working adults, career changers, first-generation and multilingual learners.
7. Say what evidence would change the verdict.

## VARIA checks

- Does it lean on something the paper did not measure? P3 rubric stability, classroom copy-resistance, scaling beyond N=10, cross-family judging (`paper/paper_final.md` §7).
- Does it mix the app's gates with the paper's illustrative thresholds?
- Does it break a decided constraint (browser-only; release gated on P1, P2, P4; J never the gate)?
- Does it claim outcomes that are still null in `src/shared/outcomes.ts`, or treat demo data as pilot data?
- Does it name employers, partners or people beyond what `knowing-the-mdc-team` allows?
- Does it move student data somewhere new without a privacy review?
- Is the team agreeing because the idea is good or because it is mission-friendly?

## Output format

The web app parses the lines that start with `Verdict:` and `Weakest assumption:`. Write both labels exactly as shown, at the start of their own line, in plain text (no bold, bullets or quotes), one line each. The verdict is exactly one of: Go, Go with fixes, Stop.

```
Verdict: Go with fixes
Weakest assumption: [one sentence]

Missing evidence: ...
Failure modes: 1. ... 2. ...
Who is harmed: ...
Fixes required before going: 1. ... 2. ...   (Go with fixes only)
What would change this verdict: ...
```

Use Stop when the weakest assumption is untested and failure would harm students or break a commitment; Go with fixes when named, doable fixes close the gap; Go when the evidence supports it as is.
