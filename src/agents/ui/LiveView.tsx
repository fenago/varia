/**
 * Live view: watch Marisol brief the experts, see them work, debate each other, get stress-tested,
 * and come together into one answer — drawn as a live room with animated messages.
 * Port of the buyblack LiveView to TypeScript and the VARIA design system.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BY_NAME, ORCH, SKEPTIC, NIA, first } from "../team";
import { streamAgent, expertBrief, routeQuestion, reactTo, redTeamPrompt, synthesize, AgentError } from "../claude";
import { speakSummary, voiceFor, autoReadEnabled } from "../voice";
import { Markdown, Avatar, ModelBadge, Shiny, CountUp, Decrypted, BlurText, SpotlightCard, BorderBeam, Ripple, Confetti, reduceMotion, type ConfettiHandle } from "./fx";
import { NiaListen } from "./VoiceControls";
import { Composer, Starters, type StarterGroup } from "./Composer";

type Phase = "routing" | "briefing" | "working" | "debate" | "replies" | "redteam" | "synthesis" | "done" | "error";
type LinkStance = "brief" | "agree" | "challenge" | "question" | "build" | "reply" | "redteam" | "synth";

const PHASES: [Phase, string][] = [
  ["routing", "Marisol reads the question"],
  ["briefing", "Briefs the experts"],
  ["working", "Experts work"],
  ["debate", "Experts debate"],
  ["replies", "Rebuttals"],
  ["redteam", "Stress test"],
  ["synthesis", "One answer"],
];
const STANCE: Record<LinkStance, { label: string; verb: string }> = {
  brief: { label: "brief", verb: "briefs" },
  agree: { label: "agrees", verb: "agrees with" },
  challenge: { label: "challenges", verb: "challenges" },
  question: { label: "asks", verb: "asks" },
  build: { label: "builds on", verb: "builds on" },
  reply: { label: "replies", verb: "replies to" },
  redteam: { label: "stress-tests", verb: "stress-tests" },
  synth: { label: "reports to", verb: "reports to" },
};

interface NodeState {
  status?: "idle" | "working" | "thinking" | "waiting" | "done" | "failed" | "consensus";
  text?: string;
  brief?: string;
  headline?: string;
  revised?: string;
  hit?: string;
}
interface LinkRec {
  id: string;
  from: string;
  to: string;
  stance: LinkStance;
  says: string;
}
export interface LiveRun {
  id: number;
  question: string;
  phase: Phase;
  plan: string;
  order: string[];
  nodes: Record<string, NodeState>;
  links: LinkRec[];
  feed: LinkRec[];
  final: string | null;
  error: string;
  redTeam: boolean;
}
interface Pt {
  x: number;
  y: number;
}
interface QueuedEvent {
  runId: number;
  from: string;
  to: string;
  stance: LinkStance;
  says?: string;
  gap?: number;
  hold?: number;
  quiet?: boolean;
}

const plain = (md: string) => (md || "").replace(/[#*_`>|]/g, "").replace(/\s+/g, " ").trim();
const tail = (s: string, n: number) => (s.length > n ? "…" + s.slice(-n) : s);

function layout(order: string[], w: number, h: number): Record<string, Pt> {
  const pos: Record<string, Pt> = { [NIA]: { x: w / 2, y: h / 2 } };
  const n = order.length;
  const rx = Math.max(120, w * 0.37);
  const ry = Math.max(110, h * 0.36);
  order.forEach((a, i) => {
    const t = -Math.PI / 2 + (i / Math.max(n, 1)) * Math.PI * 2 + (n % 2 ? 0 : Math.PI / n);
    pos[a] = { x: w / 2 + rx * Math.cos(t), y: h / 2 + ry * Math.sin(t) };
  });
  return pos;
}
function curve(a: Pt, b: Pt, bend = 0.16) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y;
  return { cx: mx - dy * bend, cy: my + dx * bend };
}
function pointOn(a: Pt, b: Pt, c: { cx: number; cy: number }, t: number): Pt {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.cx + t * t * b.x, y: u * u * a.y + 2 * u * t * c.cy + t * t * b.y };
}

function Packet({ from, to, stance, onArrive }: { from: Pt; to: Pt; stance: LinkStance; onArrive: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const c = curve(from, to);
    const dur = reduceMotion() ? 1 : 850;
    let raf = 0;
    let start: number | undefined;
    const step = (ts: number) => {
      start ??= ts;
      const t = Math.min(1, (ts - start) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const p = pointOn(from, to, c, e);
      if (ref.current) ref.current.style.transform = `translate(${p.x}px, ${p.y}px)`;
      if (t < 1) raf = requestAnimationFrame(step);
      else onArrive();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref} className={`ag-packet st-${stance}`} aria-hidden="true" />;
}

function Node({ agent, p, state, speech, center, selected, onClick }: { agent: string; p?: Pt; state?: NodeState; speech?: string; center: Pt; selected: boolean; onClick: () => void }) {
  const a = BY_NAME[agent];
  if (!a || !p) return null;
  const st = state?.status || "idle";
  const progress = Math.min(1, (state?.text?.length || 0) / 1800);
  const above = p.y > center.y;
  const bubble = speech || (st === "working" && state?.text ? tail(plain(state.text), 120) : st === "done" && state?.headline ? state.headline : "");
  const role = agent === NIA ? "Orchestrator" : a.title.replace(/ \(.*\)$/, "").split(",")[0];
  return (
    <button
      type="button"
      className={`ag-node s-${st} ${speech ? "is-speaking" : ""} ${state?.hit ? `hit-${state.hit}` : ""} ${selected ? "is-selected" : ""} ${agent === NIA ? "is-nia" : ""}`}
      style={{ left: p.x, top: p.y }}
      onClick={onClick}
      aria-label={`${a.persona}, ${a.title}: ${st}`}
    >
      <span className="ag-node-avatar">
        <svg className="ag-ring" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="29" className="track" />
          <circle cx="32" cy="32" r="29" className="bar" style={{ strokeDashoffset: 182 * (1 - (st === "working" ? progress : st === "done" || st === "consensus" ? 1 : 0)) }} />
        </svg>
        <Avatar agent={a} size={agent === NIA ? 60 : 48} />
        {st === "working" && <span className="ag-dots"><i /><i /><i /></span>}
      </span>
      <span className="ag-node-name">{a.persona}</span>
      <span className="ag-node-role">{role}</span>
      {bubble && (
        <span className={`ag-node-bubble ${above ? "is-up" : "is-down"} ${speech ? "is-say" : ""}`}>
          {!speech && st === "done" && state?.headline ? <Decrypted key={state.headline} text={state.headline} /> : bubble}
        </span>
      )}
    </button>
  );
}

function Drawer({ run, agent, onClose }: { run: LiveRun; agent: string; onClose: () => void }) {
  const a = BY_NAME[agent];
  const n = run.nodes[agent] || {};
  const talk = run.links.filter((l) => (l.from === agent || l.to === agent) && l.says);
  return (
    <aside className="ag-drawer" aria-label={`${a.persona}'s work`}>
      <header>
        <Avatar agent={a} size={36} />
        <div>
          <b>{a.persona}</b> <ModelBadge model={a.model} />
          <div className="text-muted">{a.title}</div>
        </div>
        <button type="button" className="ag-x" onClick={onClose} aria-label="Close">×</button>
      </header>
      {n.brief && <p className="ag-brief"><b>Brief from {ORCH.persona}:</b> {n.brief}</p>}
      {n.headline && <p><b>Bottom line:</b> <Decrypted key={n.headline} text={n.headline} /></p>}
      {n.revised && n.revised !== "No change" && <p><b>Changed after the debate:</b> {n.revised}</p>}
      {talk.length > 0 && (
        <ul className="ag-talk">
          {talk.map((l) => (
            <li key={l.id}>
              <span className={`ag-chip st-${l.stance}`}>{STANCE[l.stance]?.label}</span> <b>{first(l.from)}</b> → <b>{first(l.to)}</b>: {l.says}
            </li>
          ))}
        </ul>
      )}
      {agent === NIA ? (run.final ? <Markdown text={run.final} /> : <p className="text-muted">{run.plan || `${ORCH.persona} hasn't finished yet.`}</p>) : n.text ? <Markdown text={n.text} /> : <p className="text-muted">No memo yet.</p>}
    </aside>
  );
}

const fatal = (err: unknown) => (err as Error)?.name === "AbortError" || ["no_key", "auth"].includes((err as AgentError)?.code ?? "");

/** Optional page context added to every question (the user's question is still what's shown). */
export function withContext(question: string, context?: string): string {
  const c = context?.trim();
  return c ? `${question}\n\n<page_context>\nThe person is asking from this page of VARIA. Use it when relevant:\n${c}\n</page_context>` : question;
}

export default function LiveView({ runs, setRuns, context, starters, placeholder }: { runs: LiveRun[]; setRuns: (fn: (rs: LiveRun[]) => LiveRun[]) => void; context?: () => string; starters?: StarterGroup[]; placeholder?: string }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });
  const [packets, setPackets] = useState<(QueuedEvent & { id: string })[]>([]);
  const [speech, setSpeech] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const queue = useRef<QueuedEvent[]>([]);
  const playing = useRef(false);
  const waiters = useRef<(() => void)[]>([]);
  const run = runs[runs.length - 1] || null;
  const confettiRef = useRef<ConfettiHandle>(null);
  const celebrated = useRef<number | null>(null);

  useEffect(() => {
    if (run?.phase === "done" && celebrated.current !== run.id) {
      celebrated.current = run.id;
      if (!reduceMotion()) {
        const colors = ["#5980a6", "#94bce3", "#3d6b4d", "#d6ebff", "#2c455d"];
        const fire = (x: number, angle: number) => confettiRef.current?.fire({ particleCount: 70, spread: 70, startVelocity: 38, angle, origin: { x, y: 0.75 }, colors });
        fire(0.2, 60);
        setTimeout(() => fire(0.8, 120), 180);
      }
    }
  }, [run?.phase, run?.id]);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const order = run ? run.order : [];
  const pos = useMemo(() => {
    const p = layout(order, size.w, size.h);
    if (!run) p[NIA] = { x: size.w / 2, y: Math.max(70, size.h * 0.2) };
    return p;
  }, [order, size.w, size.h, run]);
  const center = { x: size.w / 2, y: size.h / 2 };
  const feedRef = useRef<HTMLDivElement>(null);
  const finalRef = useRef<HTMLDivElement>(null);
  const feedLen = run?.feed.length || 0;
  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: reduceMotion() ? "auto" : "smooth" });
  }, [feedLen, run?.phase]);
  const finalStarted = !!run && run.final !== null;
  useEffect(() => {
    if (finalStarted) finalRef.current?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "nearest" });
  }, [finalStarted]);

  const update = (id: number, fn: (r: LiveRun) => Partial<LiveRun>) => setRuns((rs) => rs.map((r) => (r.id === id ? { ...r, ...fn(r) } : r)));
  const setNode = (id: number, agent: string, patch: NodeState | ((n: NodeState) => NodeState)) =>
    update(id, (r) => ({ nodes: { ...r.nodes, [agent]: { ...r.nodes[agent], ...(typeof patch === "function" ? patch(r.nodes[agent] || {}) : patch) } } }));

  // ---- event queue: plays one interaction at a time so you can follow it ----
  function say(agent: string, text: string, ms: number) {
    setSpeech((s) => ({ ...s, [agent]: text }));
    setTimeout(() => setSpeech((s) => (s[agent] === text ? { ...s, [agent]: "" } : s)), ms);
  }
  function play(ev: QueuedEvent) {
    const pid = Math.random().toString(36).slice(2);
    setPackets((ps) => [...ps, { id: pid, ...ev }]);
    if (ev.says) say(ev.from, ev.says, ev.hold ?? 2600);
    const rec: LinkRec = { id: pid, from: ev.from, to: ev.to, stance: ev.stance, says: ev.says || "" };
    update(ev.runId, (r) => ({ links: [...r.links, rec], feed: ev.quiet ? r.feed : [...r.feed, rec] }));
  }
  function pump() {
    if (playing.current) return;
    const ev = queue.current.shift();
    if (!ev) {
      waiters.current.splice(0).forEach((r) => r());
      return;
    }
    playing.current = true;
    play(ev);
    setTimeout(() => {
      playing.current = false;
      pump();
    }, reduceMotion() ? 120 : ev.gap ?? 1500);
  }
  const enqueue = (ev: QueuedEvent) => {
    queue.current.push(ev);
    pump();
  };
  const drain = () => new Promise<void>((r) => (!playing.current && !queue.current.length ? r() : waiters.current.push(r)));
  const arrive = (p: QueuedEvent & { id: string }) => {
    setPackets((ps) => ps.filter((x) => x.id !== p.id));
    const hit = ({ challenge: "challenge", redteam: "challenge", agree: "agree", synth: "synth" } as Record<string, string>)[p.stance] || "pulse";
    setNode(p.runId, p.to, { hit });
    setTimeout(() => setNode(p.runId, p.to, (n) => (n.hit === hit ? { hit: "" } : {})), 900);
  };

  useEffect(() => () => abort.current?.abort(), []);

  async function ask(shown: string) {
    const question = withContext(shown, context?.());
    const id = Date.now();
    queue.current = [];
    setSelected(null);
    setRuns((rs) => [...rs, { id, question: shown, phase: "routing", plan: "", order: [], nodes: { [NIA]: { status: "working" } }, links: [], feed: [], final: null, error: "", redTeam: false }]);
    setBusy(true);
    abort.current = new AbortController();
    const signal = abort.current.signal;
    const texts: Record<string, string> = {};
    const transcript: string[] = [];
    const phase = (p: Phase) => update(id, () => ({ phase: p }));
    try {
      // 1. Marisol routes.
      const route = await routeQuestion(question, signal);
      const experts = route.experts.map((e) => e.agent);
      const nodes: Record<string, NodeState> = { [NIA]: { status: "done", headline: route.plan } };
      route.experts.forEach((e) => (nodes[e.agent] = { status: "idle", brief: e.brief, text: "" }));
      update(id, () => ({ plan: route.plan, order: experts, nodes, redTeam: route.red_team }));
      say(NIA, route.plan, 3200);

      // 2. Marisol briefs each expert.
      phase("briefing");
      route.experts.forEach((e) => enqueue({ runId: id, from: NIA, to: e.agent, stance: "brief", says: "", gap: 420 }));
      await drain();

      // 3. Experts work in parallel (live captions).
      phase("working");
      setNode(id, NIA, { status: "waiting" });
      await Promise.all(
        route.experts.map(async (e) => {
          setNode(id, e.agent, { status: "working" });
          let text = "";
          try {
            await streamAgent({
              agent: e.agent,
              messages: [{ role: "user", content: expertBrief(question, e.brief) }],
              signal,
              onText: (t) => {
                text += t;
                setNode(id, e.agent, { text });
              },
            });
            texts[e.agent] = text;
            setNode(id, e.agent, { status: "done" });
          } catch (err) {
            if (fatal(err)) throw err;
            setNode(id, e.agent, { status: "failed", text: text || `*(${(err as Error).message})*` });
          }
        }),
      );
      const memos = experts.filter((a) => texts[a]).map((a) => ({ agent: a, text: texts[a] }));

      // 4. Debate: each expert responds to the others by name.
      if (memos.length >= 2) {
        phase("debate");
        const incoming: Record<string, { from: string; says: string }[]> = {};
        await Promise.all(
          memos.map(async (m) => {
            setNode(id, m.agent, { status: "thinking" });
            try {
              const r = await reactTo({ question, agent: m.agent, memos, signal });
              setNode(id, m.agent, { status: "done", headline: r.headline, revised: r.revised });
              r.exchanges.forEach((x) => {
                transcript.push(`${first(m.agent)} (${m.agent}) → ${first(x.to)} (${x.to}) [${x.stance}]: ${x.says}`);
                if (x.stance === "challenge" || x.stance === "question") (incoming[x.to] ||= []).push({ from: m.agent, says: x.says });
                enqueue({ runId: id, from: m.agent, to: x.to, stance: x.stance, says: x.says });
              });
            } catch (err) {
              if (fatal(err)) throw err;
              setNode(id, m.agent, { status: "done" });
            }
          }),
        );
        await drain();

        // 5. Rebuttals: the most-challenged experts answer back.
        const targets = Object.entries(incoming).sort((a, b) => b[1].length - a[1].length).slice(0, 3);
        if (targets.length) {
          phase("replies");
          await Promise.all(
            targets.map(async ([agent, points]) => {
              setNode(id, agent, { status: "thinking" });
              try {
                const r = await reactTo({ question, agent, memos, incoming: points, signal });
                setNode(id, agent, { status: "done", headline: r.headline, revised: r.revised });
                r.exchanges.forEach((x) => {
                  transcript.push(`${first(agent)} (${agent}) → ${first(x.to)} (${x.to}) [reply]: ${x.says}`);
                  enqueue({ runId: id, from: agent, to: x.to, stance: "reply", says: x.says });
                });
              } catch (err) {
                if (fatal(err)) throw err;
                setNode(id, agent, { status: "done" });
              }
            }),
          );
          await drain();
        }
      }

      // 6. Red team for big decisions.
      let redTeam = "";
      if (route.red_team && memos.length) {
        phase("redteam");
        update(id, (r) => ({ order: [...r.order, SKEPTIC], nodes: { ...r.nodes, [SKEPTIC]: { status: "working", text: "" } } }));
        try {
          await streamAgent({
            agent: SKEPTIC,
            messages: [{ role: "user", content: redTeamPrompt(question, memos, transcript.join("\n")) }],
            signal,
            onText: (t) => {
              redTeam += t;
              setNode(id, SKEPTIC, { text: redTeam });
            },
          });
          const verdict = (plain(redTeam).match(/Verdict:\s*([^.]*\.?)/i)?.[1] || "").trim();
          const weakest = (plain(redTeam).match(/Weakest assumption:\s*([^.]*\.?)/i)?.[1] || "").trim();
          setNode(id, SKEPTIC, { status: "done", headline: verdict ? `Verdict: ${verdict}` : "Review done" });
          enqueue({ runId: id, from: SKEPTIC, to: NIA, stance: "redteam", says: [verdict && `Verdict: ${verdict}`, weakest && `Weakest assumption: ${weakest}`].filter(Boolean).join(" ") || "Stress test complete.", hold: 3400, gap: 2200 });
          memos.forEach((m) => enqueue({ runId: id, from: SKEPTIC, to: m.agent, stance: "redteam", says: "", gap: 260, quiet: true }));
          await drain();
        } catch (err) {
          if (fatal(err)) throw err;
          setNode(id, SKEPTIC, { status: "failed" });
        }
      }

      // 7. Everyone reports to Marisol; she writes one answer.
      phase("synthesis");
      memos.forEach((m) => enqueue({ runId: id, from: m.agent, to: NIA, stance: "synth", says: "", gap: 200, quiet: true }));
      await drain();
      setNode(id, NIA, { status: "working" });
      update(id, () => ({ final: "" }));
      let final = "";
      await synthesize({
        question,
        plan: route.plan,
        answers: experts.map((a) => ({ agent: a, text: texts[a] || "" })),
        redTeam,
        debate: transcript.join("\n"),
        signal,
        onText: (t) => {
          final += t;
          update(id, () => ({ final }));
        },
      });
      setNode(id, NIA, { status: "consensus" });
      update(id, () => ({ phase: "done" }));
      if (autoReadEnabled()) speakSummary(`live-${id}-final-summary`, final, voiceFor(NIA), question);
    } catch (err) {
      queue.current = [];
      update(id, () => ({ phase: "error", error: (err as Error).name === "AbortError" ? "Stopped." : (err as Error).message }));
    } finally {
      setBusy(false);
    }
  }

  const phaseIdx = run ? PHASES.findIndex(([p]) => p === run.phase) : -1;
  const visibleLinks = run ? run.links.slice(-40) : [];
  const recent = new Set(visibleLinks.slice(-6).map((l) => l.id));
  const past = runs.slice(0, -1);

  return (
    <>
      <div className="ag-messages ag-live-wrap">
        {past.length > 0 && (
          <div className="ag-live-history">
            {past.map((r) => (
              <details key={r.id} className="ag-card">
                <summary><b>Earlier:</b> {r.question}</summary>
                {r.final ? <Markdown text={r.final} /> : <p className="text-muted">{r.error || "No answer."}</p>}
              </details>
            ))}
          </div>
        )}

        {run && (
          <div className="ag-live-question">
            <span className="text-muted">You asked</span> {run.question}
          </div>
        )}

        <ol className="ag-phases" aria-label="Progress">
          {PHASES.filter(([p]) => p !== "redteam" || run?.redTeam).map(([p, label]) => {
            const i = PHASES.findIndex(([x]) => x === p);
            const state = !run ? "" : run.phase === "done" || i < phaseIdx ? "is-done" : i === phaseIdx ? "is-now" : "";
            return <li key={p} className={state}>{state === "is-now" ? <Shiny text={label} className="on-dark" /> : label}</li>;
          })}
        </ol>

        {run && (
          <div className="ag-live-stats" aria-label="Team activity">
            {([
              ["Experts in the room", run.order.length],
              ["Messages", run.feed.length],
              ["Challenges", run.feed.filter((f) => f.stance === "challenge" || f.stance === "redteam").length],
              ["Agreements", run.feed.filter((f) => f.stance === "agree" || f.stance === "build").length],
            ] as [string, number][]).map(([label, n]) => (
              <div key={label} className="ag-live-stat">
                <CountUp to={n} className="ag-live-stat-n" />
                <span className="ag-live-stat-label">{label}</span>
              </div>
            ))}
          </div>
        )}

        <div className="ag-live-grid">
          <div className={`ag-stage ${run?.phase === "done" ? "is-done" : ""}`} ref={stageRef}>
            <i className="corner tl" aria-hidden="true" /><i className="corner tr" aria-hidden="true" /><i className="corner bl" aria-hidden="true" /><i className="corner br" aria-hidden="true" />
            {pos[NIA] && (
              <div className="ag-ripple-at" style={{ left: pos[NIA].x, top: pos[NIA].y }}>
                <Ripple rings={run?.phase === "done" ? 6 : 4} strong={!!run && run.phase !== "done" && run.phase !== "error"} />
              </div>
            )}
            {busy && <BorderBeam />}
            {busy && <BorderBeam delay={3.5} from="#3d6b4d" to="#94bce3" />}
            <Confetti ref={confettiRef} />
            <svg className="ag-links" width={size.w} height={size.h} aria-hidden="true">
              <defs>
                <radialGradient id="ag-glow">
                  <stop offset="0%" stopColor="var(--color-accent)" stopOpacity=".16" />
                  <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx={center.x} cy={center.y} r={Math.min(size.w, size.h) * 0.46} fill="url(#ag-glow)" />
              <ellipse cx={center.x} cy={center.y} rx={Math.max(120, size.w * 0.37)} ry={Math.max(110, size.h * 0.36)} className="ag-orbit" />
              {visibleLinks.map((l) => {
                const a = pos[l.from], b = pos[l.to];
                if (!a || !b) return null;
                const c = curve(a, b);
                return (
                  <path key={l.id} d={`M${a.x},${a.y} Q${c.cx},${c.cy} ${b.x},${b.y}`} className={`ag-link st-${l.stance} ${recent.has(l.id) ? "is-fresh" : "is-old"}`}>
                    {l.says && <title>{`${first(l.from)} → ${first(l.to)}: ${l.says}`}</title>}
                  </path>
                );
              })}
            </svg>
            {packets.map((p) => (pos[p.from] && pos[p.to] ? <Packet key={p.id} from={pos[p.from]} to={pos[p.to]} stance={p.stance} onArrive={() => arrive(p)} /> : null))}
            <Node agent={NIA} p={pos[NIA]} center={center} state={run?.nodes[NIA] || { status: "idle" }} speech={speech[NIA]} selected={selected === NIA} onClick={() => run && setSelected(NIA)} />
            {order.map((a) => (
              <Node key={a} agent={a} p={pos[a]} center={center} state={run?.nodes[a]} speech={speech[a]} selected={selected === a} onClick={() => setSelected(a)} />
            ))}
            {!run && (
              <div className="ag-live-empty">
                <BlurText className="ag-live-empty-title" text={`Ask ${ORCH.persona} anything. Watch the team work, debate and agree on one answer.`} />
              </div>
            )}
            {run && selected && <Drawer run={run} agent={selected} onClose={() => setSelected(null)} />}
            <div className="ag-legend" aria-hidden="true">
              {(["brief", "agree", "challenge", "question", "build", "reply", "redteam"] as LinkStance[]).map((s) => (
                <span key={s}><i className={`st-${s}`} />{STANCE[s].label}</span>
              ))}
            </div>
          </div>

          <div className="ag-feed" ref={feedRef} aria-live="polite" aria-label="What the experts are saying">
            <div className="ag-feed-head">Conversation</div>
            {!run && <p className="text-muted">Every message between experts shows up here.</p>}
            {run?.plan && (
              <div className="ag-event">
                <Avatar agent={ORCH} size={22} /> <span><b>{ORCH.persona}</b>: {run.plan}</span>
              </div>
            )}
            {run?.feed.map((f) => (
              <div key={f.id} className={`ag-event st-${f.stance}`}>
                <Avatar agent={BY_NAME[f.from]} size={22} />
                <span>
                  <b>{first(f.from)}</b> <span className={`ag-chip st-${f.stance}`}>{STANCE[f.stance]?.verb}</span> <b>{first(f.to)}</b>
                  {f.stance === "brief" && run.nodes[f.to]?.brief ? <span className="text-muted">: {run.nodes[f.to].brief}</span> : f.says && <>: {f.says}</>}
                </span>
              </div>
            ))}
            {run?.phase === "working" && <div className="ag-event"><Shiny text="The experts are writing their memos… tap anyone to read along." /></div>}
            {run?.error && <div className="ag-error">{run.error}</div>}
          </div>
        </div>

        {run && run.final !== null && (
          <div ref={finalRef}>
            <SpotlightCard className="ag-final ag-live-final" color="rgba(61,107,77,.18)">
              <div className="ag-final-head">
                <Avatar agent={ORCH} size={28} /> <BlurText key={run.id} className="ag-live-final-title" text={`${ORCH.persona}'s answer`} />
                {run.phase === "done" && <span className="ag-consensus">The team agrees</span>}
              </div>
              {run.final ? <Markdown text={run.final} /> : <Shiny className="ag-thinking" text={`${ORCH.persona} is pulling it all together…`} />}
              {run.phase === "done" && <NiaListen id={`live-${run.id}-final`} text={run.final} question={run.question} persona={ORCH.persona} />}
            </SpotlightCard>
          </div>
        )}
      </div>
      {!run && <Starters onAsk={(q) => !busy && ask(q)} disabled={busy} className="is-strip" groups={starters} />}
      <Composer onSend={ask} busy={busy} onStop={() => abort.current?.abort()} persona={ORCH.persona} placeholder={placeholder ?? `Ask ${ORCH.persona} and watch the team work…  (Enter to send, Shift+Enter for a new line)`} />
    </>
  );
}
