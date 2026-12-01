// QA for the Agents tab with no real keys: Playwright intercepts the site's own endpoints
// (/api/status, /api/anthropic, /api/knowledge, /api/speak — the Netlify Edge Functions that hold
// the keys) and answers with realistic canned responses, so the whole real browser code path runs:
// routing → experts (streaming) → debate → rebuttals → red team → synthesis → spoken summary,
// one-expert chat, Add knowledge (GitHub commit), and voice playback.
//
// Usage: start the dev server (npx vite --port 5199), then: node scripts/qa-agents.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] || "http://localhost:5199";
const OUT = process.argv[3] || "qa/agents";
mkdirSync(OUT, { recursive: true });

const calls = { anthropic: [], github: [], deepgram: [] };
let siteKeys = false; // what /api/status reports
const sse = (events) => events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join("");
const message = (model, content, extra = {}) => ({
  id: "msg_qa_" + Math.random().toString(36).slice(2), type: "message", role: "assistant", model, content,
  stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1200, output_tokens: 300, cache_read_input_tokens: 900, cache_creation_input_tokens: 0 }, ...extra,
});
function streamBody(model, text) {
  const msg = message(model, []);
  const parts = text.match(/.{1,40}/gs) || [text];
  return sse([
    { type: "message_start", message: { ...msg, usage: { input_tokens: 1200, output_tokens: 1 } } },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    ...parts.map((p) => ({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: p } })),
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 300 } },
    { type: "message_stop" },
  ]);
}
const systemText = (body) => (Array.isArray(body.system) ? body.system.map((b) => b.text).join("\n") : String(body.system || ""));
const agentOf = (sys) => (sys.match(/sign every answer `— ([^,]+),/i) || [])[1] || "?";

function anthropicReply(body) {
  const sys = systemText(body);
  const model = body.model;
  const userText = JSON.stringify(body.messages);
  if (sys.includes("Web app: routing step")) {
    return message(model, [{ type: "text", text: JSON.stringify({
      plan: "I'm bringing in Sofía for what the paper found, Anand for measurement, and Lena to turn it into a course plan.",
      experts: [
        { agent: "varia-research-expert", brief: "Summarize what the paper found about few-shot prompting, with tables." },
        { agent: "psychometrician", brief: "Say what it means for a high-stakes final and which gates to use." },
        { agent: "instructional-designer", brief: "Turn the recommendation into what the instructor does in Canvas." },
      ],
      red_team: true,
    }) }]);
  }
  if (sys.includes("Web app: debate round") || sys.includes("Web app: reply round")) {
    const names = ["varia-research-expert", "psychometrician", "instructional-designer"];
    const me = names.find((n) => sys.includes(`knowledge/${n}/`));
    const others = names.filter((n) => n !== me && userText.includes(n));
    const reply = sys.includes("reply round");
    return message(model, [{ type: "text", text: JSON.stringify({
      headline: reply ? "Holding my position with one change." : "Use structured CoT for high-stakes; few-shot fails P4.",
      exchanges: others.slice(0, 2).map((to, i) => ({ to, stance: reply ? "agree" : i === 0 ? "challenge" : "build", says: reply ? "Fair point; I'll cite Table 6 for the 2/9 pass rate." : i === 0 ? "Your 0.90 gate is the app's, not the paper's 0.70 — say which." : "Agree, and add the Flesch σ ≤ 8 release gate." })),
      revised: reply ? "Add the threshold source." : "No change",
    }) }]);
  }
  if (body.stream) {
    if (sys.includes("Web app: synthesis step")) {
      return { stream: streamBody(model, "## Executive summary\n- Use structured chain-of-thought for a high-stakes final.\n- Few-shot fails difficulty parity in 7 of 9 cells.\n- Next: Dr. Lee picks the strategy this week.\n\n```mermaid\nflowchart LR\n  A[\"Load assignment\"] --> B[\"Check blueprint\"] --> C[\"Make versions\"] --> D[\"Check versions\"] --> E[\"Release\"]\n```\n\n```chart\n{\"type\": \"bar\", \"title\": \"Joint score J by strategy\", \"labels\": [\"Zero-shot\", \"Structured CoT\", \"DPCG\", \"Few-shot\"], \"series\": [{\"name\": \"J\", \"values\": [0.867, 0.876, 0.819, 0.806]}], \"source\": \"paper §5, Table 2\"}\n```\n\n**Answer:** Use zero-shot or structured chain-of-thought for a high-stakes final; few-shot buys diversity but fails difficulty parity in 7 of 9 cells.\n\n**What the experts found**\n- Sofía (varia-research-expert): few-shot lowers equivalence by 0.130 (p = 0.004).\n- Anand (psychometrician): gate on P1, P2, P4 individually.\n- Lena (instructional-designer): release through Canvas with the rubric visible.\n\n**Next steps**\n1. Pick structured CoT — Dr. Lee — this week.\n\n— Marisol, Expert Team Orchestrator") };
    }
    if (sys.includes("Red Team Skeptic")) {
      return { stream: streamBody(model, "Verdict: Go with fixes. Weakest assumption: that the app's judge matches the paper's single set-level judge. Fix: say which thresholds.\n\n— Clarence, Red Team Skeptic") };
    }
    const who = agentOf(sys);
    return { stream: streamBody(model, `**Bottom line:** As ${who}, here is my memo on the question. Few-shot anchoring trades construct equivalence (0.838) for diversity (paper §5, Table 3).\n\n**Why**\n- Table 6: few-shot passes all checks in 2/9 cells.\n\nHANDOFF → psychometrician: confirm gates.\n\n— ${who}`) };
  }
  // non-streaming plain call: Marisol's spoken summary
  return message(model, [{ type: "text", text: "For a high-stakes final, I'd use structured chain-of-thought. It kept the same skill in every version and the reading level steady, while few-shot failed difficulty parity in seven of nine cells. Next step: Dr. Lee picks structured chain-of-thought for the spring final this week." }]);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));

await page.route("**/api/status", (route) =>
  route.fulfill({ status: 200, headers: { "content-type": "application/json" }, body: JSON.stringify({ claude: siteKeys, github: siteKeys, deepgram: siteKeys, repo: "fenago/varia", uploadCode: false }) }),
);
await page.route("**/api/anthropic/**", async (route) => {
  const body = route.request().postDataJSON();
  calls.urls = [...(calls.urls || []), route.request().url().replace(/^https?:\/\/[^/]+/, "")];
  calls.keyHeaders = [...(calls.keyHeaders || []), route.request().headers()["x-api-key"]];
  calls.systems = [...(calls.systems || []), (Array.isArray(body.system) ? body.system.map((b) => b.text).join("\n") : String(body.system || ""))];
  calls.anthropic.push({ model: body.model, stream: !!body.stream, effort: body.output_config?.effort, format: !!body.output_config?.format, cached: Array.isArray(body.system) && body.system.every((b) => b.cache_control), fallbacks: body.fallbacks, betaHeader: route.request().headers()["anthropic-beta"] });
  let r = anthropicReply(body);
  if (body.stream && !r.stream) r = { stream: streamBody(body.model, r.content.map((c) => c.text).join("")) };
  if (r.stream) return route.fulfill({ status: 200, headers: { "content-type": "text/event-stream", "access-control-allow-origin": "*" }, body: r.stream });
  return route.fulfill({ status: 200, headers: { "content-type": "application/json", "access-control-allow-origin": "*" }, body: JSON.stringify(r) });
});
await page.route("**/api/knowledge", async (route) => {
  const req = route.request();
  const b = req.postDataJSON();
  calls.github.push({ method: req.method(), agent: b.agent, kind: b.kind, title: b.title, content: String(b.content).slice(0, 80) });
  return route.fulfill({ status: 200, headers: { "content-type": "application/json" }, body: JSON.stringify({ path: `knowledge/${b.agent}/2026-12-01-qa-note.md`, url: "https://github.com/fenago/varia/blob/main/x.md" }) });
});
await page.route("**/api/speak", async (route) => {
  calls.deepgram.push({ voice: route.request().postDataJSON().voice });
  // 0.2 s of silence as WAV
  const sr = 8000, n = 1600, buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8); buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  return route.fulfill({ status: 200, headers: { "content-type": "audio/wav", "access-control-allow-origin": "*" }, body: buf });
});

const step = async (name, fn) => {
  try {
    await fn();
    console.log(`PASS ${name}`);
  } catch (e) {
    console.log(`FAIL ${name}: ${e.message.split("\n")[0]}`);
    await page.screenshot({ path: `${OUT}/fail-${name.replace(/\W+/g, "-")}.png`, fullPage: true });
  }
};

await step("home shows the video", async () => {
  await page.goto(`${BASE}/`);
  await page.waitForSelector("iframe[src*='player.mux.com']", { timeout: 15000 });
  await page.screenshot({ path: `${OUT}/01-home.png` });
});

await step("agents tab on a site without keys shows the notice", async () => {
  await page.goto(`${BASE}/agents`);
  await page.getByText("The team isn't connected to Claude on this site yet").waitFor({ timeout: 15000 });
  await page.getByRole("link", { name: "Agents" }).first().waitFor();
  await page.screenshot({ path: `${OUT}/02-agents-nokey.png` });
});

await step("settings shows the site's keys (nothing to paste)", async () => {
  siteKeys = true;
  await page.goto(`${BASE}/settings`);
  await page.getByText("Provided by this site").waitFor({ timeout: 15000 });
  await page.locator("#agent-keys").getByText("On", { exact: true }).nth(2).waitFor();
  await page.locator("#agent-keys").screenshot({ path: `${OUT}/03-settings-keys.png` });
});

await step("live view: full team run", async () => {
  await page.goto(`${BASE}/agents`);
  await page.locator(".ag-composer textarea").fill("What did the paper find about few-shot, and what should a high-stakes final use?");
  await page.locator(".ag-composer textarea").press("Enter");
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${OUT}/04-live-midrun.png` });
  await page.getByText("The team agrees").waitFor({ timeout: 90000 });
  await page.screenshot({ path: `${OUT}/05-live-done.png`, fullPage: true });
});

await step("visuals: diagram and chart render", async () => {
  await page.locator(".ag-mermaid svg").first().waitFor({ timeout: 30000 });
  await page.locator(".ag-chart svg").first().waitFor({ timeout: 10000 });
  await page.locator(".ag-live-final").screenshot({ path: `${OUT}/05b-visuals.png` });
  await page.evaluate(() => { localStorage.setItem("varia.theme", "dark"); document.documentElement.dataset.theme = "dark"; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/05c-dark.png` });
  await page.evaluate(() => { localStorage.setItem("varia.theme", "light"); document.documentElement.dataset.theme = "light"; });
});

await step("Marisol's spoken summary", async () => {
  await page.getByRole("button", { name: /Marisol's 15–30 second summary/ }).first().click();
  await page.getByText("Marisol's summary:").waitFor({ timeout: 20000 });
  await page.locator(".ag-live-final").screenshot({ path: `${OUT}/06-summary.png` });
});

await step("chat view: team thread", async () => {
  await page.getByRole("tab", { name: /Chat view/ }).click();
  await page.locator(".ag-composer textarea").fill("Same question, chat view.");
  await page.locator(".ag-composer textarea").press("Enter");
  await page.getByText("Combined answer from Marisol").waitFor({ timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/07-chat-view.png`, fullPage: true });
});

await step("one expert: Dr. Lee Twin chat", async () => {
  await page.getByRole("button", { name: /Dr. Lee Twin/ }).first().click();
  await page.locator(".ag-composer textarea").fill("What would you tell a dean who says different tests can't be fair?");
  await page.locator(".ag-composer textarea").press("Enter");
  await page.locator(".ag-msg.is-assistant .ag-md").first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/08-twin-chat.png` });
});

await step("edit the system prompt (this browser) and it is used", async () => {
  await page.locator(".ag-prompt > summary").first().click();
  const ta = page.locator(".ag-prompt-text").first();
  await ta.waitFor({ timeout: 15000 });
  await ta.fill((await ta.inputValue()) + "\n\nQA-MARKER: always answer in exactly three bullet points.");
  await page.getByRole("button", { name: "Try in this browser" }).click();
  await page.getByText("edited in this browser").first().waitFor();
  const before = calls.anthropic.length;
  calls.lastSystem = "";
  await page.locator(".ag-composer textarea").fill("Quick check.");
  await page.locator(".ag-composer textarea").press("Enter");
  await page.waitForFunction(() => document.querySelectorAll(".ag-msg.is-assistant").length >= 2, null, { timeout: 30000 });
  if (!(calls.systems || []).slice(before).some((t) => t.includes("QA-MARKER"))) throw new Error("edited prompt not sent");
  await page.locator(".ag-prompt").first().screenshot({ path: `${OUT}/08b-prompt-editor.png` });
  await page.getByRole("button", { name: "Reset to default" }).click();
});

await step("add knowledge commits to GitHub", async () => {
  await page.getByRole("button", { name: /Add knowledge to Dr. Lee Twin/ }).click();
  await page.fill("input[id^='kt-']", "QA note");
  await page.fill("textarea[id^='kn-']", "A test note from QA.");
  await page.getByRole("button", { name: /Save to Dr. Lee Twin's knowledge/ }).click();
  await page.getByText("Saved to Dr. Lee Twin's knowledge folder").waitFor({ timeout: 15000 });
  await page.locator(".ag-knowledge").screenshot({ path: `${OUT}/09-knowledge.png` });
});

await step("mobile layout", async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/agents`);
  await page.waitForSelector(".ag-app");
  await page.screenshot({ path: `${OUT}/10-mobile.png`, fullPage: false });
});

console.log("\nAnthropic calls:", calls.anthropic.length);
const by = {};
for (const c of calls.anthropic) {
  const k = `${c.model} stream=${c.stream} structured=${c.format} effort=${c.effort} cached=${c.cached} fallbacks=${c.fallbacks ?? "-"} beta=${c.betaHeader ?? "-"}`;
  by[k] = (by[k] || 0) + 1;
}
console.log(by);
console.log("GitHub:", JSON.stringify(calls.github, null, 1));
console.log("Deepgram calls:", calls.deepgram.length, calls.deepgram[0] || "");
console.log("Claude URLs:", [...new Set(calls.urls || [])], "x-api-key sent by browser:", [...new Set(calls.keyHeaders || [])]);
console.log("Errors:", errors.length ? errors : "none");
await browser.close();
