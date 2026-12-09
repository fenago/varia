/**
 * The Axim-facing section (/axim): a parallel, story-first front for VARIA. Own clean layout, no left rail.
 * The classic site is untouched; the header links back to it.
 */
import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ThemeToggle } from "@ui/shell/ThemeToggle";
import "./axim.css";

export const AX_NAV = [
  { to: "/axim", label: "The story", end: true },
  { to: "/axim/authentic", label: "1 · Authentic test" },
  { to: "/axim/skills", label: "2 · Skill extraction" },
  { to: "/axim/partnerships", label: "3 · Partnerships" },
  { to: "/axim/insights", label: "What it tells you" },
] as const;

export function useAxTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · VARIA`;
  }, [title]);
}

export default function AxShell() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return (
    <div className="ax">
      <a className="ax-skip" href="#ax-main">
        Skip to content
      </a>
      <header className="ax-top">
        <Link to="/axim" className="ax-brand" aria-label="VARIA, the story">
          <span className="ax-brand-name">VARIA</span>
          <span className="ax-brand-sub">Miami Dade College · Career-connected assessment</span>
        </Link>
        <nav className="ax-nav" aria-label="Sections">
          {AX_NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={"end" in n} className={({ isActive }) => `ax-nav-link${isActive ? " is-on" : ""}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="ax-top-right">
          <Link to="/" className="ax-classic">
            Classic site
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main id="ax-main" className="ax-main">
        <Outlet />
      </main>
      <footer className="ax-foot">
        <p>
          VARIA is built at Miami Dade College for the Axim Collaborative cohort with Western Governors University, Rio Salado College and Lorain County Community College. It is a working prototype: what works today and what comes next are marked on every page.
        </p>
        <p>
          <Link to="/research">Research grounding</Link> · <Link to="/axim/partnerships#status">What works today</Link> · <Link to="/">Classic VARIA site</Link>
        </p>
      </footer>
    </div>
  );
}

/** "Works today" / "Partly" / "Next" chip. */
export function Status({ s }: { s: "today" | "partly" | "next" }) {
  const label = s === "today" ? "Works today" : s === "partly" ? "Partly built" : "Next";
  return <span className={`ax-status is-${s}`}>{label}</span>;
}

/** Next-section link at the bottom of each idea page. */
export function NextUp({ to, label, sub }: { to: string; label: string; sub: string }) {
  return (
    <Link to={to} className="ax-nextup">
      <span className="ax-kicker">Next</span>
      <b>{label} →</b>
      <span>{sub}</span>
    </Link>
  );
}
