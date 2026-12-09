/** Last line of defence: never leave a blank page. */
import { Component, type ReactNode } from "react";
import { isStaleBuildError, reloadForNewBuild } from "./staleBuild";

type S = { error: Error | null };

export class AppErrorBoundary extends Component<{ children: ReactNode }, S> {
  state: S = { error: null };
  static getDerivedStateFromError(error: Error): S {
    return { error };
  }
  componentDidCatch(error: Error) {
    if (isStaleBuildError(error)) reloadForNewBuild();
    console.error(error);
  }
  render() {
    const e = this.state.error;
    if (!e) return this.props.children;
    const stale = isStaleBuildError(e);
    return (
      <main style={{ maxWidth: 640, margin: "12vh auto", padding: "0 24px", fontFamily: "var(--font-body)", color: "var(--color-text)" }}>
        <h1 style={{ fontFamily: "var(--font-heading)", fontSize: 32, margin: "0 0 10px" }}>{stale ? "VARIA was just updated" : "Something went wrong on this page"}</h1>
        <p style={{ lineHeight: 1.55, fontSize: 17 }}>
          {stale ? "This tab was open on the previous version. Reload to get the new one; your work is saved in this browser." : "Reload to try again. Your work is saved in this browser."}
        </p>
        <p style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <a className="btn btn-secondary" href="/">
            Go to the home page
          </a>
        </p>
        {!stale && <p style={{ fontSize: 13, color: "var(--color-text-muted)" }}>Details: {e.message}</p>}
      </main>
    );
  }
}
