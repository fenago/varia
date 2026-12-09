// QA for "Skills to courses" (/jobs) with every /api/* call mocked (no key, no cost):
// sample job → skills (edit one) → web-search research (with a pause_turn resume) → structured
// findings → matrix + gaps → draft a course → CSV + Word downloads → refresh keeps the work → phone view.
//   npx vite --port 5199 &  then  node scripts/qa-jobs.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";

const SAMPLE_TEXT = "Junior Data Analyst at a fictional freight company. Required: SQL (SELECT, JOIN, GROUP BY), Excel pivot tables. Preferred: Power BI, bilingual English/Spanish.";
const BASE = process.argv[2] || "http://localhost:5199";
const OUT = process.argv[3] || "qa/jobs";
mkdirSync(OUT, { recursive: true });

const sse = (events) => events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join("");
const start = (model) => ({ type: "message_start", message: { id: "m", type: "message", role: "assistant", model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
const end = (stop) => [{ type: "message_delta", delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 50 } }, { type: "message_stop" }];
const textStream = (model, text) => sse([start(model), { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } }, { type: "content_block_stop", index: 0 }, ...end("end_turn")]);
const blocks = (model, list, stop) => {
  const ev = [start(model)];
  list.forEach((b, i) => {
    if (b.type === "server_tool_use") {
      ev.push({ type: "content_block_start", index: i, content_block: { ...b, input: {} } });
      ev.push({ type: "content_block_delta", index: i, delta: { type: "input_json_delta", partial_json: JSON.stringify(b.input) } });
    } else ev.push({ type: "content_block_start", index: i, content_block: b });
    ev.push({ type: "content_block_stop", index: i });
  });
  return sse([...ev, ...end(stop)]);
};

const SQL_URL = "https://www.mdc.edu/catalog/courses/cts2437";
const XL_URL = "https://flscns.fldoe.org/course/CGS1100";
const research1 = [
  { type: "server_tool_use", id: "srvtoolu_1", name: "web_search", input: { query: "SQL database course" } },
  { type: "web_search_tool_result", tool_use_id: "srvtoolu_1", content: [{ type: "web_search_result", url: SQL_URL, title: "CTS 2437 SQL Fundamentals | MDC", encrypted_content: "enc", page_age: null }] },
];
const research2 = [
  { type: "server_tool_use", id: "srvtoolu_2", name: "web_search", input: { query: "spreadsheet applications course competencies" } },
  { type: "web_search_tool_result", tool_use_id: "srvtoolu_2", content: [{ type: "web_search_result", url: XL_URL, title: "CGS 1100 Microcomputer Applications", encrypted_content: "enc", page_age: null }] },
  { type: "text", text: "CTS 2437 teaches SQL queries.", citations: [{ type: "web_search_result_location", url: SQL_URL, title: "CTS 2437", encrypted_index: "e", cited_text: "Students write SELECT, JOIN and GROUP BY queries." }] },
];
const SKILLS = {
  jobTitle: "Junior Data Analyst",
  employer: "Coralline Freight & Logistics",
  skills: [
    { name: "SQL queries", description: "Pull shipment data with SELECT, JOIN and GROUP BY.", kind: "technical", required: true, quote: "Working knowledge of SQL (SELECT, JOIN, GROUP BY, basic subqueries).", bloomLevel: 3, prerequisites: [], thresholdConcept: true, authenticTask: "Write a query that finds late shipments by carrier." },
    { name: "Excel pivot tables", description: "Summarize data with pivot tables and XLOOKUP.", kind: "technical", required: true, quote: "Strong Excel skills: pivot tables, XLOOKUP, charts.", bloomLevel: 3, prerequisites: [], thresholdConcept: false, authenticTask: "Summarize a month of shipments in a pivot table." },
    { name: "Power BI dashboards", description: "Build weekly dashboards.", kind: "technical", required: false, quote: "Experience with Power BI or Tableau.", bloomLevel: 6, prerequisites: ["SQL queries"], thresholdConcept: false, authenticTask: "Build a one-page on-time delivery dashboard." },
    { name: "Bilingual communication", description: "Explain findings in English and Spanish.", kind: "professional", required: false, quote: "Bilingual English/Spanish.", bloomLevel: 3, prerequisites: [], thresholdConcept: false, authenticTask: "Explain a delay report to a Spanish-speaking dispatcher." },
  ],
};
const STRUCT = {
  courses: [
    { code: "CTS 2437", title: "SQL Fundamentals", description: "Relational databases and SQL.", outcomes: ["Write SELECT queries with JOIN and GROUP BY"], outcomesFound: true, sourceUrls: [SQL_URL], note: "" },
    { code: "CGS 1100", title: "Microcomputer Applications", description: "Spreadsheets and office tools.", outcomes: [], outcomesFound: false, sourceUrls: [XL_URL], note: "Statewide description." },
    { code: "ZZZ 9999", title: "Invented Analytics", description: "", outcomes: ["made up"], outcomesFound: true, sourceUrls: ["https://www.mdc.edu/not-returned"], note: "" },
  ],
  matches: [
    { skill: "SQL queries", courseCode: "CTS 2437", level: "strong", evidence: "Write SELECT queries with JOIN and GROUP BY", why: "Direct." },
    { skill: "Excel pivot tables", courseCode: "CGS 1100", level: "partial", evidence: "Spreadsheets", why: "Covers spreadsheets broadly." },
    { skill: "Power BI dashboards", courseCode: "ZZZ 9999", level: "strong", evidence: "made up", why: "" },
  ],
  notes: "No dashboard or Spanish-language course was found.",
};
const DRAFT = {
  title: "Data Dashboards for Operations",
  kind: "module",
  description: "Students build and present operational dashboards.",
  outcomes: [
    { text: "Build a Power BI dashboard from a cleaned dataset.", skills: ["Power BI dashboards"] },
    { text: "Present dashboard findings to a non-technical audience in English and Spanish.", skills: ["Bilingual communication"] },
    { text: "Document the source and calculation of every metric.", skills: ["Power BI dashboards"] },
    { text: "Revise a dashboard from stakeholder feedback.", skills: [] },
  ],
  assessment: { title: "Weekly on-time delivery dashboard", description: "Build and present a dashboard from a shipment dataset." },
  rationale: "Closes the two gaps with job-like work.",
};

const calls = [];
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL: ${m}`);
};
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route("**/api/status", (r) => r.fulfill({ status: 200, headers: { "content-type": "application/json" }, body: JSON.stringify({ claude: true, github: false, deepgram: false }) }));
await page.route("**/api/anthropic/**", async (r) => {
  const body = r.request().postDataJSON();
  calls.push(body);
  const sys = typeof body.system === "string" ? body.system : JSON.stringify(body.system ?? "");
  let out;
  if (body.tools) {
    const assistantTurns = body.messages.filter((m) => m.role === "assistant").length;
    out = assistantTurns === 0 ? blocks(body.model, research1, "pause_turn") : blocks(body.model, research2, "end_turn");
    await new Promise((res) => setTimeout(res, 400));
  } else if (sys.includes("read job postings") || sys.includes("read a test") || sys.includes("read a problem")) out = textStream(body.model, JSON.stringify(SKILLS));
  else if (sys.includes("structured data")) out = textStream(body.model, JSON.stringify(STRUCT));
  else if (sys.includes("instructional designer")) out = textStream(body.model, JSON.stringify(DRAFT));
  else return r.fulfill({ status: 400, body: "unexpected call" });
  return r.fulfill({ status: 200, headers: { "content-type": "text/event-stream" }, body: out });
});

await page.goto(`${BASE}/jobs`, { waitUntil: "networkidle" });
await page.evaluate(() => localStorage.removeItem("varia.jobs.v1"));
await page.reload({ waitUntil: "networkidle" });
ok(await page.getByRole("heading", { name: "Or start from your own" }).isVisible(), "step 1 heading");
ok(await page.getByRole("radio", { name: "A job description" }).isChecked(), "job is the default source");
ok((await page.locator(".jm-example").count()) === 3, "three one-click examples");
await page.locator("#jm-text").fill(SAMPLE_TEXT);
await page.screenshot({ path: `${OUT}/1-job.png`, fullPage: true });
await page.getByRole("button", { name: "Find the skills" }).click();
await page.getByRole("heading", { name: "Are these the skills the job needs?" }).waitFor({ timeout: 15000 });
// LearnGraph layer: skill map in learning order, Bloom level, threshold concept, authentic task
await page.getByText("Skill map").waitFor({ timeout: 5000 });
if (!(await page.getByText("Then, stage 2").isVisible())) throw new Error("skill map should put Power BI after SQL");
if ((await page.getByText("★ Threshold concept").count()) < 1) throw new Error("threshold concept not shown");
if ((await page.getByText("Builds on: SQL queries").count()) !== 1) throw new Error("prerequisite not shown");
await page.screenshot({ path: "qa/screenshots/jobs-learngraph.png", fullPage: true });
ok((await page.locator(".jm-skill").count()) === 4, "4 skills");
// Edit one skill, add one, remove it again.
await page.locator("#jm-skill-s1").fill("SQL queries");
await page.getByRole("button", { name: "+ Add a skill" }).click();
await page.locator("#jm-skill-s5").fill("Temporary skill");
await page.getByRole("button", { name: "Remove Temporary skill" }).click();
ok((await page.locator(".jm-skill").count()) === 4, "add + remove");
await page.screenshot({ path: `${OUT}/2-skills.png`, fullPage: true });

await page.getByRole("button", { name: /Find matching courses at Miami Dade College/ }).click();
await page.getByText(/Searching mdc\.edu for “SQL database course”|Still searching|Searching mdc\.edu/).first().waitFor({ timeout: 10000 });
await page.screenshot({ path: `${OUT}/3-searching.png` });
await page.locator(".jm-sentence").waitFor({ timeout: 20000 });
const sentence = await page.locator(".jm-sentence").innerText();
ok(sentence === "2 of 4 skills are covered by 2 courses (1 fully, 1 partly); 2 gaps.", `summary sentence: ${sentence}`);
ok(!(await page.getByText("Invented Analytics").isVisible().catch(() => false)), "invented course not shown as a course");
ok(await page.getByText("Learning outcomes weren't found on the pages searched").first().isVisible(), "missing outcomes said plainly");
ok((await page.locator(".jm-matrix thead th").count()) === 3, "matrix has 2 course columns");

const research = calls.filter((c) => c.tools);
ok(research.length === 2, `research resumed after pause_turn (${research.length} calls)`);
ok(research[1].messages.length === 2 && research[1].messages[1].role === "assistant", "pause_turn resent the paused assistant turn, no extra user message");
for (const t of research[0].tools) {
  ok(["web_search_20260209", "web_fetch_20260209"].includes(t.type), `tool type ${t.type}`);
  ok(t.max_uses <= 8 && JSON.stringify(t.allowed_domains) === JSON.stringify(["mdc.edu", "flscns.fldoe.org"]) && JSON.stringify(t.allowed_callers) === '["direct"]', "tool caps");
}
ok(!research[0].output_config?.format, "no structured output on the web search call");
await page.screenshot({ path: `${OUT}/4-results.png`, fullPage: true });

await page.getByRole("button", { name: "Define a course for the gaps" }).click();
await page.getByText("Data Dashboards for Operations").waitFor({ timeout: 15000 });
ok(await page.getByText("Proposal · not an approved module").isVisible(), "draft marked as proposal");

const [csvDl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download table (CSV)" }).click()]);
const csvPath = `${OUT}/${csvDl.suggestedFilename()}`;
await csvDl.saveAs(csvPath);
const csv = readFileSync(csvPath, "utf8");
ok(csv.includes("CTS 2437 SQL Fundamentals") && csv.includes("Gap") && csv.includes(SQL_URL), "csv content");
const [docDl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download Word report" }).click()]);
const docPath = `${OUT}/${docDl.suggestedFilename()}`;
await docDl.saveAs(docPath);
const docXml = strFromU8(unzipSync(new Uint8Array(readFileSync(docPath)))["word/document.xml"]);
ok(docXml.includes("PROPOSAL: Data Dashboards for Operations") && docXml.includes("Miami Dade College") && docXml.includes("SQL Fundamentals"), "docx content");

await page.reload({ waitUntil: "networkidle" });
ok((await page.locator(".jm-sentence").innerText()) === sentence, "refresh keeps results");
ok(await page.getByText("Data Dashboards for Operations").isVisible(), "refresh keeps the draft");

await page.setViewportSize({ width: 390, height: 860 });
await page.waitForTimeout(300);
ok(!(await page.locator(".jm-matrix-wrap").isVisible()) && (await page.locator(".jm-cards").isVisible()), "phone shows skill cards");
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
ok(overflow <= 1, `no horizontal scroll on phone (${overflow}px)`);
await page.screenshot({ path: `${OUT}/5-phone.png`, fullPage: true });

// A test as the source, searched at two colleges.
await page.setViewportSize({ width: 1440, height: 1000 });
await page.evaluate(() => localStorage.removeItem("varia.jobs.v1"));
await page.reload({ waitUntil: "networkidle" });
await page.getByRole("radio", { name: "A test or exam" }).check();
await page.locator("#jm-text").fill(SAMPLE_TEXT);
await page.getByRole("button", { name: "Find the skills" }).click();
await page.getByRole("heading", { name: "Are these the skills the test assesses?" }).waitFor({ timeout: 15000 });
ok(calls.some((c) => JSON.stringify(c.system ?? "").includes("read a test")), "test prompt used");
ok((await page.locator("select[aria-label='Assessed directly or supporting']").count()) === 4, "test wording for required");
await page.getByRole("button", { name: "+ Broward College" }).click();
await page.locator("#jm-new-domain").fill("example.com");
await page.getByRole("button", { name: "Add", exact: true }).click();
ok(await page.getByText(/college websites ending in \.edu/).first().isVisible(), "non-.edu site refused");
await page.screenshot({ path: `${OUT}/6-colleges.png`, fullPage: true });
const before = calls.length;
await page.getByRole("button", { name: "Find matching courses at 2 colleges" }).click();
await page.locator(".jm-across").waitFor({ timeout: 30000 });
await page.getByRole("button", { name: "Search again" }).waitFor({ state: "visible" });
await page.waitForFunction(() => !document.querySelector(".jm-spinner"), null, { timeout: 30000 });
const domainsSearched = new Set(calls.slice(before).filter((c) => c.tools).map((c) => c.tools[0].allowed_domains[0]));
// The same skills were searched at mdc.edu in the first run, so MDC now comes from saved results (IndexedDB).
ok(domainsSearched.has("broward.edu") && !domainsSearched.has("mdc.edu"), `new college searched, MDC reused from saved results (${[...domainsSearched]})`);
ok((await page.locator(".jm-across thead th").count()) === 3, "all-colleges table: skill + 2 colleges");
ok((await page.locator(".jm-sentence").innerText()).includes("of the 2 colleges"), "across-colleges sentence");
await page.screenshot({ path: `${OUT}/7-all-colleges.png`, fullPage: true });
await page.getByRole("tab", { name: "Miami Dade College" }).click();
ok(await page.getByText(/Reused saved results for 4 skills/).first().isVisible(), "MDC says its results were reused");
const beforeFresh = calls.length;
await page.getByRole("button", { name: "Search again" }).click();
await page.waitForFunction(() => !document.querySelector(".jm-spinner"), null, { timeout: 30000 });
await page.getByRole("button", { name: "Search again" }).waitFor({ state: "visible" });
const freshDomains = new Set(calls.slice(beforeFresh).filter((c) => c.tools).map((c) => c.tools[0].allowed_domains[0]));
ok(freshDomains.has("mdc.edu") && freshDomains.has("broward.edu"), `"Search again" ignores saved results (${[...freshDomains]})`);
await page.getByRole("tab", { name: "Broward College" }).click();
ok(await page.getByText("Broward College:").isVisible(), "college tab shows its detail");
await page.setViewportSize({ width: 390, height: 860 });
await page.getByRole("tab", { name: "All colleges" }).click();
await page.waitForTimeout(300);
const overflow2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
ok(overflow2 <= 1 && (await page.locator(".jm-across").isVisible()), `phone: all-colleges table scrolls inside its box (${overflow2}px)`);
await page.screenshot({ path: `${OUT}/8-phone-all.png`, fullPage: true });

// One-click example runs all the way to results.
await page.setViewportSize({ width: 1440, height: 1000 });
// Start this example from nothing saved, so both colleges are really searched.
await page.evaluate(() => {
  localStorage.removeItem("varia.jobs.v1");
  indexedDB.deleteDatabase("varia-courses");
});
await page.reload({ waitUntil: "networkidle" });
const before2 = calls.length;
await page.getByRole("button", { name: /^Marketing/ }).click();
await page.locator(".jm-across").waitFor({ timeout: 30000 });
await page.waitForFunction(() => !document.querySelector(".jm-spinner"), null, { timeout: 30000 });
const exCalls = calls.slice(before2);
ok(exCalls.some((c) => JSON.stringify(c.system ?? "").includes("read a problem")), "marketing example read as a problem");
const exDomains = new Set(exCalls.filter((c) => c.tools).map((c) => c.tools[0].allowed_domains[0]));
ok(exDomains.has("mdc.edu") && exDomains.has("fiu.edu"), `marketing example searched MDC and FIU (${[...exDomains]})`);
await page.screenshot({ path: `${OUT}/9-example-results.png`, fullPage: true });

ok(!errors.length, `page errors: ${errors.join("; ")}`);
console.log("PASS jobs:", sentence, "· calls:", calls.length, "·", csvDl.suggestedFilename(), docDl.suggestedFilename());
await browser.close();
