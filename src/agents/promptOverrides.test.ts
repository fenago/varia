import { clearOverride, effectivePrompt, setLocalOverride } from "./promptOverrides";

const DEF = "# Agent\n\nYou are Sofía. Answer in 400 words.";
const FULL = `${DEF}\n\n## Running in the VARIA app\n\n## Your preloaded skills\n<skill>…</skill>`;

describe("effectivePrompt", () => {
  afterEach(() => clearOverride("varia-research-expert"));

  it("returns the generated prompt when there is no edit", () => {
    expect(effectivePrompt("varia-research-expert", FULL, DEF)).toBe(FULL);
  });
  it("swaps only the instructions and keeps skills and knowledge", () => {
    setLocalOverride("varia-research-expert", "You are Sofía. Answer in 100 words.");
    const out = effectivePrompt("varia-research-expert", FULL, DEF);
    expect(out.startsWith("You are Sofía. Answer in 100 words.")).toBe(true);
    expect(out).toContain("## Your preloaded skills");
    expect(out).not.toContain("Answer in 400 words");
  });
  it("drops a shared edit once the site ships it as the default", () => {
    setLocalOverride("varia-research-expert", DEF, true);
    expect(effectivePrompt("varia-research-expert", FULL, DEF)).toBe(FULL);
    // and it was cleared
    expect(effectivePrompt("varia-research-expert", FULL, DEF)).toBe(FULL);
  });
});
