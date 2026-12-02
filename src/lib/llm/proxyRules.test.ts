// The site's Claude proxy lets tools through only when every tool is a capped, domain-limited
// web search / web fetch server tool (netlify/shared/proxyRules.ts). These tests pin that rule.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { checkProxyTools, checkDomainEntry, isAllowedHost, MAX_WEB_TOOL_USES } from "../../../netlify/shared/proxyRules.ts";
import { researchTools } from "@lib/jobs/tools";

const search = (over: Record<string, unknown> = {}) => ({
  type: "web_search_20260209",
  name: "web_search",
  max_uses: 5,
  allowed_domains: ["mdc.edu", "flscns.fldoe.org"],
  allowed_callers: ["direct"],
  ...over,
});
const fetchTool = (over: Record<string, unknown> = {}) => ({
  type: "web_fetch_20260209",
  name: "web_fetch",
  max_uses: 4,
  max_content_tokens: 8000,
  allowed_domains: ["mdc.edu"],
  allowed_callers: ["direct"],
  ...over,
});

describe("proxy tool rules", () => {
  it("lets ordinary tool-free requests through", () => {
    expect(checkProxyTools({})).toBeNull();
    expect(checkProxyTools({ tools: [] })).toBeNull();
  });

  it("accepts a capped, domain-limited web search and web fetch", () => {
    expect(checkProxyTools({ tools: [search()] })).toBeNull();
    expect(checkProxyTools({ tools: [search(), fetchTool()] })).toBeNull();
    expect(checkProxyTools({ tools: [search({ type: "web_search_20250305", allowed_callers: undefined })] })).toBeNull();
    expect(checkProxyTools({ tools: [search({ allowed_domains: ["www.mdc.edu/catalog", "fldoe.org"] })] })).toBeNull();
  });

  it("accepts exactly the tools the /jobs page sends", () => {
    for (const model of ["claude-opus-5-5", "claude-haiku-4-5"] as const) {
      expect(checkProxyTools({ tools: researchTools(model, "mdc.edu") as unknown[] })).toBeNull();
    }
  });

  it("rejects client tools and other server tools", () => {
    expect(checkProxyTools({ tools: [{ name: "lookup", description: "x", input_schema: { type: "object" } }] })).toMatch(/Only web search/);
    expect(checkProxyTools({ tools: [{ type: "code_execution_20260521", name: "code_execution" }] })).toMatch(/Only web search/);
    expect(checkProxyTools({ tools: [{ type: "bash_20250124", name: "bash" }] })).toMatch(/Only web search/);
    expect(checkProxyTools({ tools: [search(), { name: "x", input_schema: {} }] })).toMatch(/Only web search/);
    expect(checkProxyTools({ tools: [search({ type: "web_search_20260318" })] })).toMatch(/Only web search/);
    expect(checkProxyTools({ tools: "web_search" })).toMatch(/list/);
    expect(checkProxyTools({ tools: [null] })).toMatch(/not an object/);
  });

  it("rejects MCP servers and containers", () => {
    expect(checkProxyTools({ mcp_servers: [] })).toMatch(/MCP/);
    expect(checkProxyTools({ container: "c1", tools: [search()] })).toMatch(/Container/);
  });

  it("requires and caps max_uses", () => {
    expect(checkProxyTools({ tools: [search({ max_uses: undefined })] })).toMatch(/max_uses/);
    expect(checkProxyTools({ tools: [search({ max_uses: MAX_WEB_TOOL_USES + 1 })] })).toMatch(/max_uses/);
    expect(checkProxyTools({ tools: [search({ max_uses: 0 })] })).toMatch(/max_uses/);
    expect(checkProxyTools({ tools: [search({ max_uses: 2.5 })] })).toMatch(/max_uses/);
    expect(checkProxyTools({ tools: [search({ max_uses: MAX_WEB_TOOL_USES })] })).toBeNull();
    expect(checkProxyTools({ tools: [fetchTool({ max_content_tokens: 500_000 })] })).toMatch(/max_content_tokens/);
  });

  it("requires allowed_domains, all on the allowlist", () => {
    expect(checkProxyTools({ tools: [search({ allowed_domains: undefined })] })).toMatch(/allowed_domains is required/);
    expect(checkProxyTools({ tools: [search({ allowed_domains: [] })] })).toMatch(/allowed_domains is required/);
    expect(checkProxyTools({ tools: [search({ allowed_domains: ["mdc.edu", "example.com"] })] })).toMatch(/example\.com/);
    expect(checkProxyTools({ tools: [fetchTool({ allowed_domains: ["evil.com"] })] })).toMatch(/evil\.com/);
    expect(checkProxyTools({ tools: [search({ allowed_domains: Array(11).fill("mdc.edu") })] })).toMatch(/At most/);
  });

  it("rejects look-alike, wildcard and scheme domains", () => {
    expect(checkDomainEntry("mdc.edu")).toBeNull();
    expect(checkDomainEntry("www.mdc.edu")).toBeNull();
    expect(checkDomainEntry("flscns.fldoe.org/cns")).toBeNull();
    for (const bad of ["mdc.edu.evil.com", "example.com", "fldoe.org.evil.com", "https://mdc.edu", "*.mdc.edu", "mdc.edu?x=1", "MDC.EDU ", "", "edu", "mdc.edu/a b"]) {
      expect(checkDomainEntry(bad), bad).not.toBeNull();
    }
    expect(checkDomainEntry(42)).not.toBeNull();
    expect(isAllowedHost("catalog.mdc.edu")).toBe(true);
    expect(isAllowedHost("valenciacollege.edu")).toBe(true);
    expect(isAllowedHost("catalog.broward.edu")).toBe(true);
    expect(isAllowedHost("edu")).toBe(false);
    expect(isAllowedHost("evil.com")).toBe(false);
    expect(isAllowedHost("edu.evil.com")).toBe(false);
    expect(isAllowedHost("xfldoe.org")).toBe(false);
  });

  it("requires direct calls and rejects extra fields", () => {
    expect(checkProxyTools({ tools: [search({ allowed_callers: undefined })] })).toMatch(/allowed_callers/);
    expect(checkProxyTools({ tools: [search({ allowed_callers: ["code_execution_20260120"] })] })).toMatch(/allowed_callers/);
    expect(checkProxyTools({ tools: [search({ blocked_domains: ["x.com"] })] })).toMatch(/blocked_domains/);
    expect(checkProxyTools({ tools: [search({ user_location: { type: "approximate" } })] })).toMatch(/user_location/);
    expect(checkProxyTools({ tools: [fetchTool({ citations: { enabled: true } })] })).toMatch(/citations/);
    expect(checkProxyTools({ tools: [search({ name: "search" })] })).toMatch(/named web_search/);
  });

  it("allows one tool of each kind", () => {
    expect(checkProxyTools({ tools: [search(), search()] })).toMatch(/Only one web_search/);
    expect(checkProxyTools({ tools: [search(), fetchTool(), search()] })).toMatch(/At most/);
  });

  it("is wired into the edge function and the old blanket rejection is gone", () => {
    const proxy = readFileSync(resolve(__dirname, "../../../netlify/edge-functions/anthropic.ts"), "utf8");
    expect(proxy).toContain('from "../shared/proxyRules.ts"');
    expect(proxy).toMatch(/const toolError = checkProxyTools\(body\);\s*\n\s*if \(toolError\) return json\(400/);
    // The other guards are still there.
    expect(proxy).toContain("sameOrigin(req)");
    expect(proxy).toContain('sub !== "/v1/messages"');
    expect(proxy).toContain("ALLOWED_MODELS.has(body.model)");
    expect(proxy).toContain("body.max_tokens > MAX_TOKENS");
  });
});
