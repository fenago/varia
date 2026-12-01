/**
 * Voice for the Agents tab, straight from the browser with the user's own Deepgram key
 * (Deepgram allows browser requests): record a question (MediaRecorder → Deepgram nova-3)
 * and read answers aloud (Deepgram Aura-2). Marisol's 15–30 second spoken summary is
 * written by Claude (claude.ts) and read with her voice.
 */
import { useSyncExternalStore } from "react";
import { DEFAULT_VOICES, FALLBACK_VOICE, VOICE_IDS, SPEAK_MAX_CHARS } from "./voices";
import { agentKeys, useAgentKeys } from "./keys";
import { summarizeForSpeech } from "./claude";

export class VoiceError extends Error {
  code?: "voice_not_configured" | "auth";
  constructor(message: string, code?: VoiceError["code"]) {
    super(message);
    this.code = code;
  }
}

export const NOT_SET_UP = "Voice isn't set up yet: add a Deepgram key in Setup → API key & models. You can keep typing your questions.";

// ---------- preferences (remembered in this browser) ----------
const VOICE_KEY = "varia.agent-voices";
const AUTO_KEY = "varia.agent-read-aloud";
const store = <T,>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
};
const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the choice lasts for this visit only */
  }
};

interface Prefs {
  voices: Record<string, string>;
  autoRead: boolean;
}
let prefs: Prefs = { voices: store<Record<string, string>>(VOICE_KEY, {}), autoRead: store(AUTO_KEY, false) };
const prefListeners = new Set<() => void>();
const emitPrefs = () => prefListeners.forEach((l) => l());

export function voiceFor(agent: string): string {
  const chosen = prefs.voices[agent];
  return chosen && VOICE_IDS.has(chosen) ? chosen : DEFAULT_VOICES[agent] || FALLBACK_VOICE;
}
export function setVoiceFor(agent: string, voiceId: string | null) {
  const voices = { ...prefs.voices };
  if (!voiceId || voiceId === DEFAULT_VOICES[agent]) delete voices[agent];
  else voices[agent] = voiceId;
  prefs = { ...prefs, voices };
  save(VOICE_KEY, voices);
  emitPrefs();
}
export const autoReadEnabled = () => prefs.autoRead && voiceEnabled();
export function setAutoRead(on: boolean) {
  prefs = { ...prefs, autoRead: on };
  save(AUTO_KEY, on);
  emitPrefs();
}
export function usePrefs(): Prefs {
  return useSyncExternalStore(
    (l) => (prefListeners.add(l), () => prefListeners.delete(l)),
    () => prefs,
  );
}

export const voiceEnabled = () => !!agentKeys().deepgramKey;
export function useVoiceEnabled(): boolean {
  return !!useAgentKeys((s) => s.deepgramKey);
}

// ---------- text → speakable chunks ----------
/** Turns Markdown into plain sentences for speech. */
export function speakableText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^[ \t]*\|?[ \t]*:?-{3,}.*$/gm, "")
    .replace(/^[ \t]*\|(.+)\|[ \t]*$/gm, (_m, row: string) => row.split("|").map((c) => c.trim()).filter(Boolean).join(", ") + ".")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\*\*|__|\*|_|~~/g, "")
    .replace(/HANDOFF\s*→/g, "Handoff to")
    .replace(/→/g, " to ")
    .replace(/\bVARIA\b/g, "Varia")
    .replace(/\n{2,}/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}
export function chunkText(text: string, max = Math.min(1500, SPEAK_MAX_CHARS)): string[] {
  const sentences = text.match(/[^.!?\n]+[.!?]*[\s\n]*|[\n]+/g) || [text];
  const chunks: string[] = [];
  let cur = "";
  const push = () => {
    if (cur.trim()) chunks.push(cur.trim());
  };
  for (let s of sentences) {
    if ((cur + s).length <= max) {
      cur += s;
      continue;
    }
    push();
    cur = "";
    while (s.length > max) {
      const cut = s.lastIndexOf(" ", max) > max / 2 ? s.lastIndexOf(" ", max) : max;
      chunks.push(s.slice(0, cut).trim());
      s = s.slice(cut);
    }
    cur = s;
  }
  push();
  return chunks;
}

// ---------- playback queue ----------
interface Playback {
  id: string | null;
  state: "idle" | "loading" | "playing";
  error: string;
}
let playback: Playback = { id: null, state: "idle", error: "" };
const playListeners = new Set<() => void>();
const setPlayback = (p: Partial<Playback>) => {
  playback = { ...playback, ...p };
  playListeners.forEach((l) => l());
};
export function usePlayback(): Playback {
  return useSyncExternalStore((l) => (playListeners.add(l), () => playListeners.delete(l)), () => playback);
}

let session = 0;
let audio: HTMLAudioElement | null = null;
let aborter: AbortController | null = null;

async function deepgramError(res: Response): Promise<VoiceError> {
  if (res.status === 401 || res.status === 403) return new VoiceError("Deepgram rejected the key. Check it in Setup → API key & models.", "auth");
  let msg = "";
  try {
    const data = (await res.json()) as { err_msg?: string; message?: string };
    msg = data.err_msg || data.message || "";
  } catch {
    /* not JSON */
  }
  return new VoiceError(`Deepgram error ${res.status}${msg ? `: ${msg}` : ""}`);
}

async function fetchAudio(text: string, voice: string, signal: AbortSignal): Promise<string> {
  const key = agentKeys().deepgramKey;
  if (!key) throw new VoiceError(NOT_SET_UP, "voice_not_configured");
  const model = VOICE_IDS.has(voice) ? voice : FALLBACK_VOICE;
  const res = await fetch(`https://api.deepgram.com/v1/speak?model=${encodeURIComponent(model)}`, {
    method: "POST",
    headers: { authorization: `Token ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ text: text.slice(0, SPEAK_MAX_CHARS) }),
    signal,
  });
  if (!res.ok) throw await deepgramError(res);
  return URL.createObjectURL(await res.blob());
}

export function stopSpeaking() {
  session++;
  aborter?.abort();
  aborter = null;
  if (audio) {
    audio.pause();
    audio.src = "";
    audio = null;
  }
  setPlayback({ id: null, state: "idle" });
}

/** Speak `markdown` with `voice`. `id` identifies the message (so its button can show "Stop"). */
export async function speak(id: string, markdown: string, voice: string): Promise<void> {
  stopSpeaking();
  const mine = ++session;
  if (!voiceEnabled()) return setPlayback({ error: NOT_SET_UP });
  const chunks = chunkText(speakableText(markdown));
  if (!chunks.length) return;
  aborter = new AbortController();
  const signal = aborter.signal;
  setPlayback({ id, state: "loading", error: "" });
  try {
    let next: Promise<string> | null = fetchAudio(chunks[0], voice, signal);
    for (let i = 0; i < chunks.length; i++) {
      const url: string = await next!;
      if (mine !== session) return URL.revokeObjectURL(url);
      next = i + 1 < chunks.length ? fetchAudio(chunks[i + 1], voice, signal) : null;
      next?.catch(() => {});
      const el = new Audio(url);
      audio = el;
      setPlayback({ id, state: "playing" });
      await new Promise<void>((resolve, reject) => {
        el.onended = () => resolve();
        el.onerror = () => reject(new VoiceError("This browser couldn't play the audio."));
        el.play().catch(reject);
      });
      URL.revokeObjectURL(url);
      if (mine !== session) return;
    }
    if (mine === session) setPlayback({ id: null, state: "idle" });
  } catch (err) {
    const e = err as Error;
    if (mine !== session || e.name === "AbortError") return;
    const message = e.name === "NotAllowedError" ? "Your browser blocked audio playback. Press the speaker button to play the answer." : e.message;
    setPlayback({ id: null, state: "idle", error: message });
  }
}

export function clearPlaybackError() {
  setPlayback({ error: "" });
}

// ---------- recording ----------
export const recordingSupported = () =>
  typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== "undefined";

function pickMimeType(): string {
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (window.MediaRecorder.isTypeSupported?.(t)) return t;
  }
  return "";
}

export function micErrorMessage(err: unknown): string {
  const e = err as { name?: string; message?: string };
  switch (e?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Microphone access is blocked. Allow the microphone for this site in your browser settings, or type your question.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No microphone was found. Connect one, or type your question.";
    case "NotReadableError":
      return "Your microphone is being used by another app. Close it and try again, or type your question.";
    default:
      return e?.message || "The microphone couldn't start. Type your question instead.";
  }
}

export interface Recording {
  stop: () => void;
  done: Promise<{ blob: Blob; heardSpeech: boolean }>;
}

/**
 * Starts recording. Stops automatically after ~1.5 s of silence once speech has started,
 * after 8 s with no speech, or after 60 s.
 */
export async function startRecording({ onAutoStop }: { onAutoStop?: () => void } = {}): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const parts: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size) parts.push(e.data);
  };

  let heardSpeech = false;
  let ctx: AudioContext | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  const started = Date.now();
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    let quietSince = Date.now();
    timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      const rms = Math.sqrt(sum / buf.length);
      const now = Date.now();
      if (rms > 0.02) {
        heardSpeech = true;
        quietSince = now;
      }
      if ((heardSpeech && now - quietSince > 1500) || (!heardSpeech && now - started > 8000) || now - started > 60000) {
        stop();
        onAutoStop?.();
      }
    }, 100);
  } catch {
    heardSpeech = true; // no Web Audio: rely on the user pressing stop
  }

  const done = new Promise<{ blob: Blob; heardSpeech: boolean }>((resolve) => {
    recorder.onstop = () => {
      if (timer) clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
      resolve({ blob: new Blob(parts, { type: recorder.mimeType || mimeType || "audio/webm" }), heardSpeech });
    };
  });
  recorder.start(250);
  return { stop, done };
}

export async function transcribe(blob: Blob, signal?: AbortSignal): Promise<string> {
  const key = agentKeys().deepgramKey;
  if (!key) throw new VoiceError(NOT_SET_UP, "voice_not_configured");
  const res = await fetch("https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&punctuate=true", {
    method: "POST",
    headers: { authorization: `Token ${key}`, "content-type": blob.type || "audio/webm" },
    body: blob,
    signal,
  });
  if (!res.ok) throw await deepgramError(res);
  const data = (await res.json()) as { results?: { channels?: { alternatives?: { transcript?: string }[] }[] } };
  const transcript = data.results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim() || "";
  if (!transcript) throw new VoiceError("I didn't catch that. Try again, a little closer to the microphone, or type your question.");
  return transcript;
}

// ---------- Marisol's spoken summary (15–30 seconds) ----------
type Summary = { summary: string; seconds: number };
const summaries = new Map<string, Summary | Promise<Summary>>();
const summaryListeners = new Set<() => void>();
const notifySummaries = () => summaryListeners.forEach((l) => l());
export function useSummary(id: string): Summary | null {
  return useSyncExternalStore(
    (l) => (summaryListeners.add(l), () => summaryListeners.delete(l)),
    () => {
      const v = summaries.get(id);
      return v && !(v instanceof Promise) ? v : null;
    },
  );
}
export function getSummary(id: string, text: string, question: string): Promise<Summary> {
  const have = summaries.get(id);
  if (have) return have instanceof Promise ? have : Promise.resolve(have);
  const p = summarizeForSpeech(text, question);
  summaries.set(id, p);
  p.then(
    (v) => {
      summaries.set(id, v);
      notifySummaries();
    },
    () => summaries.delete(id),
  );
  return p;
}
/** Write (once) and read Marisol's 15–30 second summary aloud. Without a Deepgram key, it shows as text. */
export async function speakSummary(id: string, text: string, voice: string, question = ""): Promise<void> {
  stopSpeaking();
  const mine = ++session;
  setPlayback({ id, state: "loading", error: "" });
  try {
    const { summary } = await getSummary(id, text, question);
    if (mine !== session) return;
    if (!voiceEnabled()) return setPlayback({ id: null, state: "idle" });
    return speak(id, summary, voice);
  } catch (err) {
    if (mine !== session) return;
    setPlayback({ id: null, state: "idle", error: (err as Error).message });
  }
}
