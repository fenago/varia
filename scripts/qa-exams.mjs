// QA for "Exam versions" (/exams): sample exam → check → plan → mocked Claude versions + checks →
// results, Word + Canvas downloads, the team drawer, after-the-exam fairness, phone + dark screenshots.
//   npx vite --port 5198 &  then  node scripts/qa-exams.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";

const BASE = process.argv[2] || "http://localhost:5198";
const OUT = process.argv[3] || "qa/exams";
mkdirSync(OUT, { recursive: true });
const sse = (events) => events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join("");
const stream = (model, text) => {
  const msg = { id: "m", type: "message", role: "assistant", model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } };
  return sse([{ type: "message_start", message: msg }, { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } }, { type: "content_block_stop", index: 0 }, { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 50 } }, { type: "message_stop" }]);
};
const textOf = (body) => body.messages.map((m) => (typeof m.content === "string" ? m.content : m.content.map((b) => b.text ?? "").join("\n"))).join("\n");
const sys = (body) => (typeof body.system === "string" ? body.system : (body.system ?? []).map((b) => b.text).join("\n"));
let calls = { write: 0, check: 0 };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 950 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => d.accept());
await page.route("**/api/status", (r) => r.fulfill({ status: 200, headers: { "content-type": "application/json" }, body: JSON.stringify({ claude: true, github: true, deepgram: true, repo: "fenago/varia" }) }));
await page.route("**/api/anthropic/**", async (r) => {
  const body = r.request().postDataJSON();
  const s = sys(body), t = textOf(body);
  let out;
  if (/fair alternate versions/.test(s)) {
    calls.write++;
    const orig = JSON.parse(t.split("Original question:\n")[1].split("\n")[0]);
    const n = Number(/Write (\d+) new version/.exec(t)[1]);
    out = { versions: Array.from({ length: n }, (_, k) => ({ ...orig, stem: `${orig.stem.replace(/\d+/, (d) => String(Number(d) + k + 2))}`, numericAnswer: orig.numericAnswer === null ? null : orig.numericAnswer + k + 1 })) };
  } else if (/independently review/.test(s)) {
    calls.check++;
    const n = Number(/Review all (\d+) versions/.exec(t)[1]);
    const isMatching = /"type":"matching"/.test(t);
    out = { checks: Array.from({ length: n }, (_, i) => ({ version: i + 1, sameSkill: isMatching && i === 0 ? 0.8 : 0.97, difficulty: "same", answerCorrect: true, issue: isMatching && i === 0 ? "Pairs are easier to guess than the original's." : "" })) };
  } else {
    out = { title: "x", course: "", instructions: "", questions: [], notes: "" };
  }
  return r.fulfill({ status: 200, headers: { "content-type": "text/event-stream" }, body: stream(body.model, JSON.stringify(out)) });
});
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); };

await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await page.getByText("What brings you here?").waitFor();
await page.screenshot({ path: `${OUT}/0-front-door.png` });
await page.getByRole("link", { name: /I teach a course/ }).click();
await page.getByRole("heading", { name: "Upload your exam" }).waitFor();
await page.screenshot({ path: `${OUT}/1-upload.png`, fullPage: true });
await page.getByRole("button", { name: /College Algebra quiz/ }).click();
await page.getByRole("heading", { name: "Check what VARIA understood" }).waitFor();
ok((await page.locator(".ex-qrow").count()) === 7, "7 questions listed");
await page.locator(".ex-qrow").first().getByRole("button", { name: "Edit" }).click();
await page.locator(".ex-editor select").first().waitFor();
await page.screenshot({ path: `${OUT}/2-check-edit.png`, fullPage: true });
await page.getByRole("button", { name: "Cancel" }).click();
await page.getByRole("button", { name: /Looks right/ }).click();
await page.getByRole("heading", { name: "Choose your versions" }).waitFor();
await page.screenshot({ path: `${OUT}/3-plan.png`, fullPage: true });
await page.getByRole("button", { name: /Make my 4 versions/ }).click();
await page.locator(".ex-status").waitFor({ timeout: 30000 });
const status = await page.locator(".ex-status h2").innerText();
ok(/1 question needs a look/.test(status), "status names the flagged matching question: " + status);
ok(calls.write >= 8 && calls.check >= 8, `calls made (write ${calls.write}, check ${calls.check})`);
await page.screenshot({ path: `${OUT}/4-results.png`, fullPage: true });

// Word download
let [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Download 4 versions \(Word\)/ }).click()]);
let file = `${OUT}/${dl.suggestedFilename()}`;
await dl.saveAs(file);
let zip = unzipSync(new Uint8Array(readFileSync(file)));
let names = Object.keys(zip);
ok(names.filter((n) => /Version [A-D]\.docx$/.test(n)).length === 4 && names.some((n) => /Answer keys/.test(n)) && names.includes("Who gets which version.csv"), "word zip contents: " + names.join(" | "));
const who = strFromU8(zip["Who gets which version.csv"]).split("\n");
ok(who.length === 25 && who[1].endsWith(",A") && who[2].endsWith(",B"), "assignment sheet rotates");

// Canvas download
[dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download for Canvas" }).click()]);
file = `${OUT}/${dl.suggestedFilename()}`;
await dl.saveAs(file);
zip = unzipSync(new Uint8Array(readFileSync(file)));
names = Object.keys(zip);
ok(names.includes("imsmanifest.xml") && names.filter((n) => /\.xml$/.test(n)).length >= 5, "canvas zip: " + names.join(" | "));
await page.getByText("How to put it in Canvas").waitFor();

// Fix the flagged question: use the original in version B
const flagged = page.locator(".ex-across.is-warn").first();
await flagged.getByRole("button", { name: "Use original" }).first().click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/5-after-fix.png`, fullPage: true });

// Team drawer opens with exam starters (no agent run here)
await page.getByRole("button", { name: "Ask the team" }).click();
await page.getByText("How many versions should I make?").waitFor({ timeout: 15000 });
await page.screenshot({ path: `${OUT}/6-team-drawer.png` });
await page.getByRole("button", { name: "Close the team panel" }).click();

// After the exam
await page.getByRole("button", { name: /Check fairness after the exam/ }).click();
await page.getByRole("heading", { name: "After the exam" }).waitFor();
await page.getByText("Or paste the scores").click();
const rows = ["version,score", ...["A", "B", "C", "D"].flatMap((v, k) => [78, 82, 85, 74, 90, 69].map((s) => `${v},${s - (v === "C" ? 14 : 0)}`))];
await page.locator("textarea").fill(rows.join("\n"));
await page.getByRole("button", { name: "Use these scores" }).click();
await page.getByText("One version ran harder").waitFor();
await page.screenshot({ path: `${OUT}/7-after.png`, fullPage: true });
await page.getByRole("button", { name: /Back to the versions/ }).click();

// Refresh keeps the work
await page.reload({ waitUntil: "networkidle" });
await page.locator(".ex-status").waitFor();

// Phone + dark
await page.setViewportSize({ width: 390, height: 844 });
await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
await page.waitForTimeout(200);
const sw = await page.evaluate(() => document.documentElement.scrollWidth);
ok(sw <= 392, "no sideways scroll on phone: " + sw);
await page.screenshot({ path: `${OUT}/8-phone-dark.png`, fullPage: true });
await page.goto(`${BASE}/programs`, { waitUntil: "networkidle" });
await page.screenshot({ path: `${OUT}/9-programs-phone-dark.png`, fullPage: true });

console.log("PASS exams:", `write ${calls.write}, check ${calls.check}; errors:`, errors.length ? errors : "none");
await browser.close();
