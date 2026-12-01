import { useState } from "react";
import { MicButton } from "./VoiceControls";
import { reduceMotion } from "./fx";

export const EXAMPLES = [
  "Plan the first employer co-design session for the ML lending fairness audit: agenda, who to invite, and what we need employers to sign off.",
  "What exactly did the VARIA paper find about few-shot prompting, and what does it mean for a high-stakes final exam?",
  "Design the spring pilot as a design-based research study: research questions, data, IRB steps and the equity analysis.",
];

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

