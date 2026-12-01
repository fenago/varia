import { lazy, Suspense } from "react";

/** The Agents tab is loaded on demand: it carries the team's prompts and the chat UI. */
const AgentsApp = lazy(() => import("../../agents/ui/AgentsApp"));

export default function Agents() {
  return (
    <div className="va-page va-agents-page">
      <Suspense fallback={<p className="text-muted">Loading the expert team…</p>}>
        <AgentsApp />
      </Suspense>
    </div>
  );
}
