/** The /axim skill map: what was pasted and the LearnGraph result, kept in this browser. */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LGGraph } from "./graph";
import type { SourceKind } from "./extract";

interface LGState {
  kind: SourceKind;
  text: string;
  graph: LGGraph | null;
  /** Where the user dragged skills on the map (by skill id); cleared when a new map is built. */
  positions: Record<string, { x: number; y: number }>;
  set: (p: Partial<Omit<LGState, "set">>) => void;
}

const storage = createJSONStorage(() => {
  try {
    localStorage.setItem("__lg_probe", "1");
    localStorage.removeItem("__lg_probe");
    return localStorage;
  } catch {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  }
});

export const useLearnGraph = create<LGState>()(
  persist((set) => ({ kind: "job", text: "", graph: null, positions: {}, set: (p) => set(p) }), {
    name: "varia.learngraph.v1",
    version: 2,
    migrate: (old) => ({ positions: {}, ...(old as object) }) as never,
    storage,
    partialize: ({ set: _s, ...rest }) => rest,
  }),
);
