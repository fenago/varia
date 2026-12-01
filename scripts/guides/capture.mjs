// Capture annotated, step-by-step screenshots of one course going through VARIA, from four
// perspectives: instructor, student, employer and the college (oversight). Runs against the
// live site (the site's own Claude key pays; 3 versions per course).
//
//   node scripts/guides/capture.mjs <slug> [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { COURSES } from "./courses.mjs";

const slug = process.argv[2];
const BASE = process.argv[3] || "https://varia.cloud";
const OUT = (process.argv[4] || "guides-out") + "/" + slug;
const C = COURSES.find((c) => c.slug === slug);
if (!C) throw new Error(`Unknown course ${slug}`);
mkdirSync(OUT, { recursive: true });

const W = 1440, H = 900;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const steps = []; // { file, perspective, title, text, marks: [labels] }
const log = (...a) => console.log(`[${slug}]`, ...a);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

async function go(p) {
  await page.goto(BASE + p, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
}
const ws = () => page.evaluate(() => JSON.parse(localStorage.getItem("varia.workspace.v1")).state);

/** Draw numbered callouts on the page (viewport coordinates), take a screenshot, record the step. */
async function shot(p, { perspective, title, text, marks = [], scrollTo, full = false, target = page }) {
  if (scrollTo) await scrollTo.first().scrollIntoViewIfNeeded().catch(() => {});
  await target.waitForTimeout(350);
  const boxes = [];
  for (const m of marks) {
    const el = m.loc.first();
    if (!(await el.count())) { log("mark not found:", m.label); continue; }
    const b = await el.boundingBox();
    if (b) boxes.push({ ...b, label: m.label, side: m.side || "auto" });
  }
  await target.evaluate((boxes) => {
    document.querySelectorAll(".gd-ann").forEach((e) => e.remove());
    const vw = window.innerWidth, vh = window.innerHeight;
    const placed = [];
    const overlaps = (a) => placed.some((b) => !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y));
    boxes.forEach((b, i) => {
      // clip to the viewport; skip marks that aren't on screen
      const x1 = Math.max(4, b.x), y1 = Math.max(4, b.y), x2 = Math.min(vw - 4, b.x + b.width), y2 = Math.min(vh - 4, b.y + b.height);
      if (x2 - x1 < 8 || y2 - y1 < 8) return;
      const pad = 5;
      const box = { x: x1 - pad, y: y1 - pad, w: x2 - x1 + pad * 2, h: y2 - y1 + pad * 2 };
      const r = document.createElement("div");
      r.className = "gd-ann";
      Object.assign(r.style, { position: "fixed", left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px`, border: "3px solid #e4572e", borderRadius: "6px", boxShadow: "0 0 0 4px rgba(228,87,46,.16)", zIndex: 99998, pointerEvents: "none" });
      document.body.appendChild(r);
      const n = document.createElement("div");
      n.className = "gd-ann";
      n.textContent = String(i + 1);
      Object.assign(n.style, { position: "fixed", left: `${Math.max(2, box.x - 14)}px`, top: `${Math.max(2, box.y - 14)}px`, width: "28px", height: "28px", borderRadius: "50%", background: "#e4572e", color: "#fff", font: "700 15px/28px system-ui, sans-serif", textAlign: "center", zIndex: 99999, boxShadow: "0 2px 6px rgba(0,0,0,.25)", pointerEvents: "none" });
      document.body.appendChild(n);
      // label: try right, left, above, below, then inside the top-right corner
      const t = document.createElement("div");
      t.className = "gd-ann";
      t.textContent = b.label;
      Object.assign(t.style, { position: "fixed", maxWidth: "260px", background: "#1f2a37", color: "#fff", font: "600 13.5px/1.35 system-ui, sans-serif", padding: "7px 10px", borderRadius: "6px", zIndex: 99999, boxShadow: "0 4px 14px rgba(0,0,0,.25)", pointerEvents: "none", left: "0px", top: "0px" });
      document.body.appendChild(t);
      const lw = t.offsetWidth, lh = t.offsetHeight, g = 12;
      const cands = [
        { x: box.x + box.w + g, y: box.y },
        { x: box.x - lw - g, y: box.y },
        { x: box.x + 18, y: box.y - lh - g },
        { x: box.x + 18, y: box.y + box.h + g },
        { x: box.x + box.w - lw - 8, y: box.y + 8 },
      ];
      const fits = (c) => c.x >= 4 && c.y >= 4 && c.x + lw <= vw - 4 && c.y + lh <= vh - 4;
      const pick = cands.find((c) => fits(c) && !overlaps({ x: c.x, y: c.y, w: lw, h: lh })) || cands.find(fits) || cands[4];
      t.style.left = `${Math.min(Math.max(4, pick.x), vw - lw - 4)}px`;
      t.style.top = `${Math.min(Math.max(4, pick.y), vh - lh - 4)}px`;
      placed.push({ x: pick.x, y: pick.y, w: lw, h: lh });
    });
  }, boxes);
  const n = String(steps.length + 1).padStart(2, "0");
  const file = `${n}-${p}.jpg`;
  await target.screenshot({ path: `${OUT}/${file}`, type: "jpeg", quality: 82, fullPage: full });
  await target.evaluate(() => document.querySelectorAll(".gd-ann").forEach((e) => e.remove()));
  steps.push({ file, perspective, title, text, marks: boxes.map((b) => b.label) });
  log("shot", file);
}

const opt = async (name, fn) => {
  try { await fn(); } catch (e) { log(`optional step "${name}" skipped:`, e.message.split("\n")[0]); }
};

const files = [
  { name: `${C.slug}-assignment.md`, mimeType: "text/markdown", buffer: Buffer.from(C.assignment) },
  { name: `${C.slug}-model-answer.md`, mimeType: "text/markdown", buffer: Buffer.from(C.answer) },
  { name: "class-list.csv", mimeType: "text/csv", buffer: Buffer.from("name,email\n" + C.roster.map((r) => `"${r[0]}",${r[1]}`).join("\n") + "\n") },
];

try {
  // ---------------- Instructor ----------------
  await go("/import");
  await page.evaluate(() => { localStorage.removeItem("varia.workspace.v1"); });
  await go("/import");

  const sw = page.locator("[data-walk='upload-own']").getByRole("button", { name: /Switch to this/ });
  if (await sw.count()) { await sw.click(); await page.waitForTimeout(600); }
  const drop = page.locator(".va-drop").first();
  await shot("load", {
    perspective: "Instructor", title: "Step 1 · Load the assignment you already give",
    text: `Open Load your assignment and drop in the files you already use: the assignment sheet with its rubric, your model answer and, if you have one, a class list (CSV). Word, PDF or plain text all work. Nothing to rewrite.`,
    marks: [{ loc: drop, label: "Drop the assignment, model answer and class list here" }], scrollTo: drop,
  });
  await page.locator('input[type="file"]').first().setInputFiles(files);
  await page.getByText("Here is what we found").waitFor({ timeout: 240000 });
  await page.waitForTimeout(800);
  const found = page.locator(".blueprint").filter({ has: page.getByText("Here is what we found") }).last();
  await shot("found", {
    perspective: "Instructor", title: "Step 1 · VARIA reads your files",
    text: `VARIA reads the files and pulls out the competency, the four rubric criteria with their levels, your model answer and the ${C.roster.length} students. Check it quickly; you can fix anything in the next step.`,
    marks: [{ loc: found, label: "What VARIA found: the skill, the rubric, your model answer" }, { loc: page.getByRole("button", { name: /Looks right, continue/ }), label: "Looks right? Continue" }],
    scrollTo: page.getByRole("button", { name: /Looks right, continue/ }),
  });
  await page.getByRole("button", { name: /Looks right, continue/ }).click();
  await page.waitForURL("**/blueprint", { timeout: 15000 });
  // Put this guide's course on the workspace so every page shows it.
  const [code, ...rest] = C.course.split(" · ");
  await page.evaluate(({ code, title }) => {
    const raw = JSON.parse(localStorage.getItem("varia.workspace.v1"));
    if (!raw) return;
    raw.state.course = { ...raw.state.course, code, title, term: "Spring 2027" };
    localStorage.setItem("varia.workspace.v1", JSON.stringify(raw));
  }, { code, title: rest.join(" · ").replace(/ \(.*\)$/, "") });
  await go("/blueprint");
  await page.waitForTimeout(800);
  await shot("blueprint", {
    perspective: "Instructor", title: "Step 2 · Check what we found",
    text: `This is the blueprint: what every version must keep the same. The rubric criteria and the skills they measure never change between students; only the surface (names, numbers, setting) will vary.`,
    marks: [{ loc: page.locator("[data-walk='rubric']"), label: "The rubric every version is graded with" }, { loc: page.locator("[data-walk='continue-check']").or(page.locator("[data-walk='continue-found']")), label: "Continue when it's right" }],
    scrollTo: page.locator("[data-walk='rubric']"),
  });
  const cont = page.locator("[data-walk='continue-check']").or(page.locator("[data-walk='continue-found']"));
  if (await cont.count()) await cont.first().click(); else await go("/generate");
  await page.waitForURL("**/generate", { timeout: 15000 }).catch(() => go("/generate"));
  await page.waitForTimeout(800);
  // threat profile
  const threat = page.locator("label").filter({ hasText: C.threat }).first();
  await threat.click();
  const all = page.getByRole("button", { name: new RegExp(`All ${C.roster.length} students`) });
  if (await all.count()) await all.click(); else await page.getByRole("button", { name: /^3$/ }).first().click();
  await page.waitForTimeout(400);
  await shot("generate", {
    perspective: "Instructor", title: "Step 3 · Make the versions",
    text: `Say what worries you most and VARIA picks the prompting strategy the research supports: "${C.threatLabel}". Choose how many versions (here, one per student: ${C.roster.length}) and press Make the versions.`,
    marks: [{ loc: threat, label: "What worries you most?" }, { loc: all.or(page.getByRole("button", { name: /^3$/ })), label: "One version per student" }, { loc: page.locator("[data-walk='make']"), label: "Make the versions" }],
    scrollTo: threat,
  });
  await page.locator("[data-walk='make']").click();
  // confirm dialog (only for samples) — not expected for an uploaded assignment
  const yes = page.getByRole("button", { name: /Yes, run it for real|Yes, spend/ });
  if (await yes.count()) await yes.click();
  await page.waitForTimeout(12000);
  await shot("making", {
    perspective: "Instructor", title: "Step 3 · Watch the versions being written and checked",
    text: `Claude writes each version, then a second model checks that every version measures the same skill at the same reading level. Progress and cost show as it runs; you can leave the page and come back.`,
    marks: [],
  });
  await page.waitForURL("**/report", { timeout: 900000 });
  await page.waitForTimeout(1500);
  // If any version failed, log why and let VARIA make the missing ones (up to twice).
  for (let attempt = 0; attempt < 2; attempt++) {
    const stx = await ws();
    const rx = stx.runs.find((r) => r.id === stx.activeRunId);
    const bad = (rx?.variants || []).filter((v) => !v.text || v.error);
    const missing = (rx?.n ?? 0) - (rx?.variants || []).filter((v) => v.text && !v.error).length;
    if (!missing) break;
    log("missing versions:", missing, JSON.stringify(bad.map((v) => ({ id: v.id, error: v.error }))).slice(0, 600), "run error:", rx?.error ?? "-");
    const mk = page.getByRole("button", { name: /Make the missing ones/ });
    if (!(await mk.count())) break;
    await mk.click();
    await page.waitForTimeout(5000);
    await page.waitForFunction(() => {
      const st = JSON.parse(localStorage.getItem("varia.workspace.v1")).state;
      const r = st.runs.find((x) => x.id === st.activeRunId);
      return r && ["complete", "partial", "failed", "cancelled"].includes(r.status);
    }, null, { timeout: 600000, polling: 2000 }).catch(() => {});
    await go("/report");
  }
  // If the checks block release, show it, let VARIA fix the named versions, and show the result.
  for (let attempt = 0; attempt < 2; attempt++) {
    const fix = page.getByRole("button", { name: /Fix the named versions/ });
    if (!(await fix.count())) break;
    if (attempt === 0) await shot("not-ready", {
      perspective: "Instructor", title: "Step 4 · When a check fails, VARIA says which versions and fixes them",
      text: `Here one check didn't pass: some versions drifted from the skill the rubric grades. VARIA won't release them as they are. Press Fix the named versions and it rewrites just those, then checks the whole set again. (Release anyway is there too, but it needs a written reason that goes on the record.)`,
      marks: [{ loc: page.locator(".blueprint").filter({ hasText: /Not ready/ }).first(), label: "Not ready: VARIA names the problem" }, { loc: fix, label: "Fix the named versions" }],
      scrollTo: fix,
    });
    await fix.click();
    await page.waitForTimeout(6000);
    await page.waitForFunction(() => {
      const st = JSON.parse(localStorage.getItem("varia.workspace.v1")).state;
      const r = st.runs.find((x) => x.id === st.activeRunId);
      return r && ["complete", "partial", "failed", "cancelled"].includes(r.status);
    }, null, { timeout: 900000, polling: 3000 }).catch(() => {});
    await go("/report");
  }
  const checks = page.locator(".blueprint").filter({ hasText: /The four checks/i }).last();
  const releasable = (await page.getByRole("button", { name: /^Release \d+ versions$/ }).count()) > 0;
  if (releasable) {
    await shot("report", {
      perspective: "Instructor", title: "Step 4 · Check the versions",
      text: `The integrity report shows the four checks from the research: the versions look different, measure the same skill, can be graded with one rubric, and are equally hard to read. Release is offered because the checks pass.`,
      marks: [{ loc: page.locator("[data-walk='release']"), label: "Ready to release: press Release" }, { loc: checks, label: "The four integrity checks, with their numbers" }],
      scrollTo: page.locator("[data-walk='release']"),
    });
  } else {
    await shot("report", {
      perspective: "Instructor", title: "Step 4 · Still short? Release with a written reason, or fix again",
      text: `After the fixes, one version was still just below the "same skill" bar. You can press Fix again, edit that version yourself, or release anyway with a written reason. For this walkthrough we release with a reason, which goes on the record and shows up in the college's compliance console.`,
      marks: [{ loc: page.getByRole("button", { name: /Release (all \d+ )?anyway/ }).first(), label: "Release anyway (needs a reason)" }, { loc: checks, label: "The four integrity checks, with their numbers" }],
      scrollTo: page.getByRole("button", { name: /Release (all \d+ )?anyway/ }).first(),
    });
  }
  const st1 = await ws();
  const run = st1.runs.find((r) => r.id === st1.activeRunId);
  // a peek at two versions side by side
  const showBtn = page.getByRole("button", { name: /^Show$/ }).first();
  if (await showBtn.count()) {
    await showBtn.click();
    await page.waitForTimeout(600);
    const tbl = page.locator("table").last();
    await shot("versions", {
      perspective: "Instructor", title: "Step 4 · Read any version",
      text: `Each student's version keeps the rubric and the skill but changes the surface: the organisation, the people and, where it makes sense, the figures. Open any version to read it in full.`,
      marks: [{ loc: tbl, label: "One row per student version" }], scrollTo: tbl,
    });
  }
  // release
  const releaseBtn = page.getByRole("button", { name: /^Release \d+ versions$/ });
  if (await releaseBtn.count()) await releaseBtn.click();
  else {
    await page.getByRole("button", { name: /Release (all \d+ )?anyway/ }).first().click();
    await page.locator("textarea").last().fill("Guide walkthrough: releasing to show the rest of the flow.");
    await page.getByRole("button", { name: /Release with this reason/ }).click();
  }
  await page.waitForTimeout(1500);
  await go("/roster");
  const links = page.locator("[data-walk='student-links']");
  await shot("release", {
    perspective: "Instructor", title: "Step 5 · Release to students",
    text: `Each student gets a private link to their own version. Post the links in Canvas or send them by email; students don't need an account.`,
    marks: [{ loc: links, label: "Copy every student's private link at once" }, { loc: page.locator("button, a").filter({ hasText: /· v-\d+/ }).first(), label: "Or one student at a time" }], scrollTo: links,
  });
  const first = page.locator("button, a").filter({ hasText: /· v-\d+/ }).first();
  await first.click();
  const link = await page.locator(".va-copyfield input, input[readonly]").last().inputValue();
  const variantId = link.split("/task/")[1].split("#")[0];
  const st2 = await ws();
  const v = st2.runs.find((r) => r.id === st2.activeRunId).variants.find((x) => x.id === variantId);
  const student = st2.roster.students.find((s) => s.id === v.studentId);
  const surname = student.name.split(",")[0];

  // ---------------- Student ----------------
  const sctx = await browser.newContext({ viewport: { width: W, height: H } });
  const sp = await sctx.newPage();
  await sp.goto(link.startsWith("http") ? link : BASE + link, { waitUntil: "networkidle" });
  await sp.waitForTimeout(800);
  const task = sp.getByText(/your task/i).first();
  await shot("student-task", {
    perspective: "Student", title: "The student opens their own version",
    text: `${student.name.split(",").reverse().join(" ").trim()} opens the link and sees only their version and the rubric: no model answer, no scores, no one else's task. Their classmates' versions ask for the same skill in a different setting, so copying an answer doesn't help.`,
    marks: [{ loc: task, label: "Their own version of the task" }], scrollTo: task, target: sp,
  });
  await sctx.close();

  // ---------------- Instructor: grade ----------------
  await go("/roster");
  const submission = `${C.answer.replace(/^#.*\n/, "").slice(0, 1400)}`;
  await page.locator('[data-testid="submissions-input"]').setInputFiles([{ name: `${surname}_submission.txt`, mimeType: "text/plain", buffer: Buffer.from(submission) }]);
  await page.getByRole("button", { name: /Import matched files/ }).waitFor({ timeout: 15000 });
  const imp = page.getByRole("button", { name: /Import matched files/ });
  await shot("submissions", {
    perspective: "Instructor", title: "Step 6 · Collect the work",
    text: `Download the submissions from Canvas and drop them here. VARIA matches each file to the student by name, so every answer is graded against that student's own version.`,
    marks: [{ loc: imp, label: "Files matched to students by name" }], scrollTo: imp,
  });
  await imp.click();
  await page.waitForTimeout(800);
  await go(`/grade/${variantId}`);
  await page.getByRole("button", { name: /^Suggest scores$/ }).click();
  await page.waitForSelector("text=/Suggested by/", { timeout: 240000 });
  await page.waitForTimeout(600);
  const apply = page.getByRole("button", { name: /Apply suggestions/ });
  await shot("grade", {
    perspective: "Instructor", title: "Step 6 · Grade with suggested scores",
    text: `VARIA suggests a level for each rubric criterion with a one-sentence reason. You decide: apply the suggestions, change any score, and save. You stay the grader.`,
    marks: [{ loc: page.getByText(/Suggested by/).first(), label: "Suggested levels, with reasons" }, { loc: apply, label: "Apply, adjust, then save" }],
    scrollTo: page.getByText(/Suggested by/).first(),
  });
  await apply.click();
  await page.getByRole("button", { name: /Save score/ }).click();
  await page.waitForTimeout(800);

  // ---------------- Evidence + employer ----------------
  await go(`/evidence/${variantId}`);
  await page.getByRole("button", { name: /^Issue record$/ }).click();
  await page.waitForSelector("text=/VR-\\d{4}-\\d{4}/", { timeout: 15000 });
  const sign = page.getByRole("button", { name: /^Sign record$/ });
  if (await sign.count()) { await sign.click(); await page.waitForTimeout(1500); }
  const rec = page.locator("[data-walk='record']");
  await shot("evidence", {
    perspective: "Student", title: "The student's evidence record",
    text: `The graded work becomes a signed evidence record: the task, the rubric scores and who validated the assessment. The student owns it and can share it or export it as an Open Badges 3.0 credential.`,
    marks: [{ loc: rec.or(page.getByText(/VR-\d{4}-\d{4}/)), label: "Signed record of demonstrated skill" }],
    scrollTo: rec.or(page.getByText(/VR-\d{4}-\d{4}/)),
  });
  const st3 = await ws();
  const record = st3.evidenceRecords.find((r) => r.variantId === variantId);
  await go(`/verify/${record.id}`);
  await page.getByText("Record verified").first().waitFor({ timeout: 15000 });
  await shot("verify", {
    perspective: "Employer", title: "An employer verifies the record",
    text: `An employer who receives the record can verify it in one click: the signature proves it came from the college and hasn't been changed. No phone calls, no transcripts.`,
    marks: [{ loc: page.getByText("Record verified").first(), label: "Verified: issued by the college, unchanged" }],
  });
  await opt("employer", async () => {
  await go("/employer");
  await shot("employer-validation", {
    perspective: "Employer", title: "Employers validate the rubric once",
    text: `Before release, the employer partner checks that the rubric reflects what they hire for. They do this once per assessment, not once per student.`,
    marks: [{ loc: page.locator("h1, h2, h3, h4, h5, h6").first(), label: "Employer validation" }],
  });
  });

  // ---------------- College oversight ----------------
  await opt("console", async () => {
  await go("/console");
  await shot("console", {
    perspective: "College", title: "The college monitors every release",
    text: `The compliance console shows every run across courses: whether each passed its integrity checks, who released what, and any release made with a written reason. The thresholds are versioned and set by the college.`,
    marks: [{ loc: page.locator("h1, h2, h3, h4, h5, h6").first(), label: "Institution-wide view of every run" }],
  });
  });

  writeFileSync(`${OUT}/steps.json`, JSON.stringify({ course: C.slug, title: C.title, courseName: C.course, employer: C.employer, threat: C.threatLabel, n: run?.variants?.length ?? C.roster.length, report: run ? { joint: run.report?.joint, releasable: run.report?.releasable, checks: run.report && Object.values(run.report.checks).map((c) => ({ p: c.property, gate: c.gate, label: c.metricLabel })) } : null, cost: run?.usage?.costUsd ?? null, steps }, null, 2));
  log("done", steps.length, "steps; errors:", errors.length ? errors.slice(0, 3) : "none");
} catch (e) {
  log("FAILED:", e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/zz-fail.jpg`, type: "jpeg", quality: 70, fullPage: true }).catch(() => {});
  writeFileSync(`${OUT}/steps.partial.json`, JSON.stringify(steps, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
}
