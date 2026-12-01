/** Settings section for the Agents tab's optional keys: GitHub (Add knowledge) and Deepgram (voice). */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Blueprint, BlueprintButton, Field, Pill } from "@ui/components";
import { useAgentKeys, DEFAULT_REPO, DEFAULT_BRANCH } from "../keys";
import { verifyGithub } from "../github";

async function verifyDeepgram(key: string): Promise<string> {
  const res = await fetch("https://api.deepgram.com/v1/speak?model=aura-2-thalia-en", {
    method: "POST",
    headers: { authorization: `Token ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ text: "Hi." }),
  });
  if (res.status === 401 || res.status === 403) throw new Error("Deepgram rejected the key.");
  if (!res.ok) throw new Error(`Deepgram returned ${res.status}.`);
  await res.blob();
  return "Voice works.";
}

type Check = { state: "idle" | "busy" | "ok" | "bad"; text: string };

export function AgentKeysSection() {
  const k = useAgentKeys();
  const [gh, setGh] = useState(k.githubToken ?? "");
  const [repo, setRepo] = useState(k.githubRepo);
  const [branch, setBranch] = useState(k.githubBranch);
  const [dg, setDg] = useState(k.deepgramKey ?? "");
  const [remember, setRemember] = useState(k.remember);
  const [show, setShow] = useState(false);
  const [ghCheck, setGhCheck] = useState<Check>({ state: "idle", text: "" });
  const [dgCheck, setDgCheck] = useState<Check>({ state: "idle", text: "" });
  const [saved, setSaved] = useState("");

  useEffect(() => {
    if (window.location.hash === "#agent-keys") document.getElementById("agent-keys")?.scrollIntoView({ block: "start" });
  }, []);

  const save = () => {
    k.save({ githubToken: gh, githubRepo: /^[\w.-]+\/[\w.-]+$/.test(repo.trim()) ? repo.trim() : DEFAULT_REPO, githubBranch: branch.trim() || DEFAULT_BRANCH, deepgramKey: dg, remember });
    setSaved(remember ? "Saved on this device." : "Saved for this browser tab; forgotten when it closes.");
  };

  return (
    <Blueprint style={{ padding: "20px 22px" }} id="agent-keys">
      <div className="va-row-flex" style={{ marginBottom: 4 }}>
        <h6 style={{ margin: 0 }}>Expert team keys (optional)</h6>
        <span style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}>
          {k.githubToken ? <Pill gate="pass">GitHub set</Pill> : <Pill gate="watch">No GitHub token</Pill>}
          {k.deepgramKey ? <Pill gate="pass">Voice on</Pill> : <Pill gate="watch">Voice off</Pill>}
        </span>
      </div>
      <p style={{ margin: "0 0 14px", fontSize: 15.5, lineHeight: 1.6, maxWidth: "72ch" }}>
        The <Link to="/agents">Agents</Link> tab uses your Claude key above. Two more keys switch on its extras. Like the Claude key, they stay in this browser and go only to
        their own service: the GitHub token to <span className="va-mono">api.github.com</span>, the Deepgram key to <span className="va-mono">api.deepgram.com</span>.
      </p>

      <Field label="GitHub token — Add knowledge" htmlFor="ghToken" hint={`A fine-grained personal access token with access to ${repo || DEFAULT_REPO} and "Contents: Read and write". Saving knowledge commits a file to knowledge/<agent>/ and the site redeploys.`}>
        <div style={{ display: "flex", gap: 8 }}>
          <input id="ghToken" className="input va-key-input" type={show ? "text" : "password"} autoComplete="off" spellCheck={false} value={gh} onChange={(e) => setGh(e.target.value)} placeholder="github_pat_…" style={{ flex: 1 }} />
          <button type="button" className="btn btn-secondary" onClick={() => setShow((v) => !v)}>{show ? "Hide" : "Show"}</button>
        </div>
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)", gap: 12, marginTop: 10 }} className="va-split">
        <Field label="Repository" htmlFor="ghRepo" hint="owner/name">
          <input id="ghRepo" className="input" value={repo} onChange={(e) => setRepo(e.target.value)} spellCheck={false} />
        </Field>
        <Field label="Branch" htmlFor="ghBranch">
          <input id="ghBranch" className="input" value={branch} onChange={(e) => setBranch(e.target.value)} spellCheck={false} />
        </Field>
      </div>

      <div style={{ marginTop: 14 }}>
        <Field label="Deepgram API key — voice" htmlFor="dgKey" hint="Lets you ask by voice and hear answers, including Marisol's 15–30 second summary. Create a key in the Deepgram console.">
          <input id="dgKey" className="input va-key-input" type={show ? "text" : "password"} autoComplete="off" spellCheck={false} value={dg} onChange={(e) => setDg(e.target.value)} placeholder="Deepgram key" />
        </Field>
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15.5, margin: "10px 0 14px", cursor: "pointer" }}>
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Remember on this device
        <span className="va-muted-115">— otherwise these keys are forgotten when this tab closes</span>
      </label>

      <div className="va-btn-row">
        <BlueprintButton onClick={save}>Save keys</BlueprintButton>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!gh.trim() || ghCheck.state === "busy"}
          onClick={async () => {
            save();
            setGhCheck({ state: "busy", text: "" });
            try {
              setGhCheck({ state: "ok", text: await verifyGithub() });
            } catch (e) {
              setGhCheck({ state: "bad", text: (e as Error).message });
            }
          }}
        >
          {ghCheck.state === "busy" ? "Checking…" : "Check GitHub"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!dg.trim() || dgCheck.state === "busy"}
          onClick={async () => {
            save();
            setDgCheck({ state: "busy", text: "" });
            try {
              setDgCheck({ state: "ok", text: await verifyDeepgram(dg.trim()) });
            } catch (e) {
              setDgCheck({ state: "bad", text: (e as Error).message });
            }
          }}
        >
          {dgCheck.state === "busy" ? "Checking…" : "Check voice"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => { k.forget("github"); k.forget("deepgram"); setGh(""); setDg(""); setSaved("Keys forgotten."); }} disabled={!k.githubToken && !k.deepgramKey}>
          Forget these keys
        </button>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
        {ghCheck.state === "ok" && <Pill gate="pass">{ghCheck.text}</Pill>}
        {ghCheck.state === "bad" && <Pill gate="fail">{ghCheck.text}</Pill>}
        {dgCheck.state === "ok" && <Pill gate="pass">{dgCheck.text}</Pill>}
        {dgCheck.state === "bad" && <Pill gate="fail">{dgCheck.text}</Pill>}
      </div>
      {saved && <div className="va-muted-12" style={{ marginTop: 8 }}>{saved}</div>}
    </Blueprint>
  );
}
