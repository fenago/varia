// Turn captured steps (scripts/guides/capture.mjs) into a PDF guide per course, plus a thumbnail.
//   node scripts/guides/build-pdf.mjs <captureDir> [outDir=public/guides]
import { chromium } from "playwright";
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { COURSES } from "./courses.mjs";

const IN = process.argv[2];
const OUT = process.argv[3] || "public/guides";
mkdirSync(OUT, { recursive: true });
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const COLORS = { Instructor: "#2f5d86", Student: "#3d6b4d", Employer: "#8a5a12", College: "#5b3f86" };
const done = [];

const browser = await chromium.launch();
for (const slug of readdirSync(IN)) {
  const dir = `${IN}/${slug}`;
  if (!existsSync(`${dir}/steps.json`)) continue;
  const data = JSON.parse(readFileSync(`${dir}/steps.json`, "utf8"));
  const C = COURSES.find((c) => c.slug === slug);
  const img = (f) => `data:image/jpeg;base64,${readFileSync(`${dir}/${f}`).toString("base64")}`;
  const persp = [...new Set(data.steps.map((s) => s.perspective))];
  const NAMES = { p1: "Versions look different", p2: "Same skill measured", p3: "One rubric grades them all", p4: "Equally hard to read" };
  const GATE = { pass: "passed", fail: "did not pass", advisory: "estimated (advisory)", watch: "watch" };
  const checks = (data.report?.checks || []).map((c) => `<li><b>${esc(NAMES[String(c.p).toLowerCase()] || c.p)}</b> · ${esc(GATE[c.gate] || c.gate)} <span>(${esc(c.label)})</span></li>`).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  @page { size: 11in 8.5in; margin: 0.45in 0.5in; }
  * { box-sizing: border-box; }
  body { font-family: "Helvetica Neue", Arial, sans-serif; color: #1b1f24; margin: 0; }
  .page { page-break-after: always; height: 7.55in; display: flex; flex-direction: column; }
  .page:last-child { page-break-after: auto; }
  .brand { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #5a6b7d; }
  h1 { font-size: 34px; margin: 10px 0 6px; line-height: 1.1; }
  h2 { font-size: 22px; margin: 4px 0 6px; }
  .lead { font-size: 15px; line-height: 1.5; max-width: 8.6in; color: #2a333d; }
  .tag { display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #fff; padding: 3px 8px; border-radius: 3px; }
  .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin: 18px 0; }
  .meta div { border: 1px solid #d6dde5; padding: 10px 12px; }
  .meta b { display: block; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: #5a6b7d; margin-bottom: 4px; }
  .steps { columns: 2; font-size: 13px; line-height: 1.6; margin-top: 8px; }
  .steps li { break-inside: avoid; }
  .shot { flex: 1; min-height: 0; display: flex; align-items: flex-start; justify-content: center; margin-top: 8px; }
  .shot img { max-width: 100%; max-height: 100%; border: 1px solid #c9d2db; box-shadow: 0 2px 10px rgba(0,0,0,.08); }
  .head { display: flex; align-items: baseline; gap: 12px; }
  .num { font-size: 12px; color: #5a6b7d; margin-left: auto; }
  .text { font-size: 14px; line-height: 1.5; margin: 2px 0 0; max-width: 9.6in; }
  .marks { font-size: 12.5px; color: #3a4552; margin: 4px 0 0; }
  .marks span { display: inline-block; margin-right: 14px; }
  .marks i { font-style: normal; display: inline-block; width: 18px; height: 18px; border-radius: 50%; background: #e4572e; color: #fff; text-align: center; font-weight: 700; font-size: 11px; line-height: 18px; margin-right: 4px; }
  ul.checks { font-size: 13px; line-height: 1.6; padding-left: 18px; } ul.checks span { color: #5a6b7d; }
  .foot { font-size: 10.5px; color: #6b7785; margin-top: auto; }
  </style></head><body>
  <section class="page">
    <div class="brand">VARIA · Miami Dade College · Guides</div>
    <h1>Experience it yourself: ${esc(C.title)}</h1>
    <p class="lead">A step-by-step walk through VARIA for ${esc(C.professor)}, from loading the assignment you already give to verified evidence an employer can trust. Every screenshot comes from a real run on varia.cloud with ${esc(data.n)} versions, one per student. Numbered marks show exactly where to click.</p>
    <div class="meta">
      <div><b>Course</b>${esc(C.course)}</div>
      <div><b>Employer problem</b>${esc(C.employer)} (illustrative)</div>
      <div><b>Worry chosen</b>${esc(C.threatLabel)}</div>
    </div>
    <div>${persp.map((p) => `<span class="tag" style="background:${COLORS[p] || "#444"}">${esc(p)}</span>`).join(" ")} <span style="font-size:13px;color:#5a6b7d">· the perspectives in this guide</span></div>
    <ol class="steps">${data.steps.map((s) => `<li><b>${esc(s.perspective)}:</b> ${esc(s.title)}</li>`).join("")}</ol>
    ${checks ? `<h2 style="font-size:16px;margin-top:8px">This run's integrity checks</h2><ul class="checks">${checks}</ul>` : ""}
    <p class="foot">Employers, people and figures in this guide are invented for teaching. Students are fictional. Generated ${new Date().toISOString().slice(0, 10)} · varia.cloud/guides</p>
  </section>
  ${data.steps.map((s, i) => `<section class="page">
    <div class="head"><span class="tag" style="background:${COLORS[s.perspective] || "#444"}">${esc(s.perspective)}</span><h2>${esc(s.title)}</h2><span class="num">${i + 1} / ${data.steps.length}</span></div>
    <p class="text">${esc(s.text)}</p>
    ${s.marks.length ? `<p class="marks">${s.marks.map((m, k) => `<span><i>${k + 1}</i>${esc(m)}</span>`).join("")}</p>` : ""}
    <div class="shot"><img src="${img(s.file)}"></div>
  </section>`).join("")}
  </body></html>`;
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "load" });
  await page.pdf({ path: `${OUT}/varia-guide-${slug}.pdf`, width: "11in", height: "8.5in", printBackground: true });
  await page.close();
  // thumbnail: the most telling screenshot (the integrity report if present)
  const thumbStep = data.steps.find((s) => s.file.includes("report")) || data.steps[0];
  writeFileSync(`${OUT}/varia-guide-${slug}.jpg`, readFileSync(`${dir}/${thumbStep.file}`));
  done.push({ slug, steps: data.steps.length, perspectives: persp });
  console.log("built", slug, data.steps.length, "steps");
}
await browser.close();
writeFileSync(`${OUT}/index.json`, JSON.stringify(done, null, 2));
