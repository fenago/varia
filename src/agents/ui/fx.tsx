/**
 * Shared pieces and micro-interactions for the Agents tab. Modelled on the effects the
 * buyblack app uses (React Bits / Magic UI: ShinyText, CountUp, DecryptedText, BlurText,
 * SpotlightCard, BorderBeam, Ripple, Confetti, ClickSpark), rewritten small and dependency-free
 * in TypeScript and tuned to VARIA's Industry design system (steel accent, square corners).
 * Every effect respects prefers-reduced-motion.
 */
import { Fragment, forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import confetti from "canvas-confetti";
import type { AgentInfo } from "../team";
import { ChartBlock, MermaidBlock } from "./Visuals";

export const reduceMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Fenced ```mermaid and ```chart blocks become diagrams and charts (see Visuals.tsx). */
const MD_COMPONENTS = {
  pre({ children }: { children?: ReactNode }) {
    const child = Array.isArray(children) ? children[0] : children;
    const props = (child as { props?: { className?: string; children?: ReactNode } } | null)?.props;
    const lang = /language-(\w+)/.exec(props?.className || "")?.[1];
    const code = String(props?.children ?? "").replace(/\n$/, "");
    if (lang === "mermaid") return <MermaidBlock code={code} />;
    if (lang === "chart") return <ChartBlock raw={code} />;
    return <pre>{children}</pre>;
  },
  table({ children }: { children?: ReactNode }) {
    return (
      <div className="ag-table-wrap">
        <table>{children}</table>
      </div>
    );
  },
};

export function Markdown({ text }: { text: string }) {
  return (
    <div className="ag-md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>{text}</ReactMarkdown>
    </div>
  );
}

const initials = (persona: string) => {
  if (persona === "Dr. Lee Twin") return "DL";
  if (persona === "The Panel") return "P";
  return persona.replace(/^Dr\.\s*/, "")[0] ?? "?";
};

export function Avatar({ agent, size = 36 }: { agent: AgentInfo; size?: number }) {
  const txt = initials(agent.persona);
  return (
    <span className={`ag-avatar c-${agent.color}`} style={{ width: size, height: size, fontSize: size * (txt.length > 1 ? 0.34 : 0.42) }} aria-hidden="true">
      {txt}
    </span>
  );
}

export function ModelBadge({ model }: { model: string }) {
  return <span className={`ag-badge m-${model}`}>{model}</span>;
}

/** A shine that sweeps across text (for "thinking…" and the active step). */
export function Shiny({ text, className = "" }: { text: string; className?: string }) {
  return <span className={`ag-shiny ${reduceMotion() ? "" : "is-on"} ${className}`}>{text}</span>;
}

/** Counts up to a number when it changes. */
export function CountUp({ to, className = "" }: { to: number; className?: string }) {
  const [n, setN] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    if (reduceMotion()) {
      setN(to);
      from.current = to;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / 700);
      const e = 1 - Math.pow(1 - p, 3);
      setN(Math.round(a + (to - a) * e));
      if (p < 1) raf = requestAnimationFrame(step);
      else from.current = to;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <span className={className}>{n}</span>;
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+";
/** Text that decrypts into place, left to right. */
export function Decrypted({ text, speed = 22 }: { text: string; speed?: number }) {
  const [shown, setShown] = useState(reduceMotion() ? text : "");
  useEffect(() => {
    if (reduceMotion()) {
      setShown(text);
      return;
    }
    let i = 0;
    const id = setInterval(() => {
      i += Math.max(1, Math.round(text.length / 40));
      const done = text.slice(0, i);
      const noise = Array.from(text.slice(i, i + 6), (c) => (c === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join("");
      setShown(done + noise);
      if (i >= text.length) {
        clearInterval(id);
        setShown(text);
      }
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return (
    <span aria-label={text}>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}

/** Words blur into focus one after another. */
export function BlurText({ text, className = "", delay = 60 }: { text: string; className?: string; delay?: number }) {
  const words = text.split(" ");
  return (
    <span className={`ag-blurtext ${className}`} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span aria-hidden="true" style={{ animationDelay: reduceMotion() ? "0ms" : `${i * delay}ms` }}>
            {w}
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </span>
  );
}

/** A card with a soft spotlight that follows the cursor, framed as a blueprint object. */
export function SpotlightCard({ children, className = "", color = "rgba(89,128,166,.22)", ...rest }: { children: ReactNode; className?: string; color?: string } & React.HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className={`blueprint ag-spotlight ${className}`}
      style={{ "--spot": color } as CSSProperties}
      onMouseMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        ref.current!.style.setProperty("--mx", `${e.clientX - r.left}px`);
        ref.current!.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      {...rest}
    >
      <i className="corner tl" aria-hidden="true" />
      <i className="corner tr" aria-hidden="true" />
      <i className="corner bl" aria-hidden="true" />
      <i className="corner br" aria-hidden="true" />
      {children}
    </div>
  );
}

/** Light beams that run around the edge of the stage while the team works. */
export function BorderBeam({ delay = 0, from = "#5980a6", to = "#b5d9fd" }: { delay?: number; from?: string; to?: string }) {
  if (reduceMotion()) return null;
  return <span className="ag-beam" style={{ animationDelay: `${delay}s`, "--beam-from": from, "--beam-to": to } as CSSProperties} aria-hidden="true" />;
}

/** Ripples pulsing behind the orchestrator. */
export function Ripple({ rings = 4, size = 110, strong = false }: { rings?: number; size?: number; strong?: boolean }) {
  return (
    <span className={`ag-ripple ${strong ? "is-strong" : ""} ${reduceMotion() ? "" : "is-on"}`} aria-hidden="true">
      {Array.from({ length: rings }, (_, i) => (
        <i key={i} style={{ width: size + i * 70, height: size + i * 70, animationDelay: `${i * 0.35}s`, opacity: 0.55 - i * 0.1 }} />
      ))}
    </span>
  );
}

export interface ConfettiHandle {
  fire: (opts?: confetti.Options) => void;
}
/** Confetti from a canvas over the stage (the team agrees). */
export const Confetti = forwardRef<ConfettiHandle>(function Confetti(_props, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shooter = useRef<confetti.CreateTypes | null>(null);
  useEffect(() => {
    if (canvas.current) shooter.current = confetti.create(canvas.current, { resize: true, useWorker: true });
    return () => shooter.current?.reset();
  }, []);
  useImperativeHandle(ref, () => ({ fire: (opts) => void shooter.current?.(opts) }), []);
  return <canvas ref={canvas} className="ag-confetti" aria-hidden="true" />;
});

/** Small sparks from the pointer on every click inside the Agents tab. */
export function ClickSpark({ children }: { children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={wrap}
      className="ag-sparkwrap"
      onClick={(e) => {
        if (reduceMotion() || !wrap.current) return;
        const r = wrap.current.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        for (let i = 0; i < 8; i++) {
          const s = document.createElement("i");
          s.className = "ag-spark";
          s.style.left = `${x}px`;
          s.style.top = `${y}px`;
          s.style.setProperty("--a", `${(i / 8) * 360}deg`);
          wrap.current.appendChild(s);
          setTimeout(() => s.remove(), 450);
        }
      }}
    >
      {children}
    </div>
  );
}
