import { useEffect, useId, useRef, useState } from "react";
import { Mic, Square, Volume2, AudioLines, Play } from "lucide-react";
import { VOICES, voiceById, DEFAULT_VOICES } from "../voices";
import {
  usePrefs, setVoiceFor, setAutoRead, voiceFor, useVoiceEnabled, usePlayback, speak, stopSpeaking,
  clearPlaybackError, recordingSupported, startRecording, transcribe, micErrorMessage, speakSummary, useSummary,
  NOT_SET_UP, type Recording,
} from "../voice";
import type { AgentInfo } from "../team";

const I = { size: 16, strokeWidth: 1.5 } as const;

// ---------- microphone: press to talk, press again (or pause) to send ----------
export function MicButton({ onTranscript, disabled, persona, onMessage }: {
  onTranscript: (t: string) => void;
  disabled?: boolean;
  persona: string;
  onMessage: (t: string, error?: boolean) => void;
}) {
  const enabled = useVoiceEnabled();
  const [state, setState] = useState<"idle" | "starting" | "recording" | "transcribing">("idle");
  const rec = useRef<Recording | null>(null);
  const aborter = useRef<AbortController | null>(null);

  useEffect(() => () => { rec.current?.stop(); aborter.current?.abort(); }, []);

  async function finish(auto = false) {
    const r = rec.current;
    if (!r) return;
    rec.current = null;
    r.stop();
    const { blob, heardSpeech } = await r.done;
    if ((auto && !heardSpeech) || blob.size < 1000) {
      setState("idle");
      return onMessage("I didn't hear anything. Press the mic and start talking, or type your question.", true);
    }
    setState("transcribing");
    onMessage("Turning your words into text…");
    aborter.current = new AbortController();
    try {
      const text = await transcribe(blob, aborter.current.signal);
      onMessage("");
      onTranscript(text);
    } catch (err) {
      if ((err as Error).name !== "AbortError") onMessage((err as Error).message, true);
    } finally {
      setState("idle");
    }
  }

  async function toggle() {
    if (!enabled) return onMessage(NOT_SET_UP, true);
    if (!recordingSupported()) return onMessage("This browser can't record audio. Type your question instead.", true);
    if (state === "recording") return finish();
    if (state !== "idle") return;
    stopSpeaking();
    setState("starting");
    try {
      rec.current = await startRecording({ onAutoStop: () => finish(true) });
      setState("recording");
      onMessage(`Listening… Ask ${persona} your question. Press the mic again, or pause, to send.`);
    } catch (err) {
      rec.current = null;
      setState("idle");
      onMessage(micErrorMessage(err), true);
    }
  }

  const recording = state === "recording";
  const busy = state === "starting" || state === "transcribing";
  const label = recording ? "Stop recording and send" : state === "transcribing" ? "Transcribing your question" : "Ask by voice";
  return (
    <button
      type="button"
      className={`ag-mic ${recording ? "is-recording" : ""} ${enabled ? "" : "is-off"}`}
      onClick={toggle}
      aria-pressed={recording}
      aria-label={label}
      title={enabled ? label : NOT_SET_UP}
      aria-disabled={disabled || busy || undefined}
      disabled={disabled && !recording}
    >
      {recording ? <Square {...I} /> : state === "transcribing" ? <AudioLines {...I} /> : <Mic {...I} />}
    </button>
  );
}

// ---------- speaker button on each reply ----------
export function SpeakButton({ id, text, agent, persona }: { id: string; text: string; agent: string; persona: string }) {
  const enabled = useVoiceEnabled();
  const playback = usePlayback();
  usePrefs();
  if (!text || !enabled) return null;
  const mine = playback.id === id;
  const label = mine ? `Stop reading ${persona}'s answer` : `Read ${persona}'s answer aloud`;
  return (
    <button type="button" className={`ag-speak ${mine ? "is-active" : ""}`} onClick={() => (mine ? stopSpeaking() : speak(id, text, voiceFor(agent)))} aria-label={label} title={label} aria-pressed={mine}>
      {mine ? <Square {...I} /> : <Volume2 {...I} />}
      <span>{mine ? (playback.state === "loading" ? "Loading…" : "Stop") : "Listen"}</span>
    </button>
  );
}

// ---------- Marisol's answer: 15–30 second spoken summary + full read ----------
export function NiaListen({ id, text, question, persona, agent = "orchestrator" }: { id: string; text: string; question: string; persona: string; agent?: string }) {
  const enabled = useVoiceEnabled();
  const playback = usePlayback();
  usePrefs();
  const sumId = `${id}-summary`;
  const summary = useSummary(sumId);
  if (!text) return null;
  const mine = playback.id === sumId;
  const label = enabled
    ? mine ? `Stop ${persona}'s summary` : `Hear ${persona}'s 15–30 second summary`
    : `Write ${persona}'s 15–30 second summary`;
  return (
    <div className="ag-nia-listen">
      <div className="ag-nia-buttons">
        <button
          type="button"
          className={`ag-speak is-summary ${mine ? "is-active" : ""}`}
          onClick={() => (mine ? stopSpeaking() : speakSummary(sumId, text, voiceFor(agent), question))}
          aria-label={label}
          title={label}
          aria-pressed={mine}
        >
          {mine ? <Square {...I} /> : <Volume2 {...I} />}
          <span>
            {mine
              ? playback.state === "loading" ? `${persona} is summarizing…` : "Stop"
              : `${persona}'s summary${summary ? ` · ${summary.seconds}s` : " · 30s"}`}
          </span>
        </button>
        <SpeakButton id={`${id}-full`} text={text} agent={agent} persona={persona} />
      </div>
      {summary && (
        <p className="ag-nia-summary">
          <b>{persona}'s summary:</b> {summary.summary}
        </p>
      )}
    </div>
  );
}

// ---------- header controls: read-aloud toggle + global stop + playback errors ----------
export function VoiceBar() {
  const prefs = usePrefs();
  const enabled = useVoiceEnabled();
  const playback = usePlayback();
  const id = useId();
  return (
    <div className="ag-voice-bar">
      {enabled ? (
        <label className="ag-switch" htmlFor={id}>
          <input id={id} type="checkbox" role="switch" checked={prefs.autoRead} onChange={(e) => setAutoRead(e.target.checked)} />
          <span className="ag-track" aria-hidden="true"><span className="ag-thumb" /></span>
          <span>Read answers aloud</span>
        </label>
      ) : (
        <span className="ag-voice-note">Voice is off · add a Deepgram key in <a href="/settings#agent-keys">Setup</a> to talk and listen.</span>
      )}
      {playback.state !== "idle" && (
        <button type="button" className="ag-stop-speaking" onClick={stopSpeaking}>
          <Square {...I} /> <span>{playback.state === "loading" ? "Preparing audio…" : "Stop speaking"}</span>
        </button>
      )}
      {playback.error && (
        <span className="ag-voice-error" role="alert">
          {playback.error}{" "}
          <button type="button" className="ag-link" onClick={clearPlaybackError}>Dismiss</button>
        </span>
      )}
    </div>
  );
}

// ---------- voice persona: shown in the expert card, with a picker and preview ----------
export function VoicePicker({ agent }: { agent: AgentInfo }) {
  const prefs = usePrefs();
  const enabled = useVoiceEnabled();
  const playback = usePlayback();
  const [open, setOpen] = useState(false);
  const selectId = useId();
  if (!enabled) return null;
  const current = voiceFor(agent.name);
  const v = voiceById(current);
  const isDefault = current === DEFAULT_VOICES[agent.name] || !prefs.voices[agent.name];
  const previewId = `preview-${agent.name}`;
  const previewing = playback.id === previewId;
  const sample = `Hi, I'm ${agent.persona}, your ${agent.title}. This is how I'll sound when I read my answers to you.`;
  return (
    <div className="ag-voice-persona">
      <p>
        <b>Voice:</b> {v.name} <span className="text-muted">· {v.traits} · {v.accent}{isDefault ? " · default" : ""}</span>{" "}
        <button type="button" className="ag-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Done" : "Change voice"}
        </button>
      </p>
      {open && (
        <div className="ag-voice-picker">
          <label htmlFor={selectId}>Voice for {agent.persona}</label>
          <select id={selectId} className="input" value={current} onChange={(e) => { stopSpeaking(); setVoiceFor(agent.name, e.target.value); }}>
            {VOICES.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} — {o.traits} ({o.accent}){o.id === DEFAULT_VOICES[agent.name] ? " · default" : ""}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-secondary" onClick={() => (previewing ? stopSpeaking() : speak(previewId, sample, current))} aria-pressed={previewing}>
            {previewing ? <Square {...I} /> : <Play {...I} />} <span>{previewing ? "Stop preview" : "Preview"}</span>
          </button>
          {!isDefault && (
            <button type="button" className="ag-link" onClick={() => setVoiceFor(agent.name, null)}>Reset to default</button>
          )}
        </div>
      )}
    </div>
  );
}
