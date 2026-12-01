/**
 * The Agents tab: chat with any expert on the VARIA team, or ask Marisol (the orchestrator)
 * to bring in the whole team — as a live "room" (LiveView) or a simple thread (TeamChat).
 * Modelled on the buyblack expert app, rebuilt for VARIA's brand and browser-only architecture.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { create } from "zustand";
import { useSettings } from "@lib/store/settings";
import { TEAM, BY_NAME, ORCH, SKEPTIC, GROUPS, NIA, PROJECT_GROUP_LABEL, type AgentInfo } from "../team";
import { streamAgent, expertBrief, routeQuestion, redTeamPrompt, synthesize, loadPrompts, AgentError, type ChatMessage } from "../claude";
import { uploadKnowledge, UPLOAD_EXT, UPLOAD_MAX, UploadError, NO_GITHUB, getTeamCode, setTeamCode } from "../github";
import { useServices } from "@lib/services";
import { speak, speakSummary, voiceFor, autoReadEnabled } from "../voice";
import { Markdown, Avatar, ModelBadge, Shiny, SpotlightCard, ClickSpark } from "./fx";
import { SpeakButton, VoiceBar, VoicePicker, NiaListen } from "./VoiceControls";
import LiveView, { type LiveRun } from "./LiveView";
import { Composer, Starters } from "./Composer";
import { PromptEditor } from "./PromptEditor";
import { PROJECT_TEAM, MAX_TWINS_PER_RUN, useProjectTeam } from "../projectTeam";
import "./agents.css";

export const TEAM_ID = "__team__";

// ---------- conversation state (kept while you move around the app) ----------
export interface UiMessage extends ChatMessage {
  pending?: boolean;
}
export interface TeamExpert {
  agent: string;
  brief: string;
  text: string;
  status: "waiting" | "working" | "done" | "failed";
  error: string;
}
export interface TeamRunState {
  id: number;
  question: string;
  plan: string;
  experts: TeamExpert[];
  final: string | null;
  stage: string;
  streaming?: boolean;
  error: string;
}
interface Conversations {
  selected: string;
  chats: Record<string, UiMessage[]>;
  runs: TeamRunState[];
  liveRuns: LiveRun[];
  view: "live" | "chat";
  set: (patch: Partial<Omit<Conversations, "set">> | ((s: Conversations) => Partial<Conversations>)) => void;
}
const initialView = (): "live" | "chat" => {
  try {
    return localStorage.getItem("varia.agent-team-view") === "chat" ? "chat" : "live";
  } catch {
    return "live";
  }
};
export const useConversations = create<Conversations>((set) => ({
  selected: TEAM_ID,
  chats: {},
  runs: [],
  liveRuns: [],
  view: initialView(),
  set: (patch) => set((s) => (typeof patch === "function" ? patch(s) : patch)),
}));

// ---------- project-team twins (off by default) ----------
function ProjectTeamGroup({ selected, onSelect }: { selected: string; onSelect: (s: string) => void }) {
  const { enabled, selected: picked, setEnabled, toggle } = useProjectTeam();
  if (!PROJECT_TEAM.length) return null;
  return (
    <div className={`ag-group ag-project ${enabled ? "is-on" : ""}`}>
      <div className="ag-group-label">{PROJECT_GROUP_LABEL}</div>
      <label className="ag-project-switch">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        <span>
          <b>Include the project team</b>
          <span className="text-muted"> · simulated perspectives of the MDC, Common Group and Axim team, built from public sources.</span>
        </span>
      </label>
      {enabled && (
        <>
          <p className="ag-project-hint text-muted">Tick up to {MAX_TWINS_PER_RUN} to add their perspective to Marisol's team answers. Click a name to ask them directly.</p>
          {PROJECT_TEAM.map((a) => (
            <div key={a.name} className={`ag-project-row ${selected === a.name ? "is-active" : ""}`}>
              <input type="checkbox" aria-label={`Include ${a.persona} in team answers`} checked={picked.includes(a.name)} onChange={() => toggle(a.name)} />
              <button type="button" className={`ag-agent ${selected === a.name ? "is-active" : ""}`} onClick={() => onSelect(a.name)} title={a.description}>
                <Avatar agent={a} />
                <span className="ag-who">
                  <span className="ag-line1">{a.persona}</span>
                  <span className="ag-line2">{a.title}</span>
                </span>
              </button>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

// ---------- sidebar ----------
const GROUPS_KEY = "varia.agent-groups-open";
function GroupHead({ label, count, open, onToggle }: { label: string; count: number; open: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="ag-group-label ag-group-toggle" aria-expanded={open} onClick={onToggle}>
      <span>{label} <span className="ag-group-count">{count}</span></span>
      <span className={`ag-group-chev ${open ? "is-open" : ""}`} aria-hidden="true">▾</span>
    </button>
  );
}

function Sidebar({ selected, onSelect, open }: { selected: string; onSelect: (s: string) => void; open: boolean }) {
  // Accordion: every group starts open; what you collapse is remembered in this browser.
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(GROUPS_KEY) || "{}") as Record<string, boolean>;
    } catch {
      return {};
    }
  });
  const isOpen = (label: string) => openMap[label] ?? true;
  const toggleGroup = (label: string) =>
    setOpenMap((m) => {
      const next = { ...m, [label]: !(m[label] ?? true) };
      try {
        localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  const groups = GROUPS.map(([label, domains]) => [label, TEAM.filter((a) => domains.includes(a.domain) && a.name !== NIA)] as const).filter(([, list]) => list.length);
  return (
    <nav className={`ag-sidebar ${open ? "is-open" : ""}`} aria-label="Experts">
      <div className="ag-brand">
        <div className="va-kicker">VARIA · expert team</div>
        <strong>{TEAM.length - PROJECT_TEAM.length} experts, one answer</strong>
        <span className="text-muted">Dr. Lee's team for VARIA, AIAA research, the cohort and the community around it.</span>
      </div>
      <button type="button" className={`ag-team-btn ${selected === TEAM_ID ? "is-active" : ""}`} onClick={() => onSelect(TEAM_ID)}>
        <Avatar agent={ORCH} />
        <span className="ag-who">
          <span className="ag-line1">Ask {ORCH.persona} (the whole team) <ModelBadge model={ORCH.model} /></span>
          <span className="ag-line2">She routes your question to the right experts</span>
        </span>
      </button>
      {groups.map(([label, list]) => (
        <div key={label} className={`ag-group ${label.startsWith("★") ? "ag-group-star" : ""}`}>
          <GroupHead label={label} count={list.length} open={isOpen(label)} onToggle={() => toggleGroup(label)} />
          {isOpen(label) && list.map((a) => (
            <button key={a.name} type="button" className={`ag-agent ${selected === a.name ? "is-active" : ""}`} onClick={() => onSelect(a.name)} title={`${a.voice}\n\n${a.style}`}>
              <Avatar agent={a} />
              <span className="ag-who">
                <span className="ag-line1">{a.persona} <ModelBadge model={a.model} /></span>
                <span className="ag-line2">{a.title}</span>
                <span className="ag-line3">{a.voice}</span>
              </span>
            </button>
          ))}
        </div>
      ))}
      <ProjectTeamGroup selected={selected} onSelect={onSelect} />
      <div className="ag-side-foot text-muted">
        Agents and skills live in <code>.claude/</code> of the{" "}
        <a href="https://github.com/fenago/varia" target="_blank" rel="noopener noreferrer">VARIA repository</a>; the same team runs in Claude Code.
      </div>
    </nav>
  );
}

// ---------- add knowledge ----------
function KnowledgePanel({ agent }: { agent: AgentInfo }) {
  const hasToken = useServices((s) => s.github);
  const repo = useServices((s) => s.repo);
  const needsCode = useServices((s) => s.uploadCode);
  const [code, setCode] = useState(getTeamCode);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"note" | "file">("note");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState({ text: "", error: false, busy: false, url: "" });
  const p = agent.persona;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ text: "", error: false, busy: true, url: "" });
    try {
      if (needsCode) setTeamCode(code);
      let res;
      if (mode === "note") {
        if (!note.trim()) throw new UploadError("Write something first.");
        res = await uploadKnowledge({ kind: "note", agent: agent.name, title: title || "Note", content: note });
      } else {
        if (!file) throw new UploadError("Choose a file first.");
        const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
        if (!UPLOAD_EXT.includes(ext)) throw new UploadError("That file type can't be added. Use .md, .txt, .csv or .json — or paste the text as a note.");
        if (file.size > UPLOAD_MAX) throw new UploadError(`That file is ${(file.size / 1_000_000).toFixed(1)} MB. The limit is 1 MB; split it into smaller parts.`);
        res = await uploadKnowledge({ kind: "file", agent: agent.name, filename: file.name, content: await file.text() });
      }
      setStatus({ text: `Saved to ${p}'s knowledge folder (${res.path}). ${p} will use it after the site redeploys, in about 1–2 minutes.`, error: false, busy: false, url: res.url ?? "" });
      setTitle("");
      setNote("");
      setFile(null);
    } catch (err) {
      setStatus({ text: (err as Error).message || "Something went wrong.", error: true, busy: false, url: "" });
    }
  }

  return (
    <section className="ag-knowledge">
      <button type="button" className="btn btn-secondary ag-knowledge-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Close" : `+ Add knowledge to ${p}`}
      </button>
      {open && (
        <form className="blueprint ag-knowledge-panel" onSubmit={save}>
          <i className="corner tl" aria-hidden="true" /><i className="corner tr" aria-hidden="true" /><i className="corner bl" aria-hidden="true" /><i className="corner br" aria-hidden="true" />
          <h5>Teach {p}</h5>
          <p>
            Give {p} your own notes, data or documents — meeting notes, an employer brief, a policy draft, pilot results. {p} reads everything in this folder before every
            answer, here and in Claude Code.
          </p>
          {!hasToken && <p className="ag-warn">{NO_GITHUB}</p>}
          <div className="seg" role="tablist" aria-label="How to add">
            <button type="button" role="tab" aria-selected={mode === "note"} className={`seg-opt ${mode === "note" ? "is-on" : ""}`} onClick={() => setMode("note")}>Write a note</button>
            <button type="button" role="tab" aria-selected={mode === "file"} className={`seg-opt ${mode === "file" ? "is-on" : ""}`} onClick={() => setMode("file")}>Upload a file</button>
          </div>
          {mode === "note" ? (
            <>
              <div className="field">
                <label htmlFor={`kt-${agent.name}`}>Title</label>
                <input id={`kt-${agent.name}`} className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Notes from the first employer co-design session" maxLength={120} />
              </div>
              <div className="field">
                <label htmlFor={`kn-${agent.name}`}>Note</label>
                <textarea id={`kn-${agent.name}`} className="input" rows={6} value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Type or paste plain text for ${p}. You can paste text from a PDF, Word document or email.`} />
              </div>
            </>
          ) : (
            <div className="field">
              <label htmlFor={`kf-${agent.name}`}>File</label>
              <input id={`kf-${agent.name}`} type="file" accept={UPLOAD_EXT.join(",")} onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
          )}
          {needsCode && (
            <div className="field">
              <label htmlFor={`kc-${agent.name}`}>Team code</label>
              <input id={`kc-${agent.name}`} className="input" type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ask the site owner for the code" />
            </div>
          )}
          <ul className="ag-limits">
            <li><b>What works:</b> plain text — Markdown (.md), text (.txt), CSV (.csv) or JSON (.json).</li>
            <li><b>Size limit:</b> 1 MB per document — about 300 pages of text.</li>
            <li><b>PDF or Word?</b> Copy the text and paste it as a note.</li>
            <li><b>Where it goes:</b> <code>knowledge/{agent.name}/</code> in the public <code>{repo}</code> repository. Anyone can read it.</li>
            <li><b>Never add</b> passwords, keys, student records, grades or other private personal information.</li>
          </ul>
          <div className="va-btn-row">
            <button type="submit" className="btn btn-primary" disabled={status.busy || !hasToken}>{status.busy ? "Saving…" : `Save to ${p}'s knowledge`}</button>
          </div>
          {status.text && (
            <p className={status.error ? "ag-error" : "ag-ok"} role="status">
              {status.text} {status.url && <a href={status.url} target="_blank" rel="noopener noreferrer">View on GitHub</a>}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

function AgentHeader({ agent, team }: { agent: AgentInfo; team: boolean }) {
  const docs = agent.knowledge.filter((k) => k !== "README.md");
  return (
    <header className="ag-chat-head">
      <Avatar agent={agent} size={44} />
      <div className="ag-chat-head-body">
        <h3>
          {team ? `Ask the whole team` : `${agent.persona}, ${agent.title}`} <ModelBadge model={agent.model} />
        </h3>
        {team ? (
          <p>
            Talk only to {agent.persona}: she picks the experts, they answer in parallel and debate, {BY_NAME[SKEPTIC]?.persona} stress-tests big decisions, and she writes one
            answer with a 15–30 second spoken summary.
          </p>
        ) : (
          <>
            <p>{agent.description}</p>
            <details className="ag-about">
              <summary>About {agent.persona}: personality, skills and knowledge ({docs.length} document{docs.length === 1 ? "" : "s"})</summary>
              <p className="ag-meta"><b>Personality:</b> {agent.voice}</p>
              <p className="ag-meta"><b>Working style:</b> {agent.style}</p>
              <p className="ag-meta text-muted"><b>Skills:</b> {agent.skills.join(", ")}</p>
              <p className="ag-meta text-muted"><b>Knowledge folder:</b> {docs.length ? docs.join(", ") : "no documents yet"}</p>
            </details>
            <PromptEditor agent={agent} />
            <KnowledgePanel agent={agent} />
          </>
        )}
        {team && <PromptEditor agent={agent} />}
        <VoicePicker agent={agent} />
        <VoiceBar />
      </div>
    </header>
  );
}

function useAutoScroll(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 200) el.scrollTop = el.scrollHeight;
  }, [dep]);
  return ref;
}

const errText = (err: unknown) => ((err as Error)?.name === "AbortError" ? "Stopped." : (err as Error)?.message || String(err));

const GUIDE_STARTERS = [
  "I'm a math professor at Miami Dade College. One of my students is interning at a defense contractor, working on reliability analysis. What exactly do we need to do, and how does it come back to the company?",
  "I'm an instructor and I've never used VARIA. I have one assignment I give every term. What do I do first?",
  "I run faculty development (CIOL). How do I run a one-hour workshop so faculty can try VARIA?",
  "I'm a hiring manager at a local employer. How do I bring a real problem and see the students' work?",
  "I'm a dean. What would a pilot in two or three courses look like, and how would I monitor it?",
];

// ---------- one expert ----------
function ExpertChat({ agent }: { agent: AgentInfo }) {
  const messages = useConversations((s) => s.chats[agent.name]) ?? [];
  const setConv = useConversations((s) => s.set);
  const setMessages = (m: UiMessage[]) => setConv((s) => ({ chats: { ...s.chats, [agent.name]: m } }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);
  const scrollRef = useAutoScroll(messages);

  async function ask(text: string) {
    setError("");
    const history: UiMessage[] = [...messages.filter((m) => !m.pending), { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "", pending: true }]);
    setBusy(true);
    abort.current = new AbortController();
    let answer = "";
    try {
      const done = await streamAgent({
        agent: agent.name,
        messages: history.slice(-40).map(({ role, content }) => ({ role, content })),
        onText: (t) => {
          answer += t;
          setMessages([...history, { role: "assistant", content: answer, pending: true }]);
        },
        signal: abort.current.signal,
      });
      const note = done.stopReason === "max_tokens" ? "\n\n*(Answer reached the length limit.)*" : "";
      setMessages([...history, { role: "assistant", content: answer + note }]);
      // Default: the expert's own 15–30 second spoken summary (the full answer stays on screen).
      if (autoReadEnabled()) speakSummary(`${agent.name}-${history.length}-summary`, answer, voiceFor(agent.name), history[history.length - 1]?.content ?? "", agent.name);
    } catch (err) {
      if ((err as Error).name !== "AbortError") setError(errText(err));
      setMessages(answer ? [...history, { role: "assistant", content: answer + "\n\n*(Incomplete.)*" }] : history.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="ag-messages" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="ag-empty">
            <p>Ask {agent.persona} anything in their area.</p>
            <p className="text-muted">{agent.description}</p>
            {agent.name === "getting-started-guide" && (
              <div className="ag-starters" style={{ marginTop: 10 }}>
                <div className="ag-starter-label">Try an idea</div>
                <div className="ag-starter-row">
                  {GUIDE_STARTERS.map((q) => (
                    <button key={q} type="button" className="ag-starter" disabled={busy} onClick={() => ask(q)}>{q}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`ag-msg is-${m.role}`}>
            {m.role === "assistant" && <Avatar agent={agent} size={30} />}
            <div className="ag-bubble">
              {m.role === "assistant" ? (m.content ? <Markdown text={m.content} /> : <Shiny className="ag-thinking" text={`${agent.persona} is thinking…`} />) : <p>{m.content}</p>}
              {m.role === "assistant" && !m.pending && (
                <NiaListen id={`${agent.name}-${i}`} text={m.content} question={messages[i - 1]?.content ?? ""} persona={agent.persona} agent={agent.name} />
              )}
            </div>
          </div>
        ))}
        {error && <div className="ag-error">{error}</div>}
      </div>
      <Composer onSend={ask} busy={busy} onStop={() => abort.current?.abort()} persona={agent.persona} placeholder={`Ask ${agent.persona}…  (Enter to send, Shift+Enter for a new line)`} />
    </>
  );
}

// ---------- whole team: chat view ----------
function TeamRunView({ run }: { run: TeamRunState }) {
  return (
    <div className="ag-run">
      <div className="ag-msg is-user"><div className="ag-bubble"><p>{run.question}</p></div></div>
      {run.plan && (
        <div className="ag-card ag-plan">
          <Avatar agent={ORCH} size={28} />
          <div><b>{ORCH.persona}'s plan:</b> {run.plan}</div>
        </div>
      )}
      {run.experts.map((e) => (
        <details key={e.agent} className="ag-card ag-expert" open={e.status === "working"}>
          <summary>
            <Avatar agent={BY_NAME[e.agent]} size={24} />
            <b>{BY_NAME[e.agent].persona}</b> <span className="text-muted">{BY_NAME[e.agent].title}</span> <ModelBadge model={BY_NAME[e.agent].model} />
            <span className={`ag-status s-${e.status}`}>{e.status}</span>
          </summary>
          {e.brief && <p className="ag-brief"><b>Brief:</b> {e.brief}</p>}
          {e.text ? <Markdown text={e.text} /> : e.status === "working" && <Shiny className="ag-thinking" text="thinking…" />}
          {e.status === "done" && <SpeakButton id={`run-${run.id}-${e.agent}`} text={e.text} agent={e.agent} persona={BY_NAME[e.agent].persona} />}
          {e.error && <div className="ag-error">{e.error}</div>}
        </details>
      ))}
      {run.final !== null && (
        <SpotlightCard className="ag-final">
          <div className="ag-final-head"><Avatar agent={ORCH} size={28} /> <b>Combined answer from {ORCH.persona}</b></div>
          {run.final ? <Markdown text={run.final} /> : <Shiny className="ag-thinking" text={`${ORCH.persona} is combining the answers…`} />}
          {run.final && !run.stage && !run.streaming && <NiaListen id={`run-${run.id}-final`} text={run.final} question={run.question} persona={ORCH.persona} />}
        </SpotlightCard>
      )}
      {run.stage && <div className="ag-stage"><Shiny text={run.stage} /></div>}
      {run.error && <div className="ag-error">{run.error}</div>}
    </div>
  );
}


function TeamChat() {
  const runs = useConversations((s) => s.runs);
  const setConv = useConversations((s) => s.set);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const scrollRef = useAutoScroll(runs);

  async function ask(question: string) {
    const id = Date.now();
    let run: TeamRunState = { id, question, plan: "", experts: [], final: null, stage: `${ORCH.persona} is choosing the experts…`, error: "" };
    const update = (patch: Partial<TeamRunState> | ((r: TeamRunState) => Partial<TeamRunState>)) => {
      run = { ...run, ...(typeof patch === "function" ? patch(run) : patch) };
      setConv((s) => ({ runs: [...s.runs.filter((r) => r.id !== id), run] }));
    };
    const updateExpert = (agent: string, patch: (e: TeamExpert) => Partial<TeamExpert>) =>
      update((r) => ({ experts: r.experts.map((e) => (e.agent === agent ? { ...e, ...patch(e) } : e)) }));
    update({});
    setBusy(true);
    abort.current = new AbortController();
    const signal = abort.current.signal;
    try {
      const route = await routeQuestion(question, signal);
      const roster: TeamExpert[] = route.experts.map((e) => ({ ...e, text: "", status: "working", error: "" }));
      if (route.red_team) roster.push({ agent: SKEPTIC, brief: "", text: "", status: "waiting", error: "" });
      update({ plan: route.plan, experts: roster, stage: "The experts are working in parallel…" });

      const answerOf = async (agent: string, content: string) => {
        let text = "";
        try {
          await streamAgent({ agent, messages: [{ role: "user", content }], signal, onText: (t) => { text += t; updateExpert(agent, () => ({ text })); } });
          updateExpert(agent, () => ({ status: "done" }));
        } catch (err) {
          updateExpert(agent, () => ({ status: "failed", error: errText(err) }));
          if ((err as Error).name === "AbortError" || (err as AgentError).code === "no_key" || (err as AgentError).code === "auth") throw err;
        }
        return { agent, text };
      };
      const answers = await Promise.all(route.experts.map((e) => answerOf(e.agent, expertBrief(question, e.brief))));

      let redTeam = "";
      if (route.red_team) {
        update({ stage: `${BY_NAME[SKEPTIC].persona} is stress-testing the advice…` });
        updateExpert(SKEPTIC, () => ({ status: "working" }));
        redTeam = (await answerOf(SKEPTIC, redTeamPrompt(question, answers))).text;
      }

      update({ final: "", stage: "", streaming: true });
      let final = "";
      await synthesize({ question, plan: route.plan, answers, redTeam, signal, onText: (t) => { final += t; update({ final }); } });
      update({ stage: "", streaming: false });
      if (autoReadEnabled()) speakSummary(`run-${id}-final-summary`, final, voiceFor(NIA), question);
    } catch (err) {
      update({ stage: "", streaming: false, error: errText(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="ag-messages" ref={scrollRef}>
        {runs.length === 0 && (
          <div className="ag-empty">
            <p>Ask anything. {ORCH.persona} will bring in the right experts and give you one answer. Or press a question to start:</p>
            <Starters onAsk={(q) => !busy && ask(q)} disabled={busy} />
          </div>
        )}
        {runs.map((r) => <TeamRunView key={r.id} run={r} />)}
      </div>
      <Composer onSend={ask} busy={busy} onStop={() => abort.current?.abort()} persona="the team" placeholder="Ask the whole team…  (Enter to send, Shift+Enter for a new line)" />
    </>
  );
}

// ---------- setup notice ----------
function KeyNotice() {
  const own = useSettings((s) => s.apiKey);
  const svc = useServices();
  if (!svc.loaded) return null;
  const claude = !!own || svc.claude;
  if (claude && svc.github && svc.deepgram) return null;
  return (
    <div className={`ag-keynotice ${claude ? "" : "is-blocking"}`} role="note">
      {!claude ? (
        <span>
          <b>The team isn't connected to Claude on this site yet.</b> The site owner adds <code>ANTHROPIC_API_KEY</code> in Netlify, or you can use your own key.{" "}
          <Link to="/settings">Open Setup →</Link>
        </span>
      ) : (
        <span>
          Not set up on this site: {!svc.github && <>adding knowledge (<code>GITHUB_TOKEN</code>)</>}{!svc.github && !svc.deepgram && " and "}{!svc.deepgram && <>voice (<code>DEEPGRAM_API_KEY</code>)</>}.
        </span>
      )}
    </div>
  );
}

export default function AgentsApp() {
  const selected = useConversations((s) => s.selected);
  const view = useConversations((s) => s.view);
  const liveRuns = useConversations((s) => s.liveRuns);
  const setConv = useConversations((s) => s.set);
  const [menuOpen, setMenuOpen] = useState(false);
  const [full, setFull] = useState(false);
  const appRef = useRef<HTMLDivElement>(null);
  const agent = selected === TEAM_ID ? ORCH : BY_NAME[selected] ?? ORCH;
  // Full screen: the browser's real full screen when allowed, otherwise the app fills the window.
  const toggleFull = () => {
    const next = !full;
    setFull(next);
    try {
      if (next && appRef.current?.requestFullscreen && !document.fullscreenElement) void appRef.current.requestFullscreen().catch(() => {});
      if (!next && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    } catch {
      /* not allowed: the CSS overlay still fills the window */
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    const onFs = () => !document.fullscreenElement && setFull(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle("ag-noscroll", full);
    return () => document.body.classList.remove("ag-noscroll");
  }, [full]);
  const setView = (v: "live" | "chat") => {
    setConv({ view: v });
    try {
      localStorage.setItem("varia.agent-team-view", v);
    } catch {
      /* storage unavailable */
    }
  };
  useEffect(() => {
    void loadPrompts(); // warm the prompt bundle while the user reads
  }, []);
  const setLiveRuns = useMemo(() => (fn: (rs: LiveRun[]) => LiveRun[]) => setConv((s) => ({ liveRuns: fn(s.liveRuns) })), [setConv]);

  return (
    <ClickSpark>
      <div className={`ag-app ${full ? "is-full" : ""}`} ref={appRef}>
        <button type="button" className="btn btn-secondary ag-full-btn" onClick={toggleFull} aria-pressed={full} title={full ? "Exit full screen (Esc)" : "Use the whole screen"}>
          {full ? "✕ Exit full screen" : "⛶ Full screen"}
        </button>
        <button type="button" className="btn btn-secondary ag-menu" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen}>
          {menuOpen ? "Close experts" : "☰ Experts"}
        </button>
        <Sidebar selected={selected} onSelect={(s) => (setConv({ selected: s }), setMenuOpen(false))} open={menuOpen} />
        <section className="ag-chat" aria-label="Conversation">
          <KeyNotice />
          <AgentHeader agent={agent} team={selected === TEAM_ID} />
          {selected === TEAM_ID && (
            <div className="ag-view-switch" role="tablist" aria-label="Team view">
              <button type="button" role="tab" aria-selected={view === "live"} className={view === "live" ? "is-on" : ""} onClick={() => setView("live")}>
                Live view <span>watch the team debate</span>
              </button>
              <button type="button" role="tab" aria-selected={view === "chat"} className={view === "chat" ? "is-on" : ""} onClick={() => setView("chat")}>
                Chat view <span>answers in a thread</span>
              </button>
            </div>
          )}
          {selected === TEAM_ID ? (view === "live" ? <LiveView runs={liveRuns} setRuns={setLiveRuns} /> : <TeamChat />) : <ExpertChat key={selected} agent={agent} />}
          <footer className="ag-foot text-muted">
            General information, not legal advice. Experts are AI personas; the Dr. Lee Twin and the stakeholder panel are simulations. Research pack dated December 2026.
          </footer>
        </section>
      </div>
    </ClickSpark>
  );
}
