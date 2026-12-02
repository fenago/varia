/**
 * "Ask the team" on any page: VARIA's synthetic employees (AI experts) in a side panel.
 * You watch Marisol route the question, the experts answer and challenge each other, and one combined answer.
 * The page passes what's on screen as context, so answers are about *this* exam / step.
 */
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { Users, X } from "lucide-react";
import type { LiveRun } from "./LiveView";
import type { StarterGroup } from "./Composer";
import "./agents.css";

const LiveView = lazy(() => import("./LiveView"));

/** Each drawer keeps its own conversation (by key) while you move between pages. */
const useDrawerRuns = create<{ runs: Record<string, LiveRun[]>; set: (key: string, fn: (rs: LiveRun[]) => LiveRun[]) => void }>((set) => ({
  runs: {},
  set: (key, fn) => set((s) => ({ runs: { ...s.runs, [key]: fn(s.runs[key] ?? []) } })),
}));

export function TeamDrawer({ storeKey, context, starters, title = "Ask the team", intro }: { storeKey: string; context: () => string; starters?: StarterGroup[]; title?: string; intro?: string }) {
  const [open, setOpen] = useState(false);
  const runs = useDrawerRuns((s) => s.runs[storeKey]) ?? [];
  const setAll = useDrawerRuns((s) => s.set);
  const setRuns = useMemo(() => (fn: (rs: LiveRun[]) => LiveRun[]) => setAll(storeKey, fn), [setAll, storeKey]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {!open && (
        <button type="button" className="ag-drawer-fab" onClick={() => setOpen(true)} aria-haspopup="dialog">
          <Users size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>{title}</span>
        </button>
      )}
      {open && (
        <div className="ag-drawer-backdrop" onClick={() => setOpen(false)}>
          <aside className="ag-drawer" role="dialog" aria-modal="false" aria-label={title} onClick={(e) => e.stopPropagation()}>
            <header className="ag-drawer-head">
              <div>
                <b>{title}</b>
                <div className="text-muted ag-drawer-sub">{intro ?? "VARIA's synthetic employees: AI experts, not real people. Watch them work on your question."}</div>
              </div>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setOpen(false)} aria-label="Close the team panel">
                <X size={18} />
              </button>
            </header>
            <div className="ag-drawer-body ag-chat">
              <Suspense fallback={<div className="ag-drawer-loading text-muted">Bringing in the team…</div>}>
                <LiveView runs={runs} setRuns={setRuns} context={context} starters={starters} placeholder="Ask the team about this page…  (Enter to send)" />
              </Suspense>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
