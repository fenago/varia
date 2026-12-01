// QA for "Build a Canvas assignment": mocked Claude interview → preview → download → unzip and check.
//   npx vite --port 5199 &  then  node scripts/qa-canvas.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";

const BASE = process.argv[2] || "http://localhost:5199";
const OUT = process.argv[3] || "qa/canvas";
mkdirSync(OUT, { recursive: true });
const sse = (events) => events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join("");
const stream = (model, text) => {
  const msg = { id: "m", type: "message", role: "assistant", model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } };
  return sse([{ type: "message_start", message: msg }, { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } }, { type: "content_block_stop", index: 0 }, { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 50 } }, { type: "message_stop" }]);
};
const SPEC = {
  title: "Readmission Dashboard Audit", instructionsMarkdown: "## Purpose\nAudit a hospital dashboard.\n\n## What to submit\n- A 2-page memo (PDF or Word)\n- One chart\n\nYou'll be graded with the rubric below.",
  pointsPossible: 100, gradingType: "points", submissionTypes: ["online_upload"], allowedExtensions: ["pdf", "docx"],
  dueAt: "2027-02-12T23:59:00", unlockAt: null, lockAt: null, assignmentGroup: "Projects", allowedAttempts: 2, peerReviews: false,
  rubric: { title: "Audit memo rubric", useForGrading: true, criteria: [
    { description: "Quantitative reasoning", longDescription: "", ratings: [{ description: "Exemplary", longDescription: "", points: 40 }, { description: "Developing", longDescription: "", points: 20 }, { description: "Missing", longDescription: "", points: 0 }] },
    { description: "Data-definition critique", longDescription: "", ratings: [{ description: "Exemplary", longDescription: "", points: 30 }, { description: "Missing", longDescription: "", points: 0 }] },
    { description: "Recommendation", longDescription: "", ratings: [{ description: "Exemplary", longDescription: "", points: 30 }, { description: "Missing", longDescription: "", points: 0 }] },
  ] }, notes: "",
};
let turn = 0;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route("**/api/status", (r) => r.fulfill({ status: 200, headers: { "content-type": "application/json" }, body: JSON.stringify({ claude: true, github: true, deepgram: true, repo: "fenago/varia" }) }));
await page.route("**/api/anthropic/**", async (r) => {
  const body = r.request().postDataJSON();
  turn++;
  const out = turn === 1
    ? { reply: "Great. How many points is it worth, and when is it due?", spec: { ...SPEC, pointsPossible: 100, dueAt: null, rubric: null }, ready: false, missing: ["due date", "rubric"] }
    : { reply: "Here's the summary:\n- **100 points**, due **Fri, Feb 12, 2027 11:59 PM**\n- PDF or Word upload, 2 attempts\n- Rubric with 3 criteria\n\nAll set. Press **Download for Canvas**.", spec: SPEC, ready: true, missing: [] };
  return r.fulfill({ status: 200, headers: { "content-type": "text/event-stream" }, body: stream(body.model, JSON.stringify(out)) });
});
const ok = (c, m) => { if (!c) throw new Error(m); };
await page.goto(`${BASE}/canvas`, { waitUntil: "networkidle" });
await page.locator(".va-cb-composer textarea").fill("A capstone audit memo, 100 points, PDF or Word upload.");
await page.locator(".va-cb-composer textarea").press("Enter");
await page.getByText("How many points is it worth").waitFor({ timeout: 15000 });
await page.locator(".va-cb-composer textarea").fill("Due Feb 12 at midnight, 2 attempts, draft me a rubric. Looks good.");
await page.locator(".va-cb-composer textarea").press("Enter");
await page.getByText("All set").waitFor({ timeout: 15000 });
await page.getByText("Ready", { exact: true }).waitFor();
await page.screenshot({ path: `${OUT}/canvas-ready.png`, fullPage: true });
const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download for Canvas" }).click()]);
const file = `${OUT}/${dl.suggestedFilename()}`;
await dl.saveAs(file);
await page.getByText("Downloaded. Now import it into Canvas").waitFor();
await page.screenshot({ path: `${OUT}/canvas-downloaded.png` });
const zip = unzipSync(new Uint8Array(readFileSync(file)));
const names = Object.keys(zip);
const settings = strFromU8(zip[names.find((n) => n.endsWith("assignment_settings.xml"))]);
ok(names.includes("imsmanifest.xml") && names.includes("course_settings/rubrics.xml") && names.some((n) => n.startsWith("README")), "package files");
ok(/<points_possible>100(\.0)?<\/points_possible>/.test(settings), "points");
ok(/online_upload/.test(settings) && /pdf,docx/.test(settings), "submission + extensions");
ok(/<allowed_attempts>2<\/allowed_attempts>/.test(settings), "attempts");
ok(/2027-02-1[23]T/.test(settings), "due date");
console.log("PASS canvas builder:", dl.suggestedFilename(), names.length, "files; errors:", errors.length ? errors : "none");
await browser.close();
