import { describe, expect, it } from "vitest";
import { SURVEY_MODULES, surveyUrl } from "./modules";

describe("survey links", () => {
  it("fills {id} or appends vid, and refuses non-https links", () => {
    expect(surveyUrl("A", "R-1", { A: "https://x.qualtrics.com/jfe/form/SV_1?rid={id}" })).toBe("https://x.qualtrics.com/jfe/form/SV_1?rid=R-1");
    expect(surveyUrl("A", "R 1", { A: "https://forms.example.edu/s" })).toBe("https://forms.example.edu/s?vid=R%201");
    expect(surveyUrl("A", "R-1", { A: "https://forms.example.edu/s?a=1" })).toBe("https://forms.example.edu/s?a=1&vid=R-1");
    expect(surveyUrl("A", "R-1", { A: "javascript:alert(1)" })).toBeNull();
    expect(surveyUrl("A", "R-1", {})).toBeNull();
  });
  it("keeps the published scales whole", () => {
    const a = SURVEY_MODULES.find((m) => m.id === "A")!;
    expect(a.scales.find((s) => s.label.startsWith("Usability"))!.items).toHaveLength(10);
    expect(a.scales.find((s) => s.label.startsWith("Trust"))!.items).toHaveLength(12);
    expect(SURVEY_MODULES.map((m) => m.id)).toEqual(["A", "B1", "B2", "B3"]);
  });
});
