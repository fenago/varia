// The five courses used in the "Experience it yourself" guides. Employers, people and figures
// are illustrative (invented for teaching); nothing here is a real partner or a real student.
const rubric = (rows) =>
  rows
    .map(([name, pts, levels]) => `### ${name} (${pts} points)\n` + levels.map((l, i) => `- ${i}: ${l}`).join("\n"))
    .join("\n\n");

export const COURSES = [
  {
    slug: "data-analytics",
    title: "Data Analytics",
    course: "CAP 4784 · Data Analytics Capstone (B.S. Data Analytics)",
    professor: "a data analytics professor",
    employer: "Bayview Health Partners",
    threat: /copying from each other/i,
    threatLabel: "Students copying from each other",
    roster: [["Alvarez, Camila", "ca@students.mdc.example"], ["Brooks, Darnell", "db@students.mdc.example"], ["Nguyen, Thao", "tn@students.mdc.example"]],
    assignment: `# Assignment 3 — Readmission dashboard audit for Bayview Health Partners (12 points)

## Context
Bayview Health Partners, a regional hospital network, publishes a monthly dashboard of 30-day readmission rates by unit. The quality director, Dr. Renata Silva, has noticed the cardiology unit's rate fell from 18.2% to 11.4% in one quarter, while the hospital-wide rate stayed near 14%. Before the board meeting she wants an independent audit: is the drop real, or an artifact of how the data were pulled?

You receive the dashboard's data dictionary and a summary table: 2,140 cardiology discharges last quarter against 2,610 the quarter before; 312 discharges recoded as "observation stays" after a billing-policy change in month two; readmissions counted only when the patient returned to the same facility.

## What you must produce
A two-page audit memo with four parts: (1) whether the change in the denominator explains the drop, with the arithmetic; (2) which data-definition choices bias the rate and in which direction; (3) one chart you would add to the dashboard and why; (4) a recommendation to the board with a confidence level.

## Constraints
Use only the figures given; say what cannot be concluded. 700 to 1,000 words. Write for a hospital director, not a statistician.

## Rubric
${rubric([
  ["Quantitative reasoning with the given figures", 3, ["No calculation, or wrong figures.", "A calculation is attempted but misreads the denominator.", "The denominator change is quantified; its effect on the rate is partly worked through.", "The denominator change and the recoding are both quantified and their combined effect on the rate is shown."]],
  ["Data-definition critique", 3, ["Definitions are not examined.", "A definition issue is named without its direction of bias.", "Two definition issues are named with the direction of bias.", "Each definition choice is tied to a direction and rough size of bias, and what is missing is stated."]],
  ["Visualization choice", 3, ["No chart proposed.", "A chart is named without a reason.", "A suitable chart is proposed with a reason.", "A chart is proposed that would directly expose the artifact, with axes and comparison stated."]],
  ["Recommendation and communication", 3, ["No recommendation.", "A recommendation without a confidence level.", "A clear recommendation with a confidence level.", "A clear, hedged recommendation with a confidence level, next step and owner, written for the director."]],
])}
`,
    answer: `# Model answer — Bayview readmission audit

1. Denominator. Discharges fell from 2,610 to 2,140 (−470). 312 of the remaining stays were recoded as observation and dropped out of the inpatient denominator in month two. If the recoded patients are higher-risk (they often are short, unstable stays), removing them lowers the measured rate even with no change in care. Re-adding the 312 at the prior 18.2% rate gives roughly 57 expected readmissions that are now invisible, enough to explain a large part of the 6.8-point fall.
2. Definitions. Counting only same-facility returns undercounts readmissions (bias downward), and more so if patients were redirected to a partner hospital. The observation-stay recode biases downward. No risk adjustment is applied, so case-mix change is uncontrolled.
3. Chart. A monthly line of the cardiology rate with a second line that includes observation stays, and a marker at the billing-policy change.
4. Recommendation. Do not report the drop as a quality improvement yet; confidence low that it is real. Ask analytics to recompute with observation stays and all-facility returns within two weeks (owner: quality analytics).`,
  },
  {
    slug: "computer-science",
    title: "Computer Science",
    course: "COP 3530 · Data Structures and Software Design (B.S. Applied AI)",
    professor: "a computer science professor",
    employer: "Coral Ledger Payments",
    threat: /fair, defensible grade/i,
    threatLabel: "Getting a fair, defensible grade",
    roster: [["Diaz, Mateo", "md@students.mdc.example"], ["Edwards, Kayla", "ke@students.mdc.example"], ["Fernandes, Luis", "lf@students.mdc.example"]],
    assignment: `# Assignment 5 — Code review of a rate limiter for Coral Ledger Payments (12 points)

## Context
Coral Ledger Payments runs a public API for small merchants. Its rate limiter is a fixed-window counter keyed by API key: each key may make 100 requests per 60-second window, stored in an in-memory dictionary on each of four API servers behind a round-robin load balancer. Merchants report two problems: some are blocked after far fewer than 100 calls, while one abusive client sent about 380 requests in a minute without being blocked. The engineering lead, Priya Raman, wants a written code review before the next release.

## What you must produce
A design review with four parts: (1) explain both reported symptoms from the design, with a worked example; (2) propose a replacement algorithm (for example, sliding window or token bucket) and its time and space complexity; (3) describe how the limiter should share state across the four servers and what happens if that store is slow or down; (4) a test plan of at least four cases, including the window boundary.

## Constraints
Pseudocode is allowed but not required. 800 to 1,100 words. Write for the engineering lead.

## Rubric
${rubric([
  ["Diagnosis of the defects", 3, ["Symptoms are not explained.", "One symptom is explained vaguely.", "Both symptoms are explained, one with a worked example.", "Both symptoms are traced to specific design choices with worked examples (per-server state; window-boundary bursts)."]],
  ["Algorithm and complexity", 3, ["No replacement proposed.", "A replacement is named without how it works.", "A replacement is explained with time or space complexity.", "A replacement is explained with time and space complexity and its trade-off against the alternative."]],
  ["Distributed-state design", 3, ["Shared state is not addressed.", "A shared store is named without failure behaviour.", "A shared store is designed with one failure mode handled.", "A shared store with atomic updates, a stated fail-open or fail-closed policy and its business reason."]],
  ["Testing plan", 3, ["No tests.", "Tests are listed without expected results.", "Four tests with expected results.", "Four or more tests with expected results, including the window boundary and multi-server cases."]],
])}
`,
    answer: `# Model answer — Coral Ledger rate limiter review

1. Diagnosis. State lives in memory on each of four servers, so with round-robin a client can make about 100 requests per server, up to 400 per window, which explains the 380-request abuser. Fixed windows also allow 200 requests across a boundary (100 at 0:59, 100 at 1:00). Legitimate merchants are blocked early when a server restarts mid-window only if counters are restored wrongly, or more likely because several keys share one NAT-ed proxy key; the review asks for logs to confirm.
2. Algorithm. Token bucket: capacity 100, refill 100/60 tokens per second; O(1) time and O(1) space per key (tokens, last refill time). Sliding-window log is exact but O(n) space per key; sliding-window counter is a good middle ground.
3. Shared state. Store buckets in Redis with an atomic Lua script (read, refill, decrement in one step). If Redis is slow (>20 ms) or down, fail open for authenticated merchants with a local fallback limiter at 25 per server, because blocking all payments costs more than brief over-admission; alert on fallback.
4. Tests. 100 requests in 10 s pass, the 101st is refused; requests spread across 4 servers share one budget; burst across the window boundary is limited; refill after 30 s allows about 50; Redis timeout triggers the fallback and an alert.`,
  },
  {
    slug: "applied-math",
    title: "Applied Mathematics",
    course: "MAP 2302 · Applied Mathematics for Operations (A.S. Business Intelligence)",
    professor: "an applied mathematics professor",
    employer: "Biscayne Freight Logistics",
    threat: /fair, defensible grade/i,
    threatLabel: "Getting a fair, defensible grade",
    roster: [["Garcia, Sofia", "sg@students.mdc.example"], ["Hassan, Omar", "oh@students.mdc.example"], ["Ivanova, Mira", "mi@students.mdc.example"]],
    assignment: `# Assignment 2 — Truck-mix optimization for Biscayne Freight Logistics (12 points)

## Context
Biscayne Freight Logistics moves containers from the port to warehouses in Doral. Each day it can run small trucks (2 containers, $180 per trip, 1.5 driver-hours) and large trucks (5 containers, $390 per trip, 2.5 driver-hours). Tomorrow it must move at least 60 containers with at most 40 driver-hours available, and the yard can stage at most 18 trips. The operations manager, Luis Ortega, wants the cheapest plan and to know what happens if driver-hours are cut.

## What you must produce
(1) Formulate the problem as a linear program: decision variables, objective and constraints. (2) Solve it (graphically or with a solver) and state the optimal plan and cost. (3) Interpret the shadow price of driver-hours in words for the manager. (4) Explain how the plan changes if the containers must be moved in whole trucks (integer trips) and whether the LP answer is still valid.

## Constraints
Show your work. 500 to 900 words plus calculations. Write the interpretation for an operations manager.

## Rubric
${rubric([
  ["Model formulation", 3, ["No model or wrong variables.", "Variables defined; objective or constraints incomplete.", "Complete model with one error.", "Complete, correct model with units stated."]],
  ["Solution and verification", 3, ["No solution.", "A solution that violates a constraint.", "A feasible optimal solution without verification.", "The optimal solution, verified against every constraint, with binding constraints named."]],
  ["Sensitivity interpretation", 3, ["Sensitivity not addressed.", "A shadow price is stated without meaning.", "The shadow price is computed and interpreted.", "The shadow price is computed, interpreted in dollars per driver-hour and its valid range discussed."]],
  ["Integer reasoning and communication", 3, ["Integrality not addressed.", "Integrality mentioned without effect.", "The integer plan is found and compared with the LP.", "The integer plan is found, compared with the LP, and the recommendation is written clearly for the manager."]],
])}
`,
    answer: `# Model answer — Biscayne truck mix

1. Model. Let s = small-truck trips, l = large-truck trips. Minimize 180s + 390l subject to 2s + 5l ≥ 60 (containers), 1.5s + 2.5l ≤ 40 (driver-hours), s + l ≤ 18 (yard trips), s, l ≥ 0.
2. Solution. Cost per container: small $90, large $78, so large trucks are cheaper per container. l = 12, s = 0 moves 60 containers, uses 30 driver-hours and 12 trips: cost $4,680. Containers is the only binding constraint; driver-hours (30 of 40) and trips (12 of 18) have slack.
3. Sensitivity. Driver-hours are not binding, so their shadow price is $0: cutting up to 10 driver-hours changes nothing. Below 30 hours the plan must change; at 28 hours, a mix is needed, so the shadow price becomes positive.
4. Integer trips. The LP optimum is already whole trips (12 large), so the LP answer is valid. Recommendation to Mr. Ortega: run 12 large trucks for $4,680; the plan is safe if up to 10 driver-hours are lost.`,
  },
  {
    slug: "history",
    title: "History",
    course: "AMH 2020 · United States History since 1877",
    professor: "a history professor",
    employer: "Coral Coast Heritage Trust",
    threat: /fair, defensible grade/i,
    threatLabel: "Getting a fair, defensible grade",
    roster: [["Jackson, Imani", "ij@students.mdc.example"], ["Kowalski, Adam", "ak@students.mdc.example"], ["Lopez, Valeria", "vl@students.mdc.example"]],
    assignment: `# Assignment 4 — Constructing a historical argument from primary sources: the 1926 Miami hurricane (12 points)

## Context
The Coral Coast Heritage Trust is preparing a museum panel on the 1926 Miami hurricane and the end of the Florida land boom. The curator, Dr. Elena Marquez, has asked students to draft the panel's central argument from four primary sources: (A) a September 1926 Miami newspaper front page promising the city would "rebuild bigger"; (B) an American Red Cross relief report listing deaths, injuries and homes destroyed; (C) a 1925 real-estate advertisement offering lots "doubling in value by spring"; (D) a 1927 letter from a Black Miami resident describing relief reaching her neighborhood weeks after white districts.

## What you must produce
A 600–900 word argument answering: did the hurricane end the land boom, or reveal that it had already ended? (1) State a clear thesis. (2) Use at least three sources as evidence, quoting or paraphrasing precisely. (3) Evaluate each source's perspective, purpose and reliability. (4) Address one counterargument and explain what the sources cannot tell us.

## Constraints
Use only the four sources plus general course knowledge; cite them as A–D. Write for museum visitors, not historians.

## Rubric
${rubric([
  ["Thesis and argument", 3, ["No thesis.", "A thesis that restates the question.", "A clear, arguable thesis carried through most of the piece.", "A clear, arguable thesis that organizes every paragraph and is answered in the conclusion."]],
  ["Use of evidence", 3, ["Sources are not used.", "One source is used, loosely.", "Three sources are used accurately.", "Three or more sources are used precisely, each tied to a claim."]],
  ["Sourcing and context", 3, ["Sources are taken at face value.", "One source's perspective is noted.", "Perspective and purpose are evaluated for most sources.", "Perspective, purpose and reliability are evaluated for each source, including whose experience is missing."]],
  ["Counterargument and limits", 3, ["No counterargument.", "A counterargument is mentioned and dismissed.", "A counterargument is answered with evidence.", "A counterargument is answered with evidence and the limits of the sources are stated."]],
])}
`,
    answer: `# Model answer — The 1926 hurricane and the land boom

Thesis: the hurricane did not end Miami's land boom; it exposed a speculative market that was already failing, and its relief exposed the city's racial divide.
Evidence: Source C's 1925 promise of lots "doubling in value by spring" shows prices driven by resale, not use; by 1926 that promise depended on buyers who had stopped arriving. Source A's "rebuild bigger" headline is boosterism from a paper whose advertisers were developers, so it is evidence of the city's message, not its finances. Source B's casualty and housing figures show the physical scale of the storm, a reliable count from a relief agency, but they say nothing about land prices. Source D shows relief reaching a Black neighborhood weeks late, a perspective absent from A and B.
Counterargument: some argue the storm alone ended the boom, because investment collapsed after September 1926. But C and A, read together, show a market depending on promises before the storm. Limits: none of the sources gives land-sale figures, so the timing of the collapse cannot be measured from these sources alone.`,
  },
  {
    slug: "marketing",
    title: "Marketing",
    course: "MAR 3023 · Marketing Analytics (B.S. Data Analytics)",
    professor: "a marketing professor",
    employer: "Calle Market Hall",
    threat: /copying from each other/i,
    threatLabel: "Students copying from each other",
    roster: [["Martin, Gabriela", "gm@students.mdc.example"], ["Okafor, Chidi", "co@students.mdc.example"], ["Perez, Andres", "ap@students.mdc.example"]],
    assignment: `# Assignment 6 — Launch campaign attribution for Calle Market Hall (12 points)

## Context
Calle Market Hall, a new food hall in Little Havana, ran a four-week launch campaign: Instagram ads ($6,000), Google search ads ($4,000), a local radio spot ($3,000) and an email list built at the soft opening (cost about $500). The point-of-sale system logged 4,800 first visits with a promo code; codes were channel-specific except the radio code, which was also printed on flyers. Last-click analytics in the ad platforms claim 3,900 visits in total, more than the codes show for those channels. The owner, Marisol Vega, must cut the budget by 40% next month.

## What you must produce
A recommendation memo with four parts: (1) cost per first visit by channel, with your method; (2) why platform last-click numbers disagree with promo codes and which you trust; (3) a 40%-smaller budget split with your reasoning; (4) a simple test to run next month to measure what you could not.

## Constraints
Use only the figures given plus the channel code counts in the attached table (Instagram 1,500; Google 1,700; radio/flyer 900; email 700). 700 to 1,000 words. Write for a business owner.

## Rubric
${rubric([
  ["Metric calculation", 3, ["No calculation.", "Calculations with errors.", "Correct cost per visit for most channels.", "Correct cost per visit for every channel, with the method and its assumptions stated."]],
  ["Attribution reasoning", 3, ["The disagreement is not addressed.", "The disagreement is noted without a cause.", "One cause of the disagreement is explained.", "Causes are explained (double counting, view-through, shared radio/flyer code) and a source of truth is chosen with reasons."]],
  ["Budget recommendation", 3, ["No budget.", "A budget without reasoning.", "A reasoned budget that cuts 40%.", "A reasoned 40% cut tied to the cost-per-visit evidence and the uncertainty in each channel."]],
  ["Test design and communication", 3, ["No test.", "A test is named without how to run it.", "A runnable test with a success measure.", "A runnable, low-cost test with a success measure and timeline, written clearly for the owner."]],
])}
`,
    answer: `# Model answer — Calle Market Hall attribution

1. Cost per first visit (promo codes): Instagram $6,000/1,500 = $4.00; Google $4,000/1,700 = $2.35; radio/flyer $3,000/900 = $3.33 (overstated efficiency is possible because flyers share the code); email $500/700 = $0.71.
2. Platforms claim 3,900 visits for Instagram and Google, versus 3,200 by code: last-click counts view-throughs and people who also used another code, and each platform credits itself. Trust codes as the floor, platforms as the ceiling.
3. Budget (−40%, $13,500 → $8,100): keep email ($500), Google $3,800, Instagram $2,800, radio $1,000. Google and email are cheapest per visit; Instagram is kept for reach; radio is cut most because its code is contaminated by flyers.
4. Test: next month give flyers their own code and run a two-week geo holdout on Instagram (pause ads in one ZIP code); success = visits per 1,000 residents compared between ZIPs.`,
  },
];
