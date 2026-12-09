import { describe, expect, it } from "vitest";
import { bloomName, clampBloom, hasGraph, learningStages, linkPrereqs } from "./learngraph";
import type { JobSkill } from "./types";

const sk = (id: string, name: string, extra: Partial<JobSkill> = {}): JobSkill => ({ id, name, description: "", kind: "technical", required: true, quote: "", ...extra });

describe("LearnGraph layer", () => {
  it("names and clamps Bloom levels", () => {
    expect(bloomName(3)).toBe("Apply");
    expect(bloomName(undefined)).toBe("");
    expect(clampBloom(4.2)).toBe(4);
    expect(clampBloom(9)).toBeUndefined();
  });
  it("links prerequisites by name, ignoring unknown names and self-links", () => {
    const out = linkPrereqs([sk("s1", "SQL queries"), sk("s2", "Data pipeline")], [["Data pipeline"], ["sql queries", "Spanish", "Data pipeline"]]);
    expect(out[0].prereqs).toEqual(["s2"]);
    expect(out[1].prereqs).toEqual(["s1"]);
  });
  it("orders skills into learning stages and survives cycles and removed skills", () => {
    const skills = [sk("a", "A", { prereqs: ["b"], bloom: 6 }), sk("b", "B", { bloom: 2 }), sk("c", "C", { prereqs: ["gone"] }), sk("d", "D", { prereqs: ["a"] })];
    expect(learningStages(skills).map((st) => st.map((s) => s.id))).toEqual([["b", "c"], ["a"], ["d"]]);
    const cyc = [sk("x", "X", { prereqs: ["y"] }), sk("y", "Y", { prereqs: ["x"] })];
    expect(learningStages(cyc).flat()).toHaveLength(2);
  });
  it("knows when skills carry the layer", () => {
    expect(hasGraph([sk("a", "A")])).toBe(false);
    expect(hasGraph([sk("a", "A", { bloom: 3 })])).toBe(true);
  });
});
