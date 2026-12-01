---
name: telling-the-varia-story
description: "Writes VARIA messages for each audience (students, instructors, institutions, employers, cohort partners, funders, the public) using the approved talking points word for word where they apply, Dr. Lee's explainer-video framing (the driving-test analogy, fairness was never sameness), and strict claim discipline. Use for talks, articles, demos, briefs, emails, social posts, web copy, pitches or any public description of VARIA, the AIAA framework or the paper."
---

# Telling the VARIA story

## Sources, in this order

1. **Approved talking points**, `docs/team/context.md` → "Public-facing talking points": What's driving this; How it connects to public/private partnerships; Where we are right now; What the new assessments look like. Use them **word for word**. Do not edit approved text; if a point looks outdated (the cohort list), flag it to Dr. Lee instead.
2. **Dr. Lee's video**, `docs/team/varia-explainer-video.md`: his framing and voice.
3. **Audience copy**, `src/shared/audiences.ts`; positioning, `src/shared/about.ts` (FIT, GAPS).

## Lines to quote exactly

- "An employer brings a real problem, every student gets their own version of that problem, and math proves every version is fair."
- Driving test: "Every driver gets a different route through town. But the examiner holds the same checklist … Different streets, same skills, same checklist, same difficulty."
- "Fairness was never sameness. It's the same standard on different ground."
- "We're not grading the final answer. We're grading the thinking. And the rubric was built with employers, so what earns the grade is the same thing that earns the job." (approved)
- Call to action: "Pick one problem your team is stuck on and write down the one skill it really tests. That's a blueprint."

## By audience

| Audience | Lead with (`audiences.ts` promise) | Proof to show | Ask |
|---|---|---|---|
| Students | "Your work counts, and it travels." | `/evidence`, `/portfolio` | Do the work; choose what to share |
| Instructors | "Keep your assignment. Lose the proctoring." | `/report` | Load one assignment (about 15 minutes the first time) |
| Institutions | "Integrity you can audit, without surveillance." | `/console` | Set a one-page threshold policy |
| Employers | "Hire from work samples, on your problems." | `/employer`, `/review` | One brief, one 20-minute review |
| Cohort, funders | Approved partnerships talking point; grant facts in `about.ts` | Paper, `/outcomes` | Adopt or co-validate assets |
| Public | Approved "What's driving this" and "simple version" | Video | Visit varia.cloud |

## Claim discipline

- **P3 rubric stability is not measured**; the app shows a provisional proxy. In Dr. Lee's words: "the rubric track is still estimated, it's not measured."
- No classroom trial yet: behavioural copy-resistance is untested. No student outcome results exist (`outcomes.ts`).
- Paper numbers are from one pilot: 600 variants, single draw, N=10 per blueprint; frontier J between 0.81 and 0.88 on strategy means. Say "pilot".
- "Math proves every version is fair" is Dr. Lee's spoken framing; in formal or academic writing say "measured integrity checks" and name the limits.
- The `quote` lines in `audiences.ts` are illustrative voices, not testimonials. Never present them as real people.
- No employer is named as a partner. Credentials are demo-signed; previews say "not yet issued".
- When citing thresholds, say whether you mean the app's gates or the paper's illustrative ones.

## Before sending

Approved text unchanged; every number sourced; limits stated once, plainly; no student or private details; acronyms explained once.

## Output template

```
Audience: ...   Channel: ...   Length: ...
Message: ...
Approved text used verbatim: [which talking point]
Claims and sources: [claim → path]
Limits stated: ...
```
