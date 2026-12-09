import { describe, expect, it } from "vitest";
import { cleanSkillName, computeDepths, describeFromSource, findCycle, nameOverlap, repairCycles, slug, stagesByDepth, toPassages, topologicalOrder, type LGLink, type LGSkill } from "./graph";

const POSTING = `Junior Data Analyst
Coralline Freight & Logistics
What you'll do:
- Pull shipment data with SQL (SELECT, JOIN, GROUP BY).
- Build weekly on-time dashboards in Power BI.
- Explain findings to dispatchers in plain language.
Requirements:
- Associate degree or equivalent.
We offer great benefits.`;

const L = (from: string, to: string, confidence = 0.9): LGLink => ({ from, to, justification: "", confidence });
const S = (id: string, difficulty = 5, depth = 0): LGSkill => ({ id, name: id, description: "", bloom: "apply", difficulty, depth, passageIds: ["p1"], kind: "technical", required: true });

describe("passages", () => {
  const ps = toPassages(POSTING);
  it("numbers each line, drops bullets and keeps headings as titles", () => {
    expect(ps.map((p) => p.id)).toEqual(["p1", "p2", "p3", "p4", "p5", "p6", "p7"]);
    expect(ps[2]).toEqual({ id: "p3", text: "Pull shipment data with SQL (SELECT, JOIN, GROUP BY).", title: "What you'll do" });
    expect(ps[5].title).toBe("Requirements");
  });
});

describe("names (LearnGraph rules)", () => {
  it("tidies filler words and merges near-duplicate names", () => {
    expect(cleanSkillName("understanding variance calculation")).toBe("Variance");
    expect(nameOverlap("Power BI dashboards", "Power BI dashboard")).toBe(1);
    expect(nameOverlap("SQL joins", "SQL subqueries")).toBeLessThan(0.75);
    expect(nameOverlap("SQL queries", "Power BI dashboards")).toBe(0);
  });
  it("makes unique ids", () => {
    const t = new Set<string>();
    expect([slug("SQL joins", t), slug("SQL joins", t)]).toEqual(["sql-joins", "sql-joins-2"]);
  });
  it("describes a skill with the source's own sentence", () => {
    expect(describeFromSource("Power BI dashboards", toPassages(POSTING))).toBe("Build weekly on-time dashboards in Power BI.");
  });
});

describe("order, depth and loops", () => {
  const skills = [S("sql"), S("dash", 8), S("explain")];
  it("orders prerequisites first and computes depth", () => {
    const g = { skills, links: [L("sql", "dash"), L("dash", "explain")] };
    expect(topologicalOrder(g)).toEqual(["sql", "dash", "explain"]);
    expect([...computeDepths(g)!.values()]).toEqual([0, 1, 2]);
  });
  it("finds a loop and removes the least certain link in it", () => {
    const links = [L("sql", "dash", 0.9), L("dash", "explain", 0.8), L("explain", "sql", 0.4), L("sql", "sql")];
    expect(findCycle({ skills, links })).not.toBeNull();
    const r = repairCycles(skills, links);
    expect(r.links.map((l) => `${l.from}>${l.to}`)).toEqual(["sql>dash", "dash>explain"]);
    expect(r.removed.map((x) => `${x.link.from}>${x.link.to}`)).toEqual(["sql>sql", "explain>sql"]);
  });
  it("on a tie, removes the link from a harder skill to an easier one", () => {
    const r = repairCycles(skills, [L("sql", "dash", 0.7), L("dash", "sql", 0.7)]);
    expect(r.removed[0].link).toMatchObject({ from: "dash", to: "sql" });
  });
  it("groups skills into stages by depth", () => {
    expect(stagesByDepth([S("a", 5, 0), S("b", 5, 2), S("c", 5, 0)]).map((st) => st.map((s) => s.id))).toEqual([["a", "c"], [], ["b"]]);
  });
});
