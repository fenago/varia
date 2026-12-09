/** "Try a sample job": an invented posting. The company, people and contact details are fictional. */
export const SAMPLE_JOB = `Junior Data Analyst
Coralline Freight & Logistics (fictional company) · Doral, Miami, FL · Full time, hybrid

About us
Coralline Freight & Logistics moves ocean and air cargo between South Florida, the Caribbean and Latin America. Our operations team of 140 people tracks about 3,000 shipments a month through the Port of Miami and MIA.

What you'll do
- Pull shipment, warehouse and carrier data from our SQL Server database and clean it in Excel and Python.
- Build and maintain weekly dashboards in Power BI showing on-time delivery, dwell time at port, and cost per container.
- Investigate late shipments: find patterns by carrier, lane and season, and write a short summary of what you found.
- Present findings to operations managers in plain language, in English and ideally Spanish.
- Check data quality: spot missing or duplicate records and work with the warehouse team to fix the source.
- Keep simple documentation of every report: where the data comes from and how each number is calculated.

What you need (required)
- An associate degree or higher in data analytics, business, information technology, or a related field, or equivalent experience.
- Working knowledge of SQL (SELECT, JOIN, GROUP BY, basic subqueries).
- Strong Excel skills: pivot tables, XLOOKUP, charts.
- Basic statistics: averages, variation, percentiles, and reading a trend over time.
- Clear written and spoken communication with non-technical colleagues.
- Attention to detail and the habit of double-checking numbers before they go out.

Nice to have (preferred)
- Experience with Power BI or Tableau.
- Some Python (pandas) for cleaning and automating reports.
- Bilingual English/Spanish.
- Familiarity with supply chain or logistics terms (bill of lading, dwell time, lanes, carriers).
- Microsoft Power BI Data Analyst Associate (PL-300) certification, or willingness to earn it in the first year.

Pay and schedule
$52,000–$58,000 a year. Monday to Friday, three days a week in the Doral office.

This posting is an invented example for trying VARIA. Coralline Freight & Logistics is not a real company.`;

export const DEFAULT_COLLEGE = { name: "Miami Dade College", domain: "mdc.edu" } as const;

/** Quick picks on the college step. Any college site under .edu can be added by hand. */
export const COLLEGE_PICKS = [
  { name: "Miami Dade College", domain: "mdc.edu" },
  { name: "Broward College", domain: "broward.edu" },
  { name: "Palm Beach State College", domain: "palmbeachstate.edu" },
  { name: "Valencia College", domain: "valenciacollege.edu" },
  { name: "Florida State College at Jacksonville", domain: "fscj.edu" },
  { name: "Florida International University", domain: "fiu.edu" },
  // The Axim cohort partners
  { name: "Rio Salado College", domain: "riosalado.edu" },
  { name: "Lorain County Community College", domain: "lorainccc.edu" },
  { name: "Western Governors University", domain: "wgu.edu" },
] as const;

export const MAX_COLLEGES = 5;

/** "Try a sample problem": an invented assignment. */
export const SAMPLE_PROBLEM = `Assignment: Late shipments at a freight forwarder (Business Analytics, Module 4)

You are an analyst at a freight forwarder in Doral, Florida. Last quarter 3,000 shipments went through the Port of Miami; 412 were late. The operations manager wants to know why and what to do about it.

You are given a spreadsheet (shipments.xlsx) with one row per shipment: carrier, lane (origin–destination), month, promised days, actual days, container type and cost.

1. Clean the data: find and handle missing values and duplicate shipment IDs. Explain each decision in one sentence.
2. Write SQL (or use pivot tables) to compute the on-time rate by carrier, by lane and by month.
3. Test whether the on-time rate differs between the two largest carriers (state the test, the result and what it means in plain words).
4. Build one chart that shows where lateness is concentrated.
5. Write a one-page memo to the operations manager: what you found, how sure you are, and two recommendations with their expected cost and benefit.

You will be graded on accuracy of the analysis, soundness of the statistical reasoning, clarity of the chart, and how actionable and plain the memo is.`;

/** "Marketing" example: an invented class project. The business is fictional. */
export const SAMPLE_MARKETING = `Project: Launch plan for a neighborhood café (Principles of Marketing, final project)

Brisa Café (a fictional business) is opening a second location in Little Havana, Miami, next to its original café in Wynwood. The owner has a launch budget of $6,000 for the first three months and wants 400 new loyalty-app sign-ups and weekday lunch sales of $1,800 a day by the end of month three.

You receive: last year's sales by day part for the Wynwood café, a short customer survey (212 responses, in English and Spanish), the café's Instagram and Google Business Profile statistics, and a list of four competitors within a mile.

Your team will:
1. Analyze the market: describe the Little Havana customer segments using the survey and public census data, and compare Brisa with the four competitors (price, product, location, online reviews).
2. Choose a target segment and write a positioning statement. Explain why this segment, with evidence.
3. Set three SMART objectives tied to the owner's goals.
4. Build the marketing mix: product and menu adjustments, pricing for a lunch offer, and the promotion plan across social media, Google Business Profile, email/loyalty app and one local partnership. Include a bilingual sample post and a sample email.
5. Allocate the $6,000 budget across channels in a table and justify each line.
6. Define the metrics you will track weekly (e.g. cost per sign-up, conversion rate, average ticket) and how you will decide to change course at the end of month one.
7. Present the plan to the owner in 10 minutes, with slides a non-marketer can follow.

Graded on: quality of the market analysis, clarity of the positioning, whether objectives are measurable, coherence of the mix with the segment, realism of the budget, the measurement plan, and the professional quality of the writing and presentation.

This project is an invented example for trying VARIA. Brisa Café is not a real business.`;
