// Build step for the Agents tab: read the expert team from this repository and write two files.
//
//   src/agents/generated/team.json     -> names, personas, domains, models, voices (small, in the main bundle)
//   src/agents/generated/prompts.json  -> the research pack and every agent's full system prompt
//                                         (large; loaded only when the Agents tab is opened)
//
// Sources: .claude/agents/*.md, .claude/skills/*/SKILL.md, knowledge/<agent>/, docs/team/,
// paper/paper_final.md, docs/team/expert-roster.md (domains).
// The same files drive the Claude Code agents, so the app and Claude Code stay in step.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src", "agents", "generated");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const TEXT_EXT = new Set([".md", ".txt", ".csv", ".json", ".html"]);

/** Minimal frontmatter parser for this project's simple YAML (scalars, quoted strings, string lists). */
function frontmatter(text) {
  if (!text.startsWith("---\n")) return { data: {}, content: text };
  const end = text.indexOf("\n---", 4);
  const raw = text.slice(4, end);
  const data = {};
  let key = null;
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    if (line.startsWith("  - ") && key) {
      (data[key] ||= []).push(line.slice(4).trim());
      continue;
    }
    const i = line.indexOf(":");
    if (i < 0) continue;
    key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1).replace(/\\"/g, '"');
    data[key] = val === "" ? [] : val;
  }
  return { data, content: text.slice(end + 4).replace(/^\n/, "") };
}

const walk = (dir, base = dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => {
      const full = path.join(dir, e.name);
      return e.isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join("/")];
    })
    .sort();

const RESEARCH = [
  ["docs/team/README.md", read("docs", "team", "README.md")],
  ["docs/team/context.md", read("docs", "team", "context.md")],
  ["docs/team/varia-app.md", read("docs", "team", "varia-app.md")],
  ["docs/team/varia-explainer-video.md", read("docs", "team", "varia-explainer-video.md")],
  ["docs/team/people.md", read("docs", "team", "people.md")],
  ["docs/team/decision-log.md", read("docs", "team", "decision-log.md")],
  ["paper/paper_final.md", read("paper", "paper_final.md")],
];
const research = RESEARCH.map(([p, t]) => `<document path="${p}">\n${t.trim()}\n</document>`).join("\n\n");

const WEB_NOTE = `## Running in the VARIA app (Agents tab)

You are answering inside the VARIA web app, not Claude Code. You have **no tools**: you can't read or write files, run code, call other agents or search the web. Everything you would normally read is already included in full: the research pack (docs/team/ and the VARIA paper), your preloaded skills, and every document in your knowledge folder. Treat them as already read and cite them by path (for example \`paper/paper_final.md §5, Table 3\` or \`knowledge/<agent>/file.md\`). Where a fact needs checking online, say "not verified" and how to verify it. Where a method says to save a file to \`deliverables/\`, put the content in your answer instead. Use HANDOFF lines for other experts as usual; the user can ask them in the app. Keep answers focused: a memo of about 400 words unless the user asks for more.

## Visuals (the app draws them)

Don't write a wall of text. Unless the reply is a quick one- or two-sentence answer, open with "## Executive summary": 2 to 4 short bullets with the bottom line, why, and the next step, so the reader sees what matters first. Then the detail in short sections and bullets, and a visual where it genuinely helps the reader:
- **Table** (Markdown) for options, comparisons, criteria, roles or trade-offs.
- **Diagram** for a process, workflow, decision, timeline or plan: a fenced \`\`\`mermaid block (flowchart LR/TD, timeline, gantt, sequenceDiagram or quadrantChart). Keep it under about 15 nodes, put labels with punctuation in double quotes, and no styling or click directives.
- **Chart** for numbers: a fenced \`\`\`chart block holding JSON only, for example
  {"type": "bar", "title": "Joint score J by strategy", "unit": "", "labels": ["Zero-shot", "Few-shot"], "series": [{"name": "J", "values": [0.867, 0.806]}], "source": "paper §5, Table 2"}
  type is "bar", "hbar", "line" or "pie"; every series has one number per label. Chart only numbers you can cite (give "source"); never invent data to fill a chart.
Usually one visual per answer, at most two; none for a short factual reply.`;

// Domains from the roster: | A06 | `name` | **Persona — Title** | Domain | model | ... |
const domains = {};
const rosterOrder = {};
for (const line of read("docs", "team", "expert-roster.md").split("\n")) {
  const m = line.match(/^\| A\d+ \| `([a-z0-9-]+)` \| \*\*.+?\*\* \| ([^|]+) \|/);
  if (m) {
    domains[m[1]] = m[2].trim();
    rosterOrder[m[1]] = Object.keys(rosterOrder).length;
  }
}

const team = [];
const prompts = {};
const bodies = {}; // each agent's own instructions (the editable part), without skills or knowledge
for (const file of fs.readdirSync(path.join(ROOT, ".claude", "agents")).filter((f) => f.endsWith(".md")).sort()) {
  const { data, content } = frontmatter(read(".claude", "agents", file));
  const name = data.name;
  if (!name) continue;
  const title = (content.match(/^# (.+)$/m) || [])[1] || name;
  const persona = (content.match(/Your name is \*\*(.+?)\*\*/) || [])[1] || title;
  const voice = (content.match(/- \*\*Voice:\*\* (.+)/) || [])[1] || "";
  const style = (content.match(/- \*\*Working style:\*\* (.+)/) || [])[1] || "";
  const skillNames = Array.isArray(data.skills) ? data.skills : [];

  const skills = skillNames.map((s) => {
    const p = path.join(ROOT, ".claude", "skills", s, "SKILL.md");
    if (!fs.existsSync(p)) throw new Error(`Agent ${name}: skill ${s} not found (${p})`);
    // In the web app agents have no tools, so a skill's one-level references/*.md files are inlined.
    const refDir = path.join(ROOT, ".claude", "skills", s, "references");
    const refs = fs.existsSync(refDir)
      ? fs.readdirSync(refDir).filter((f) => f.endsWith(".md")).sort()
          .map((f) => `<reference path="references/${f}">\n${fs.readFileSync(path.join(refDir, f), "utf8").trim()}\n</reference>`)
      : [];
    return `<skill name="${s}">\n${[frontmatter(fs.readFileSync(p, "utf8")).content.trim(), ...refs].join("\n\n")}\n</skill>`;
  });

  const kdir = path.join(ROOT, "knowledge", name);
  const kfiles = fs.existsSync(kdir) ? walk(kdir) : [];
  const knowledge = kfiles.map((f) => {
    const rel = `knowledge/${name}/${f}`;
    return TEXT_EXT.has(path.extname(f).toLowerCase())
      ? `<document path="${rel}">\n${fs.readFileSync(path.join(kdir, f), "utf8").trim()}\n</document>`
      : `<document path="${rel}">(binary file, not available in the web app)</document>`;
  });

  bodies[name] = content.trim();
  prompts[name] = [
    content.trim(),
    WEB_NOTE,
    "## Your preloaded skills",
    ...skills,
    `## Your knowledge folder (knowledge/${name}/)`,
    ...(knowledge.length ? knowledge : ["(empty)"]),
  ].join("\n\n");

  team.push({
    name,
    persona,
    title,
    domain: domains[name] || "Other",
    model: typeof data.model === "string" ? data.model : "sonnet",
    color: typeof data.color === "string" ? data.color : "blue",
    description: data.description || "",
    voice,
    style,
    skills: skillNames,
    knowledge: kfiles,
  });
}

// Sidebar order follows the roster (docs/team/expert-roster.md), not the file names.
team.sort((a, b) => (rosterOrder[a.name] ?? 999) - (rosterOrder[b.name] ?? 999));

if (!prompts.orchestrator) throw new Error("orchestrator agent not found in .claude/agents/");

fs.mkdirSync(OUT, { recursive: true });
const write = (file, obj) => {
  const p = path.join(OUT, file);
  fs.writeFileSync(p, JSON.stringify(obj) + "\n");
  return `${path.relative(ROOT, p)} (${Math.round(fs.statSync(p).size / 1024)} KB)`;
};
console.log(`Team: ${team.length} agents\n  ${write("team.json", team)}\n  ${write("prompts.json", { research, agents: prompts, bodies })}`);
