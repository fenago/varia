/** Send a LearnGraph skill map to "Skills to courses", keeping Bloom levels and prerequisites. */
import { BLOOM, type LGGraph } from "./graph";
import type { JobSkill, SourceKind } from "../jobs/types";

export function toJobSkills(g: LGGraph): JobSkill[] {
  const idOf = new Map(g.skills.map((s, i) => [s.id, `s${i + 1}`]));
  return g.skills.map((s, i) => {
    const prereqs = g.links.filter((l) => l.to === s.id).map((l) => idOf.get(l.from)!).filter(Boolean);
    return {
      id: `s${i + 1}`,
      name: s.name,
      description: s.description,
      kind: s.kind,
      required: s.required,
      quote: s.description,
      bloom: BLOOM.indexOf(s.bloom) + 1,
      ...(prereqs.length ? { prereqs } : {}),
    };
  });
}

/** LearnGraph's own SkillGraph JSON (version 1), so the map opens in the LearnGraph app too. */
export function toLearnGraphJson(g: LGGraph): string {
  return JSON.stringify(
    {
      version: 1,
      chapterId: (g.title || "source").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "source",
      skills: g.skills.map((s) => ({ id: s.id, name: s.name, aliases: [], description: s.description, bloom: s.bloom, difficulty: s.difficulty, depth: s.depth, passageIds: s.passageIds.map((p) => `s1.${p}`), createdBy: "model" })),
      links: g.links.map((l) => ({ from: l.from, to: l.to, kind: "prerequisite", justification: l.justification, confidence: l.confidence, createdBy: "model" })),
    },
    null,
    2,
  );
}

export type { SourceKind };
