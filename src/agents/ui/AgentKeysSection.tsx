/**
 * Settings section: the services this site provides keys for. The keys live in Netlify
 * environment variables (ANTHROPIC_API_KEY, GITHUB_TOKEN, DEEPGRAM_API_KEY) and are used
 * only on the server, so visitors never paste anything. The buttons test each service.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Blueprint, Pill } from "@ui/components";
import { useServices } from "@lib/services";
import { verifyGithub } from "../github";

async function verifyVoice(): Promise<string> {
  const res = await fetch("/api/speak", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "Hi." }) });
  if (!res.ok) {
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(d.error || `Voice check failed (${res.status}).`);
  }
  await res.blob();
  return "Voice works.";
}

type Check = { state: "idle" | "busy" | "ok" | "bad"; text: string };

function Row({ on, name, env, what }: { on: boolean; name: string; env: string; what: string }) {
  return (
    <li style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
      {on ? <Pill gate="pass">On</Pill> : <Pill gate="watch">Not set</Pill>}
      <span>
        <b>{name}</b> — {what} <span className="va-mono va-muted-115">({env})</span>
      </span>
    </li>
  );
}

export function AgentKeysSection() {
  const s = useServices();
  const [ghCheck, setGhCheck] = useState<Check>({ state: "idle", text: "" });
  const [dgCheck, setDgCheck] = useState<Check>({ state: "idle", text: "" });

  useEffect(() => {
    if (window.location.hash === "#agent-keys") document.getElementById("agent-keys")?.scrollIntoView({ block: "start" });
  }, []);

  const run = async (set: (c: Check) => void, fn: () => Promise<string>) => {
    set({ state: "busy", text: "" });
    try {
      set({ state: "ok", text: await fn() });
    } catch (e) {
      set({ state: "bad", text: (e as Error).message });
    }
  };

  return (
    <Blueprint style={{ padding: "20px 22px" }} id="agent-keys">
      <h6 style={{ margin: "0 0 4px" }}>Keys this site provides</h6>
      <p style={{ margin: "0 0 12px", fontSize: 15.5, lineHeight: 1.6, maxWidth: "72ch" }}>
        Nobody using VARIA needs to paste a key. The site's keys are kept as Netlify environment variables and used only on the server; the browser never sees them.
        {!s.loaded && " Checking…"}
        {s.loaded && !s.claude && !s.github && !s.deepgram && " None are connected here (on a local dev server this is expected; run `netlify dev` to use them)."}
      </p>
      <ul style={{ listStyle: "none", padding: 0, margin: "0 0 14px", display: "grid", gap: 8, fontSize: 15.5 }}>
        <Row on={s.claude} name="Claude" env="ANTHROPIC_API_KEY" what="generation, judging, extraction and the expert team" />
        <Row on={s.github} name="GitHub" env="GITHUB_TOKEN" what={`"Add knowledge" commits to ${s.repo}`} />
        <Row on={s.deepgram} name="Deepgram" env="DEEPGRAM_API_KEY" what="voice questions and spoken answers in the Agents tab" />
      </ul>
      {s.uploadCode && <p className="va-muted-12" style={{ margin: "0 0 12px" }}>Adding knowledge asks for the team code (KNOWLEDGE_UPLOAD_CODE).</p>}
      <div className="va-btn-row">
        <button type="button" className="btn btn-secondary" disabled={!s.github || ghCheck.state === "busy"} onClick={() => run(setGhCheck, verifyGithub)}>
          {ghCheck.state === "busy" ? "Checking…" : "Check GitHub"}
        </button>
        <button type="button" className="btn btn-secondary" disabled={!s.deepgram || dgCheck.state === "busy"} onClick={() => run(setDgCheck, verifyVoice)}>
          {dgCheck.state === "busy" ? "Checking…" : "Check voice"}
        </button>
        <Link className="btn btn-ghost" to="/agents">Open the expert team</Link>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
        {ghCheck.state === "ok" && <Pill gate="pass">{ghCheck.text}</Pill>}
        {ghCheck.state === "bad" && <Pill gate="fail">{ghCheck.text}</Pill>}
        {dgCheck.state === "ok" && <Pill gate="pass">{dgCheck.text}</Pill>}
        {dgCheck.state === "bad" && <Pill gate="fail">{dgCheck.text}</Pill>}
      </div>
    </Blueprint>
  );
}
