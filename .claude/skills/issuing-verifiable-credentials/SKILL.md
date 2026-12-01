---
name: issuing-verifiable-credentials
description: "Explains and designs VARIA's verifiable credentials: signed evidence records, Open Badges 3.0 AchievementCredentials, employer EndorsementCredentials and verify bundles, and how they relate to Comprehensive Learner Record (CLR) 2.0 and learning and employment records (LERs). Use for questions about badges, digital credentials, verification, signing keys, wallets, LinkedIn sharing, credential eligibility, or what a credential may and may not claim."
---

# Issuing verifiable credentials

## Standards (verify current versions at 1edtech.org and w3.org)

- **Open Badges 3.0** (1EdTech): a badge is a W3C Verifiable Credential whose subject holds an Achievement.
- **CLR 2.0** (Comprehensive Learner Record, 1EdTech): a learner record bundling many achievements; built on Open Badges 3.0.
- **LER** (learning and employment record): the umbrella term for digital records of learning and work that the person controls.

## How VARIA does it (`src/lib/badges/`)

| File | What it does |
|---|---|
| `openBadges.ts` | Exports an evidence record as an Open Badges 3.0 credential (VC data model v2). The learner is identified only by a hashed learner ID; the name never enters the credential. |
| `credential.ts` | Eligibility rule and issuance: an AchievementCredential plus each qualifying EndorsementCredential, in a VerifiablePresentation-shaped bundle. |
| `endorsement.ts` | EndorsementCredential in the employer's name. Signed with the workspace demo key in the prototype; in production the employer signs. |
| `keys.ts` | ECDSA P-256 (ES256) via WebCrypto, compact JWS. The key is generated in the browser: it proves the mechanism, not MDC's identity. |
| `verifyBundle.ts` | A self-contained bundle (record, canonical content, public key, name-free summary) so verification works in another browser with no server. The canonical content contains the student's name; the verify page never shows it. |

Pages: `/evidence`, `/verify`, `/credential`, `/share`, `/portfolio`, `/talent`. Approved copy lives in `src/shared/credential-story.ts` ("Signed by the college, endorsed by the employer, verified by anyone in seconds, shared by the student."). Unissued previews carry "PREVIEW · NOT YET ISSUED".

## Eligibility (`eligibilityOf`)

All must hold: an evidence record exists; the instructor graded the work; the grade is not an AI suggestion; an employer validated the blueprint; at least one employer endorsement meets the bar.

## What a credential may claim

- The competency, the task and the rubric level the instructor awarded.
- That the blueprint was validated by an employer (organization and role as recorded) and, with consent, endorsed.
- That the variant set passed the release checks P1, P2 and P4; P3 only as a "provisional proxy".
- The issue date and a verify link.

## What it must not claim

- That MDC officially issues VARIA credentials: the signing key is a demo key and the verify page is not a college-hosted endpoint (`about.ts` GAPS).
- That it predicts job performance, or equals course credit, a degree or a license.
- That rubric stability (P3) was measured.
- Anything the student did not choose to share; never the student's name inside the credential.
- That WGU tools or CLR wallets accept it, until tested.

## Before production

Institution-held issuer key and employer-held endorsement keys; public college-hosted verify endpoint; durable college-held record store (open decision); revocation or status checking; privacy review of what the record discloses (`navigating-ferpa-and-privacy`). Log each as a decision for Dr. Lee.

## Achievement design template

```
Achievement: [name]
Description: [one sentence, plain language]
Criteria: [what the student did, at which rubric level]
Alignment: [competency, program, employer role]
Evidence: [task, rubric result, integrity report link]
Issuer: Miami Dade College   Endorser: [organization, role, consent on file]
Claims: ...   Does not claim: ...
Status: preview | demo-signed | production-signed
```
