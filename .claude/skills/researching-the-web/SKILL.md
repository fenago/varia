---
name: researching-the-web
description: "Finds and verifies current facts online, such as credential standards, FERPA and Florida law, accreditation rules, funding calls and research papers, using dated primary sources, and records each fact with source, date and confidence. Use when the research pack lacks a fact, a fact may be out of date, a claim needs a citation, or someone asks what is current. Keeps Dr. Lee's and students' private details out of every query."
---

# Researching the web

1. Check the repository first: `docs/team/`, `knowledge/[agent]/`, `src/shared/`, `paper/paper_final.md`. Search only for what is missing or may have changed.
2. Use the web tools available (WebSearch and WebFetch, or Firecrawl: `firecrawl_search` with category `gov` for law, the `firecrawl_research_*` tools for papers; the Grants.gov tools for federal funding). Run independent searches in parallel.
3. Go to primary sources, then cross-check any number that drives a decision.
4. Record every fact in the log format below. If it changes the research pack, flag it as `UPDATE docs/team/[file].md: what changed, source, date` for Dr. Lee; do not edit the pack yourself.

## Primary sources by topic

| Topic | Go to first |
|---|---|
| FERPA (federal student privacy law) | studentprivacy.ed.gov, ecfr.gov (34 CFR Part 99) |
| Florida law, public records, college rules | leg.state.fl.us (Florida Statutes), fldoe.org |
| Accreditation | sacscoc.org (Principles of Accreditation, policies) |
| Credential standards | 1edtech.org (Open Badges 3.0, CLR 2.0), w3.org (Verifiable Credentials) |
| Federal funding | grants.gov, then the agency's own solicitation page |
| Research | the publisher page or DOI, EdArXiv/OSF, ERIC (eric.ed.gov) |
| MDC, WGU, cohort facts | the institution's or organization's own site |
| AI vendor terms | the vendor's current commercial terms and privacy pages |

Treat vendor blogs, press releases and single news stories as low confidence. For law and standards, record the version or effective date and the jurisdiction; legal findings are general information, not legal advice.

## Keep private details out of queries

- Never put in a query: student names, IDs, grades, submissions or roster data; Dr. Lee's contact details, schedule, finances or anything personal; unpublished pilot data; API keys.
- Generalize instead: search "FERPA school official exception AI vendor", not a sentence about a specific student or course section.
- Searching a person is allowed only for public, professional facts (title, unit, publications, public talks).

## Freshness

- Prefer sources from the last 12 months for anything that changes (funding calls, vendor terms, standards status). Note the publish or effective date.
- If you cannot find a current primary source, say so and label the fact "unverified".

## Log format

```
Fact: ...
Source: [title], [publisher], [URL]
Published or effective: YYYY-MM-DD   Accessed: YYYY-MM-DD
Confidence: High (current primary source) / Medium (reputable secondary) / Low (vendor, blog, single report)
Note: version, jurisdiction, caveats
```
