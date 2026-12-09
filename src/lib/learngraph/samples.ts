import { SAMPLE_JOB } from "../jobs/sample";

export const NURSE_JOB = `Registered Nurse – Medical/Surgical Unit
Community hospital, Miami, FL. Full time.
What you'll do:
- Assess, plan, implement and evaluate care for 5-6 adult med-surg patients per shift.
- Calculate and administer medications safely, including IV drips and weight-based dosing.
- Recognize early signs of sepsis and patient deterioration and escalate using SBAR.
- Document care accurately in the electronic health record (Epic).
- Educate patients and families on discharge plans in plain language; Spanish a plus.
- Delegate appropriately to LPNs and CNAs and collaborate with the interdisciplinary team.
Requirements:
- Active Florida RN license and BLS certification.
- ASN required, BSN preferred. One year of acute care experience preferred.`;

export const LG_SAMPLES = [
  { id: "data", label: "Junior data analyst", note: "A logistics company's posting", text: SAMPLE_JOB },
  { id: "nurse", label: "Registered nurse", note: "A hospital's med-surg posting", text: NURSE_JOB },
] as const;
