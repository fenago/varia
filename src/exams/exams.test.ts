import { describe, expect, it } from "vitest";
import { assemble, answerKey, assignmentSheet, neighbourProof, parseRoster, questionStatus, shuffleChoices, versionCount, versionLabel } from "./versions";
import { fairnessReport, fTail, parseScores } from "./fairness";
import { fromWire, structuralProblems, toWire } from "./wire";
import { DEFAULT_PLAN, type ExamQuestion } from "./types";
import { SAMPLE_EXAMS } from "./samples";

const mc: ExamQuestion = {
  id: "q1",
  type: "multiple_choice",
  points: 2,
  skill: "Solve a linear equation",
  difficulty: "easy",
  stem: "Solve 2x + 3 = 11.",
  choices: [
    { text: "x = 4", correct: true },
    { text: "x = 7", correct: false },
    { text: "x = 3", correct: false },
    { text: "None of the above", correct: false },
  ],
};

describe("versions", () => {
  it("labels A…Z then AA", () => {
    expect(versionLabel(0)).toBe("A");
    expect(versionLabel(25)).toBe("Z");
    expect(versionLabel(26)).toBe("AA");
  });
  it("counts versions by mode and caps at 40", () => {
    expect(versionCount({ ...DEFAULT_PLAN, mode: "rotate", versions: 4 })).toBe(4);
    expect(versionCount({ ...DEFAULT_PLAN, mode: "per-student", students: 90 })).toBe(40);
  });
  it("shuffles choices deterministically and keeps 'None of the above' last", () => {
    const a = shuffleChoices(mc, "B:q1");
    expect(a).toEqual(shuffleChoices(mc, "B:q1"));
    expect(a.choices![3].text).toBe("None of the above");
    expect(a.choices!.filter((c) => c.correct)).toHaveLength(1);
  });
  it("keeps version A untouched and reports neighbour-proofing", () => {
    const copies = { q1: [mc, { ...mc, stem: "Solve 2x + 5 = 13.", choices: mc.choices!.map((c, i) => ({ ...c, text: ["x = 4", "x = 9", "x = 5", "None of the above"][i] })) }] };
    const vs = assemble([mc], copies, { q1: [undefined, { sameSkill: 1, difficulty: "same", answerCorrect: true, issue: "" }] }, { ...DEFAULT_PLAN, versions: 2 });
    expect(vs[0].questions[0]).toBe(mc);
    expect(vs.map((v) => v.label)).toEqual(["A", "B"]);
    expect(neighbourProof(vs)).not.toBeNull();
    expect(answerKey(mc)).toBe("A");
  });
  it("flags a wrong key and a harder version", () => {
    const vs = assemble([mc], { q1: [mc, mc, mc] }, { q1: [undefined, { sameSkill: 0.95, difficulty: "harder", answerCorrect: true, issue: "" }, { sameSkill: 1, difficulty: "same", answerCorrect: false, issue: "Key should be C" }] }, { ...DEFAULT_PLAN, versions: 3, change: { ...DEFAULT_PLAN.change, choiceOrder: false } });
    const s = questionStatus(mc, vs);
    expect(s.light).toBe("look");
    expect(s.reasons.join(" ")).toMatch(/harder/);
    expect(s.reasons.join(" ")).toMatch(/answer key looks wrong/);
  });
  it("assigns versions round-robin and reads a pasted roster", () => {
    const roster = parseRoster("Name\nAna Diaz\nBo Li, 12\nCy Ng");
    expect(roster).toEqual(["Ana Diaz", "Bo Li", "Cy Ng"]);
    const vs = assemble([mc], {}, {}, { ...DEFAULT_PLAN, versions: 2, roster });
    expect(assignmentSheet({ ...DEFAULT_PLAN, versions: 2, roster }, vs).map((r) => r.version)).toEqual(["A", "B", "A"]);
  });
});

describe("wire", () => {
  it("round-trips and finds structural problems", () => {
    const back = fromWire(toWire(mc), "q1");
    expect(back.choices).toEqual(mc.choices);
    expect(structuralProblems({ ...mc, choices: mc.choices!.map((c) => ({ ...c, correct: false })) })).toContain("No answer is marked correct.");
    expect(structuralProblems({ ...mc, choices: mc.choices!.slice(0, 3) }, mc)[0]).toMatch(/3 choices/);
  });
});

describe("fairness after the exam", () => {
  it("F tail matches known values", () => {
    expect(fTail(3.89, 2, 12)).toBeCloseTo(0.05, 2);
    expect(fTail(0, 3, 20)).toBe(1);
  });
  it("reads a CSV and calls equal versions fair", () => {
    const csv = "student,version,score\n" + ["A", "B", "C", "D"].flatMap((v) => [70, 80, 90, 75, 85].map((s, i) => `s${v}${i},${v},${s + (i % 2)}`)).join("\n");
    const { rows } = parseScores(csv);
    expect(rows).toHaveLength(20);
    const r = fairnessReport(rows, 100);
    expect(r.verdict).toBe("fair");
  });
  it("calls a clearly harder version uneven", () => {
    const rows = [
      ...[80, 82, 85, 79, 81, 84, 83, 80].map((score) => ({ version: "A", score })),
      ...[62, 65, 60, 64, 63, 61, 66, 60].map((score) => ({ version: "B", score })),
    ];
    const r = fairnessReport(rows, 100);
    expect(r.verdict).toBe("uneven");
    expect(r.stats.find((s) => s.version === "B")!.adjust).toBeGreaterThan(8);
  });
  it("says too few when a version has under 3 scores", () => {
    expect(fairnessReport([{ version: "A", score: 1 }, { version: "B", score: 2 }], 10).verdict).toBe("too-few");
  });
});

describe("samples", () => {
  it("every sample question is structurally sound", () => {
    for (const ex of SAMPLE_EXAMS) for (const q of ex.exam.questions) expect(structuralProblems(q), `${ex.id} ${q.id}`).toEqual([]);
  });
});
