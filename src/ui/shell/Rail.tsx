import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown, X } from "lucide-react";
import { useWorkspace } from "@lib/store/workspace";
import { journeyState, JOURNEY_LABELS } from "@lib/store/journey";

interface RailItem {
  to: string;
  label: string;
  /** NavLink `end` — exact match only (for "/") */
  end?: boolean;
}

const SECTIONS: { heading: string; items: RailItem[] }[] = [
  {
    heading: "Orientation",
    items: [
      { to: "/", label: "Home", end: true },
      { to: "/exams", label: "★ Exam versions (instructors)" },
      { to: "/programs", label: "Programs & departments" },
      { to: "/for", label: "Who it's for" },
      { to: "/start", label: "Getting started" },
      { to: "/guides", label: "Guides" },
      { to: "/value", label: "Value for college & employers" },
      { to: "/pbl", label: "Project-based learning" },
      { to: "/notes", label: "Design notes" },
      { to: "/research", label: "Research grounding" },
      { to: "/glossary", label: "Glossary" },
      { to: "/about", label: "About" },
    ],
  },
  {
    heading: "Instructor",
    items: JOURNEY_LABELS.map((l) => ({ to: l.path, label: l.label })),
  },
  {
    heading: "Expert team",
    items: [{ to: "/agents", label: "Agents" }],
  },
  {
    heading: "Oversight",
    items: [
      { to: "/surface", label: "Trade-off surface" },
      { to: "/console", label: "Compliance console" },
      { to: "/employer", label: "Employer validation" },
      { to: "/jobs", label: "Match a job to courses" },
      { to: "/outcomes", label: "Grant outcomes" },
      { to: "/strategy", label: "Strategy" },
    ],
  },
  {
    heading: "Setup",
    items: [{ to: "/settings", label: "API keys & models" }],
  },
  {
    heading: "Canvas",
    items: [{ to: "/canvas", label: "Build a Canvas assignment" }],
  },
];

/** Sections start open, except the instructor steps (a section opens itself while you're on one of its pages). */
const DEFAULT_CLOSED = new Set(["Instructor"]);
const OPEN_KEY = "varia.rail-open";
function loadOpen(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(OPEN_KEY) || "{}") as Record<string, boolean>;
  } catch {
    return {};
  }
}

export function Rail({ open = false, onClose, id = "va-rail" }: { open?: boolean; onClose?: () => void; id?: string } = {}) {
  const ws = useWorkspace();
  const journey = journeyState(ws);
  const stepFor = (to: string) => journey.steps.find((st) => st.path === to);
  const { pathname } = useLocation();
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(loadOpen);
  const isOpen = (h: string, items: RailItem[]) =>
    openMap[h] ?? (!DEFAULT_CLOSED.has(h) || items.some((it) => (it.end ? pathname === it.to : pathname.startsWith(it.to))));
  const toggle = (h: string, items: RailItem[]) =>
    setOpenMap((m) => {
      const next = { ...m, [h]: !isOpen(h, items) };
      try {
        localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  return (
    <aside id={id} className={`va-rail${open ? " is-open" : ""}`} aria-label="Navigation">
      {onClose ? (
        <button type="button" className="va-rail-close" onClick={onClose} aria-label="Close navigation">
          <X size={20} strokeWidth={1.5} />
        </button>
      ) : null}
      <div className="va-rail-brand">
        <div className="va-rail-logo">
          <img
            src="/mdc-logo.png"
            alt="Miami Dade College"
            width={165}
            height={39}
            decoding="async"
          />
        </div>
        <div className="va-rail-word">VARIA</div>
        <div className="va-rail-sub">Assessment Variants</div>
      </div>

      {SECTIONS.map((s) => {
        const open = isOpen(s.heading, s.items);
        const listId = `${id}-${s.heading.toLowerCase().replace(/\W+/g, "-")}`;
        return (
        <nav key={s.heading} aria-label={s.heading}>
          <button type="button" className="va-railhd va-railhd-btn" aria-expanded={open} aria-controls={listId} onClick={() => toggle(s.heading, s.items)}>
            <span>{s.heading}</span>
            <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" className={`va-railhd-chev${open ? " is-open" : ""}`} />
          </button>
          <div id={listId} hidden={!open}>
          {s.items.map((it) => {
            const st = s.heading === "Instructor" ? stepFor(it.to) : undefined;
            const glyph = st ? (st.status === "done" ? "✓" : st.status === "current" ? "●" : "○") : null;
            return (
              <span key={it.to}>
                <NavLink to={it.to} end={it.end} className="va-nav" aria-current={undefined} title={st ? `${st.status === "done" ? "Done" : st.status === "current" ? "You are here" : "Not yet"}${st.summary ? ` · ${st.summary}` : ""}` : undefined}>
                  {glyph ? <span className={`va-nav-glyph is-${st!.status}`} aria-hidden="true">{glyph}</span> : null}
                  {it.label}
                </NavLink>
                {st && st.status === "current" && st.summary ? <span className="va-nav-summary">{st.summary}</span> : null}
              </span>
            );
          })}
          </div>
        </nav>
        );
      })}

      <div className="va-rail-foot">
        <div className="va-rail-foot-k">Signed in</div>
        <div className="va-rail-foot-name">Dr. E. Lee</div>
        <div className="va-rail-foot-k">Miami Dade College · Instructor</div>
      </div>
    </aside>
  );
}
