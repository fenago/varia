/** /axim/skills: idea 2, LearnGraph skill extraction from a job description, a test or a problem. */
import { SurveyPrompt } from "@ui/components/survey/SurveyPrompt";
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type KeyboardEvent as RKeyboardEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSettings } from "@lib/store/settings";
import { downloadBlob } from "@lib/release/versionsZip";
import { useJobs } from "@lib/jobs/store";
import { DEFAULT_COLLEGE } from "@lib/jobs/sample";
import { friendlyError } from "@lib/jobs/claude";
import { buildSkillMap, LEARNGRAPH_MODEL_LABEL, type Phase, type SourceKind } from "@lib/learngraph/extract";
import { prerequisitesOf, stagesByDepth, type LGGraph, type LGSkill } from "@lib/learngraph/graph";
import { useLearnGraph } from "@lib/learngraph/store";
import { toJobSkills, toLearnGraphJson } from "@lib/learngraph/handoff";
import { LG_SAMPLES } from "@lib/learngraph/samples";
import { NextUp, useAxTitle } from "./AxShell";

const KINDS: { kind: SourceKind; label: string; hint: string }[] = [
  { kind: "job", label: "Job description", hint: "Paste a job posting: duties, requirements, preferred skills…" },
  { kind: "exam", label: "Test or exam", hint: "Paste the questions of a test…" },
  { kind: "problem", label: "Problem or assignment", hint: "Paste a case, project brief or assignment…" },
];
const KIND_LABEL = { technical: "Technical", professional: "Professional", credential: "Credential" } as const;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function AxSkills() {
  useAxTitle("Skill extraction");
  const live = useSettings((s) => s.mode === "live");
  const { kind, text, graph, set } = useLearnGraph();
  const [phase, setPhase] = useState<Phase | null>(null);
  const [partial, setPartial] = useState<LGGraph | null>(null);
  const [error, setError] = useState("");
  const stop = useRef<AbortController | null>(null);
  const nav = useNavigate();
  const busy = phase !== null && phase !== "done";
  const shown = busy ? partial : graph;

  async function run(t = text, k = kind) {
    setError("");
    setPartial(null);
    const ac = new AbortController();
    stop.current = ac;
    try {
      const g = await buildSkillMap(t, k, (p, g2) => {
        setPhase(p);
        if (g2) setPartial(g2);
      }, ac.signal);
      set({ graph: g, positions: {} });
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      setError(/^(There isn't|No skills)/.test(m) ? m : friendlyError(e));
    } finally {
      setPhase(null);
      stop.current = null;
    }
  }

  function toCourses() {
    if (!graph) return;
    useJobs.getState().set({ sourceKind: kind, jobText: graph.source, jobTitle: graph.title, employer: "", skills: toJobSkills(graph), findings: [], draft: null, step: "skills", colleges: [{ ...DEFAULT_COLLEGE }], activeCollege: DEFAULT_COLLEGE.domain });
    nav("/axim/courses");
  }

  return (
    <>
      <header className="ax-page-head">
        <p className="ax-kicker">Idea 2 of 3</p>
        <h1>Skill extraction: from a job description to a skill map</h1>
        <p className="ax-lede">
          Paste what an employer actually asks for. LearnGraph names the skills it takes, how demanding each one is, and the order to learn them in. Every skill cites the line it came from, so faculty and employers can check it.
        </p>
      </header>

      <section className="ax-section ax-tool" aria-labelledby="ax-paste">
        <h2 id="ax-paste">Start from</h2>
        <div className="ax-seg" role="radiogroup" aria-label="What you are pasting">
          {KINDS.map((k) => (
            <label key={k.kind} className={kind === k.kind ? "is-on" : ""}>
              <input type="radio" name="ax-kind" checked={kind === k.kind} onChange={() => set({ kind: k.kind })} disabled={busy} /> {k.label}
            </label>
          ))}
        </div>
        <div className="ax-samples" aria-label="Examples">
          <span className="ax-muted">Or try an example:</span>
          {LG_SAMPLES.map((s) => (
            <button
              key={s.id}
              type="button"
              className="btn btn-secondary"
              disabled={busy || !live}
              onClick={() => {
                set({ kind: "job", text: s.text, graph: null, positions: {} });
                void run(s.text, "job");
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
        <label className="ax-label" htmlFor="ax-text">
          {KINDS.find((k) => k.kind === kind)!.label}
        </label>
        <textarea id="ax-text" className="input ax-textarea" rows={10} value={text} placeholder={KINDS.find((k) => k.kind === kind)!.hint} onChange={(e) => set({ text: e.target.value })} disabled={busy} />
        {!live && (
          <p className="ax-warn" role="status">
            Claude isn't connected in this browser. <Link to="/settings">Connect it in Setup</Link> to build a skill map.
          </p>
        )}
        {error && (
          <p className="ax-error" role="alert">
            {error}
          </p>
        )}
        <div className="ax-row">
          {busy ? (
            <>
              <span className="ax-working" role="status">
                <span className="ax-spinner" aria-hidden="true" />
                {phase === "skills" ? "Reading it line by line and naming the skills…" : "Skills found. Working out which come first…"}
              </span>
              <button type="button" className="btn btn-ghost" onClick={() => stop.current?.abort()}>
                Stop
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-lg" disabled={!live || text.trim().length < 80} onClick={() => run()}>
              Build the skill map
            </button>
          )}
          {!busy && text.trim().length > 0 && text.trim().length < 80 && <span className="ax-muted">Paste a little more first.</span>}
          <span className="ax-muted ax-model">Runs on {LEARNGRAPH_MODEL_LABEL}</span>
        </div>
      </section>

      {shown && <MapResult g={shown} linking={busy} onCourses={toCourses} />}

      <section className="ax-section" aria-labelledby="ax-method">
        <h2 id="ax-method">How LearnGraph builds the map</h2>
        <ol className="ax-steps">
          <li>
            <b>Number the lines.</b> Each line of the source becomes a passage (p1, p2, …) so every skill can point to where it came from.
          </li>
          <li>
            <b>Name the skills.</b> Claude Opus 5.5 lists the skills, citing only passage numbers that exist, with a Bloom level judged by the verb in the work and a difficulty level.
          </li>
          <li>
            <b>Merge and ground.</b> Code merges near-duplicate names and writes each description from the source's own sentence, so nothing is invented.
          </li>
          <li>
            <b>Order them.</b> Claude picks each skill's direct prerequisites, with a reason and a confidence.
          </li>
          <li>
            <b>Check.</b> Code removes any loop using LearnGraph's rule (drop the least certain link) and computes each skill's depth: how many steps it sits above the foundations.
          </li>
        </ol>
        <p className="ax-small">
          LearnGraph is our skill-graph engine for offline, on-device learning (Gemma 4 in the browser, with BrowserGNN to estimate mastery). Its graphs are scored against hand-built golden graphs; the method here is the same, run here on Claude Opus 5.5 because job descriptions don't come with a teaching order. The map downloads in LearnGraph's own format.
        </p>
      </section>

      <NextUp to="/axim/partnerships" label="Idea 3: The partnership workflow" sub="How the skill map connects courses, the authentic task and the evidence employers trust." />
    </>
  );
}

function MapResult({ g, linking, onCourses }: { g: LGGraph; linking: boolean; onCourses: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const stages = stagesByDepth(g.skills).filter((s) => s.length);
  const pre = prerequisitesOf(g);
  const byId = new Map(g.skills.map((s) => [s.id, s]));
  const passage = new Map(g.passages.map((p) => [p.id, p]));
  const why = (from: string, to: string) => g.links.find((l) => l.from === from && l.to === to)?.justification;
  return (
    <section className="ax-section" aria-labelledby="ax-map">
      <div className="ax-map-head">
        <h2 id="ax-map">{g.title ? `Skill map: ${g.title}` : "Skill map"}</h2>
        <p className="ax-sub">
          {g.skills.length} skills{linking ? "" : `, ${g.links.length} prerequisite links, ${stages.length} stages`}. Click a skill to see what it builds on.
        </p>
      </div>
      {!linking && g.links.length > 0 && <MapDrawing g={g} sel={sel} onSel={setSel} />}
      <ol className="ax-stages">
        {stages.map((stage, i) => (
          <li key={i}>
            <h3 className="ax-stage-h">{linking ? "Skills found" : i === 0 ? "Stage 1 · Start with these" : `Stage ${i + 1}`}</h3>
            <ul className="ax-skills">
              {stage.map((s) => (
                <SkillCard key={s.id} s={s} on={sel === s.id} onSel={() => setSel(sel === s.id ? null : s.id)} pre={(pre.get(s.id) ?? []).map((p) => ({ s: byId.get(p)!, why: why(p, s.id) }))} cited={s.passageIds.map((p) => passage.get(p)!).filter(Boolean)} />
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {g.removed.length > 0 && (
        <p className="ax-small">
          LearnGraph removed {g.removed.length} link{g.removed.length === 1 ? "" : "s"} to keep the map free of loops:{" "}
          {g.removed.map((r) => `${byId.get(r.link.from)?.name ?? r.link.from} → ${byId.get(r.link.to)?.name ?? r.link.to} (${r.reason})`).join("; ")}.
        </p>
      )}
      {!linking && (
        <div className="ax-row ax-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={onCourses}>
            Find courses that teach these skills →
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => downloadBlob(new Blob([toLearnGraphJson(g)], { type: "application/json" }), "skill-map.learngraph.json")}>
            Download the map (LearnGraph JSON)
          </button>
        </div>
      )}
      {!linking && <SurveyPrompt module="A" />}
    </section>
  );
}

function SkillCard({ s, on, onSel, pre, cited }: { s: LGSkill; on: boolean; onSel: () => void; pre: { s: LGSkill; why?: string }[]; cited: { id: string; text: string }[] }) {
  return (
    <li id={`ax-skill-${s.id}`} className={`ax-skill${on ? " is-on" : ""}${s.required ? "" : " is-pref"}`}>
      <button type="button" className="ax-skill-name" onClick={onSel} aria-pressed={on}>
        {s.name}
      </button>
      <div className="ax-chips">
        <span className="ax-chip" title="Bloom's revised taxonomy">
          {cap(s.bloom)}
        </span>
        <span className="ax-chip" title="LearnGraph difficulty, 1 to 10">
          Difficulty {s.difficulty}/10
        </span>
        <span className="ax-chip">{s.required ? "Required" : "Preferred"}</span>
        <span className="ax-chip">{KIND_LABEL[s.kind]}</span>
      </div>
      <q className="ax-quote">{s.description}</q>
      {pre.length > 0 && (
        <ul className="ax-pre">
          {pre.map((p) => (
            <li key={p.s.id}>
              <b>Builds on {p.s.name}.</b> {p.why}
            </li>
          ))}
        </ul>
      )}
      <details className="ax-cited">
        <summary>From the source: {cited.map((c) => c.id).join(", ")}</summary>
        {cited.map((c) => (
          <p key={c.id}>
            <span className="ax-muted">{c.id}</span> {c.text}
          </p>
        ))}
      </details>
    </li>
  );
}

/**
 * Layered drawing: one column per stage, arrows from prerequisite to the skill that builds on it.
 * Adjustable: drag a skill to move it, drag the background to pan, zoom with the buttons or Ctrl/⌘ + scroll.
 * Moved skills are remembered in this browser until a new map is built.
 */
const W = 196;
const H = 50;
const COL = 250;
const ROW = 64;
type Pt = { x: number; y: number };

function MapDrawing({ g, sel, onSel }: { g: LGGraph; sel: string | null; onSel: (id: string | null) => void }) {
  const saved = useLearnGraph((s) => s.positions);
  const setStore = useLearnGraph((s) => s.set);
  const base = useMemo(() => {
    const m = new Map<string, Pt>();
    stagesByDepth(g.skills).forEach((st, d) => st.forEach((s, i) => m.set(s.id, { x: 12 + d * COL, y: 12 + i * ROW })));
    return m;
  }, [g]);
  const pos = (id: string): Pt => saved[id] ?? base.get(id) ?? { x: 0, y: 0 };
  const all = g.skills.map((s) => pos(s.id));
  const contentW = Math.max(...all.map((p) => p.x + W)) + 12;
  const contentH = Math.max(...all.map((p) => p.y + H)) + 12;

  const [tall, setTall] = useState(false);
  const boxH = tall ? 640 : Math.min(Math.max(contentH + 8, 300), 460);
  const wrap = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ k: 1, tx: 0, ty: 0 });
  const fit = () => {
    const w = wrap.current?.clientWidth ?? 900;
    const k = Math.min(1.2, Math.max(0.35, Math.min((w - 8) / contentW, (boxH - 8) / contentH)));
    setView({ k, tx: (w - contentW * k) / 2, ty: Math.max(4, (boxH - contentH * k) / 2) });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(fit, [g, tall]);
  const zoom = (f: number, cx?: number, cy?: number) =>
    setView((v) => {
      const k = Math.min(2.5, Math.max(0.3, v.k * f));
      const px = cx ?? (wrap.current?.clientWidth ?? 900) / 2;
      const py = cy ?? boxH / 2;
      return { k, tx: px - ((px - v.tx) * k) / v.k, ty: py - ((py - v.ty) * k) / v.k };
    });

  // Ctrl/⌘ + wheel zooms (plain scrolling still scrolls the page).
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boxH]);

  const drag = useRef<{ kind: "node" | "pan"; id?: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const [live, setLive] = useState<Record<string, Pt>>({});
  const at = (id: string) => live[id] ?? pos(id);

  const down = (e: RPointerEvent, id?: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const o = id ? at(id) : { x: view.tx, y: view.ty };
    drag.current = { kind: id ? "node" : "pan", id, sx: e.clientX, sy: e.clientY, ox: o.x, oy: o.y, moved: false };
  };
  const move = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    if (d.kind === "pan") setView((v) => ({ ...v, tx: d.ox + dx, ty: d.oy + dy }));
    else setLive({ [d.id!]: { x: d.ox + dx / view.k, y: d.oy + dy / view.k } });
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.kind === "node") {
      if (d.moved && live[d.id!]) setStore({ positions: { ...saved, [d.id!]: live[d.id!] } });
      else onSel(sel === d.id ? null : d.id!);
      setLive({});
    } else if (!d.moved) onSel(null);
  };
  const nudge = (e: RKeyboardEvent, id: string) => {
    const step = e.shiftKey ? 40 : 10;
    const dir: Record<string, Pt> = { ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 }, ArrowUp: { x: 0, y: -step }, ArrowDown: { x: 0, y: step } };
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSel(sel === id ? null : id);
    } else if (dir[e.key]) {
      e.preventDefault();
      const p = pos(id);
      setStore({ positions: { ...saved, [id]: { x: p.x + dir[e.key].x, y: p.y + dir[e.key].y } } });
    }
  };

  const near = new Set(sel ? [sel, ...g.links.filter((l) => l.to === sel).map((l) => l.from), ...g.links.filter((l) => l.from === sel).map((l) => l.to)] : []);
  const short = (n: string) => (n.length > 26 ? `${n.slice(0, 25)}…` : n);
  const moved = Object.keys(saved).length > 0;
  return (
    <div className="ax-drawing">
      <div className="ax-map-tools" role="toolbar" aria-label="Skill map view">
        <button type="button" className="btn btn-ghost" onClick={() => zoom(1.2)} aria-label="Zoom in">+</button>
        <button type="button" className="btn btn-ghost" onClick={() => zoom(1 / 1.2)} aria-label="Zoom out">−</button>
        <button type="button" className="btn btn-ghost" onClick={fit}>Fit</button>
        <button type="button" className="btn btn-ghost" onClick={() => setTall((t) => !t)} aria-pressed={tall}>{tall ? "Smaller" : "Bigger"}</button>
        <button type="button" className="btn btn-ghost" onClick={() => setStore({ positions: {} })} disabled={!moved}>Reset layout</button>
        <span className="ax-muted ax-map-hint">Drag a skill to move it · drag the background to pan · Ctrl/⌘ + scroll to zoom</span>
      </div>
      <div ref={wrap} className="ax-map-canvas" style={{ height: boxH }}>
        <svg width="100%" height={boxH} onPointerDown={(e) => down(e)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="group" aria-label="Skill map drawing. Tab to a skill; Enter shows what it builds on, arrow keys move it. The list below has the same content.">
          <defs>
            <marker id="ax-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" className="ax-arrowhead" />
            </marker>
          </defs>
          <g transform={`translate(${view.tx},${view.ty}) scale(${view.k})`}>
            {g.links.map((l) => {
              const a = at(l.from);
              const b = at(l.to);
              const back = b.x < a.x + W / 2;
              const x1 = back ? a.x + W / 2 : a.x + W;
              const y1 = back ? (b.y > a.y ? a.y + H : a.y) : a.y + H / 2;
              const x2 = back ? b.x + W / 2 : b.x - 2;
              const y2 = back ? (b.y > a.y ? b.y - 2 : b.y + H + 2) : b.y + H / 2;
              const d = back ? `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}` : `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`;
              const hot = sel && (l.from === sel || l.to === sel);
              return <path key={`${l.from}>${l.to}`} d={d} className={`ax-edge${hot ? " is-hot" : sel ? " is-dim" : ""}${l.confidence < 0.7 ? " is-weak" : ""}`} markerEnd="url(#ax-arrow)" />;
            })}
            {g.skills.map((s) => {
              const p = at(s.id);
              const dim = sel && !near.has(s.id);
              return (
                <g
                  key={s.id}
                  transform={`translate(${p.x},${p.y})`}
                  className={`ax-node${sel === s.id ? " is-sel" : ""}${dim ? " is-dim" : ""}${s.kind === "credential" ? " is-cred" : ""}`}
                  tabIndex={0}
                  role="button"
                  aria-pressed={sel === s.id}
                  aria-label={`${s.name}, ${s.bloom}, difficulty ${s.difficulty} of 10`}
                  onPointerDown={(e) => down(e, s.id)}
                  onKeyDown={(e) => nudge(e, s.id)}
                >
                  <rect width={W} height={H} rx={6} />
                  <text x={10} y={20} className="ax-node-name">
                    {short(s.name)}
                  </text>
                  <text x={10} y={38} className="ax-node-meta">
                    {cap(s.bloom)} · {s.difficulty}/10{s.required ? "" : " · preferred"}
                  </text>
                  <title>{s.name}</title>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <p className="ax-legend">Arrows point from a prerequisite to the skill that builds on it. Dashed arrows are links a teacher might dispute. Dashed boxes are credentials.</p>
    </div>
  );
}
