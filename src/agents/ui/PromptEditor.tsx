/** Edit an agent's system prompt (its own instructions): try it in this browser, or save it for everyone. */
import { useEffect, useState } from "react";
import { loadPrompts } from "../claude";
import { clearOverride, overrideFor, PROMPT_MAX, saveForEveryone, setLocalOverride, useOverrides } from "../promptOverrides";
import { getTeamCode, setTeamCode } from "../github";
import { useServices } from "@lib/services";
import type { AgentInfo } from "../team";

export function PromptEditor({ agent }: { agent: AgentInfo }) {
  const overrides = useOverrides();
  const o = overrides[agent.name];
  const canShare = useServices((s) => s.github);
  const needsCode = useServices((s) => s.uploadCode);
  const [open, setOpen] = useState(false);
  const [def, setDef] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [code, setCode] = useState(getTeamCode);
  const [status, setStatus] = useState({ text: "", error: false, busy: false, url: "" });

  useEffect(() => {
    if (!open || def !== null) return;
    void loadPrompts().then((p) => {
      const d = p.bodies?.[agent.name] ?? "";
      setDef(d);
      setText(overrideFor(agent.name)?.body ?? d);
    });
  }, [open, def, agent.name]);
  useEffect(() => {
    setDef(null);
    setStatus({ text: "", error: false, busy: false, url: "" });
  }, [agent.name]);

  const changed = def !== null && text.trim() !== (o?.body ?? def).trim();
  const differsFromDefault = def !== null && text.trim() !== def.trim();
  const p = agent.persona;

  async function shareIt() {
    setStatus({ text: "", error: false, busy: true, url: "" });
    try {
      if (needsCode) setTeamCode(code);
      const r = await saveForEveryone(agent.name, text);
      setStatus({ text: `Saved to ${r.path}. Everyone gets the new ${p} after the site redeploys (about 1–2 minutes); this browser uses it now.`, error: false, busy: false, url: r.url ?? "" });
    } catch (e) {
      setStatus({ text: (e as Error).message, error: true, busy: false, url: "" });
    }
  }

  return (
    <details className="ag-about ag-prompt" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>
        Personality &amp; instructions (system prompt)
        {o && <span className={`ag-prompt-tag ${o.shared ? "is-shared" : ""}`}>{o.shared ? "saved for everyone · deploying" : "edited in this browser"}</span>}
      </summary>
      {def === null ? (
        <p className="ag-meta text-muted">Loading {p}'s instructions…</p>
      ) : (
        <>
          <p className="ag-meta text-muted">
            This is how {p} thinks and answers: personality, tone, answer length, what to ask, what to avoid. Edit it in plain language. {p}'s skills, the research pack
            and the knowledge folder are added automatically after it.
          </p>
          <textarea
            className="input ag-prompt-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={16}
            spellCheck
            aria-label={`${p}'s system prompt`}
            maxLength={PROMPT_MAX}
          />
          <div className="ag-prompt-meta text-muted">
            {text.length.toLocaleString()} / {PROMPT_MAX.toLocaleString()} characters{differsFromDefault ? " · differs from the default" : " · the default"}
          </div>
          {needsCode && canShare && (
            <div className="field" style={{ maxWidth: 320 }}>
              <label htmlFor={`pc-${agent.name}`}>Team code (to save for everyone)</label>
              <input id={`pc-${agent.name}`} className="input" type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
          )}
          <div className="va-btn-row" style={{ marginTop: 8 }}>
            <button type="button" className="btn btn-primary" disabled={!canShare || status.busy || !differsFromDefault || text.trim().length < 40} onClick={shareIt} title={canShare ? "Commits to .claude/agents on GitHub; the site redeploys" : "Needs the site's GitHub token"}>
              {status.busy ? "Saving…" : "Save for everyone"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!changed || text.trim().length < 40}
              onClick={() => {
                setLocalOverride(agent.name, text, false);
                setStatus({ text: `This browser now uses your version of ${p}. Others still get the default.`, error: false, busy: false, url: "" });
              }}
            >
              Try in this browser
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!o && !differsFromDefault}
              onClick={() => {
                clearOverride(agent.name);
                setText(def);
                setStatus({ text: `Back to ${p}'s default instructions in this browser.`, error: false, busy: false, url: "" });
              }}
            >
              Reset to default
            </button>
          </div>
          {status.text && (
            <p className={status.error ? "ag-error" : "ag-ok"} role="status">
              {status.text} {status.url && <a href={status.url} target="_blank" rel="noopener noreferrer">View on GitHub</a>}
            </p>
          )}
        </>
      )}
    </details>
  );
}
