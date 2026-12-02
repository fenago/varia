import { useState } from "react";
import { MicButton } from "./VoiceControls";
import { reduceMotion } from "./fx";

/** Starter questions: one click sends the full question. `label` is what the button shows. */
export interface StarterGroup {
  group: string;
  items: { label: string; q: string }[];
}
export const STARTERS: StarterGroup[] = [
  {
    group: "New to VARIA? Start here",
    items: [
      { label: "How does this work?", q: "How does this work? Explain VARIA in plain language for someone who has never used it: what it does, who it's for and what happens step by step." },
      { label: "What would I actually do as an instructor?", q: "I teach a course. What would I actually do, step by step, to use VARIA with my next assignment, and how much of my time does it take?" },
      { label: "Why would an employer care?", q: "Why would an employer care about VARIA, and how is it different from a regular internship?" },
      { label: "★ I have an idea: walk me through it", q: "I have an idea for using VARIA and I've never used it. Walk me through exactly what to do, step by step, who does what, and what comes back. Ask me what you need to know first." },
    ],
  },
  {
    group: "Go deeper",
    items: [
      { label: "Plan the first employer co-design session", q: "Plan the first employer co-design session for the ML lending fairness audit: agenda, who to invite, and what we need employers to sign off." },
      { label: "What did the paper find about few-shot prompting?", q: "What exactly did the VARIA paper find about few-shot prompting, and what does it mean for a high-stakes final exam?" },
      { label: "Design the spring pilot as a research study", q: "Design the spring pilot as a design-based research study: research questions, data, IRB steps and the equity analysis." },
    ],
  },
];
export const EXAMPLES = STARTERS.flatMap((g) => g.items.map((i) => i.q));

/** Starter questions as one-click buttons, in two groups. */
export function Starters({ onAsk, disabled, className = "", groups = STARTERS }: { onAsk: (q: string) => void; disabled?: boolean; className?: string; groups?: StarterGroup[] }) {
  return (
    <div className={`ag-starters ${className}`}>
      {groups.map((g) => (
        <div key={g.group} className="ag-starter-group">
          <div className="ag-starter-label">{g.group}</div>
          <div className="ag-starter-row">
            {g.items.map((it) => (
              <button key={it.label} type="button" className="ag-starter" title={it.q} disabled={disabled} onClick={() => onAsk(it.q)}>
                {it.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- composer ----------
export function Composer({ onSend, busy, onStop, placeholder, persona }: { onSend: (t: string) => void; busy: boolean; onStop: () => void; placeholder: string; persona: string }) {
  const [text, setText] = useState("");
  const [voiceMsg, setVoiceMsg] = useState({ text: "", error: false });
  const send = () => {
    const t = text.trim();
    if (!t || busy) return;
    onSend(t);
    setText("");
  };
  return (
    <>
      <form className="ag-composer" onSubmit={(e) => (e.preventDefault(), send())}>
        <MicButton persona={persona} disabled={busy} onMessage={(t, error = false) => setVoiceMsg({ text: t, error })} onTranscript={(t) => onSend(t)} />
        <textarea
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={placeholder}
          rows={3}
          aria-label="Your question"
        />
        {busy ? (
          <button type="button" className="btn btn-secondary ag-send" onClick={onStop}>Stop</button>
        ) : (
          <button type="submit" className={`btn btn-primary ag-send ${reduceMotion() ? "" : "is-shimmer"}`} disabled={!text.trim()}>Send</button>
        )}
      </form>
      <p className={`ag-voice-status ${voiceMsg.error ? "is-error" : ""}`} role="status" aria-live="polite">{voiceMsg.text}</p>
    </>
  );
}

