---
name: writing-for-journals
description: "Turns VARIA and AIAA work into journal papers and preprints: picks a venue from the project's target list, structures the paper (IMRAD or DBR), frames the contribution honestly, applies reporting standards for statistics, mixed methods and LLM experiments, and drafts point-by-point reviewer responses. Use when planning, outlining, drafting or revising a manuscript, choosing a journal, writing an abstract or cover letter, or answering peer reviewers."
---

# Writing for journals

Existing anchor paper: Lee, E. (2026). *VARIA: Benchmarking Frontier LLMs on Construct-Equivalent Assessment Variant Generation.* EdArXiv. https://osf.io/preprints/edarxiv/u6xef_v1 (`docs/team/context.md`). Its text is `paper/paper_final.md`; cite numbers from it by section and table.

## Pick the venue (targets from `docs/team/context.md`)

| Paper type | Default venue |
|---|---|
| Benchmark / LLM evaluation follow-up (P3, cross-family judges, N = 35/100) | *Computers & Education* or *International Journal of AI in Education* |
| DBR study of the AIAA framework ("Grading the Thinking" working title) | *Assessment & Evaluation in Higher Education* |
| Competency evidence and employer validation | *Journal of Competency-Based Education* |
| Policy/institutional argument | *The Journal of Higher Education* |
| Practitioner piece | *EDUCAUSE Review*, *Change Magazine* |

Before committing, check the journal's current scope, word limit, preprint policy and AI-use disclosure policy (verify; these change).

## Structure

- Empirical: IMRAD. DBR paper: the section plan in `docs/team/context.md` (introduction; literature review with five threads; theoretical framework; context and setting; DBR methodology; findings by RQ; discussion; implications and replicability).
- Open with the plain-terms paragraph, as the VARIA paper does in its abstract and conclusion.
- Contribution in three numbered sentences (model: paper §1).

## Framing rules

- Claim only what the data show. Keep the VARIA paper's limits attached to its numbers: single draw, N = 10, P3 unmeasured, set-level same-family judge, lexical diversity, no behavioural test (`paper/paper_final.md` §7).
- Label exploratory analyses (the paper labels its permutation tests exploratory, §4.4).
- Expected findings in `context.md` are conjectures; never report them as results.

## Reporting standards (verify current versions)

- APA JARS: quantitative, qualitative and mixed-methods modules as the study requires.
- LLM experiments: exact model IDs and access route, run dates, decoding settings, judge model and protocol, seeds, trials, cost; paper Table 1 is the house model.
- Effect sizes with intervals; multiplicity correction named (paper uses Holm, §5).
- An author contributions and AI-use statement (paper has one).

## Reviewer response template

```
**Reviewer [n], comment [k]:** [quote]
**Response:** [agree/partly/disagree + reason]
**Change made:** [section, page/line] or **No change because:** ..
```
Answer every comment, thank briefly once, never argue tone.
