// The site's Claude proxy (netlify/edge-functions/anthropic.ts) only forwards allowlisted
// models. Every model the app can request must be on that list.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MODEL_CATALOG } from "@shared/models";

const root = resolve(__dirname, "../../..");
const proxy = readFileSync(resolve(root, "netlify/edge-functions/anthropic.ts"), "utf8");
const allow = new Set([...proxy.slice(proxy.indexOf("ALLOWED_MODELS"), proxy.indexOf("]);")).matchAll(/"(claude-[a-z0-9-]+)"/g)].map((m) => m[1]));

describe("Claude proxy allowlist", () => {
  it("covers every model in the generator/judge pickers", () => {
    const ids = MODEL_CATALOG.map((m) => m.id);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(allow, id).toContain(id);
  });
  it("covers the expert team's models", () => {
    const agents = readFileSync(resolve(root, "src/agents/claude.ts"), "utf8");
    const line = agents.split("\n").find((l) => l.includes("const MODEL_IDS"))!;
    for (const m of line.matchAll(/"(claude-[a-z0-9-]+)"/g)) expect(allow, m[1]).toContain(m[1]);
  });
});
