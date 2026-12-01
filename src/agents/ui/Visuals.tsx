/**
 * Visuals inside agent answers.
 *
 *   ```mermaid      → a diagram (flowchart, timeline, gantt, sequence, quadrant…), drawn by Mermaid
 *   ```chart        → a small JSON chart spec, drawn here as SVG in VARIA's colours:
 *     { "type": "bar" | "hbar" | "line" | "pie",
 *       "title": "…", "unit": "%", "labels": ["A", "B"],
 *       "series": [{ "name": "…", "values": [1, 2] }], "source": "paper §5, Table 3" }
 *
 * While an answer is still streaming the block may be incomplete; both renderers then show
 * a quiet "drawing…" placeholder and try again when the text changes.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";

// ---------- Mermaid (lazy: only loaded when an answer contains a diagram) ----------
let mermaidP: Promise<typeof import("mermaid").default> | null = null;
const loadMermaid = () => (mermaidP ??= import("mermaid").then((m) => m.default));
const isDark = () => typeof document !== "undefined" && document.documentElement.dataset.theme === "dark";

export function MermaidBlock({ code }: { code: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"drawing" | "ok" | "bad">("drawing");
  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      try {
        const mermaid = await loadMermaid();
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: isDark() ? "dark" : "base",
          fontFamily: "Barlow, system-ui, sans-serif",
          themeVariables: isDark()
            ? {}
            : { primaryColor: "#eef6ff", primaryBorderColor: "#5980a6", primaryTextColor: "#1d1f20", lineColor: "#5980a6", secondaryColor: "#f5f5f8", tertiaryColor: "#ffffff" },
        });
        await mermaid.parse(code);
        const { svg } = await mermaid.render(`mmd-${id}-${Date.now()}`, code);
        if (live && ref.current) {
          ref.current.innerHTML = svg;
          setState("ok");
        }
      } catch {
        if (live) setState("bad");
      }
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [code, id]);
  return (
    <figure className="ag-visual ag-mermaid">
      <div ref={ref} hidden={state !== "ok"} />
      {state === "drawing" && <div className="ag-visual-wait">Drawing the diagram…</div>}
      {state === "bad" && (
        <details className="ag-visual-src">
          <summary>Diagram (still being written, or couldn't be drawn)</summary>
          <pre>{code}</pre>
        </details>
      )}
    </figure>
  );
}

// ---------- charts ----------
interface ChartSpec {
  type?: "bar" | "hbar" | "line" | "pie";
  title?: string;
  unit?: string;
  labels: string[];
  series: { name?: string; values: number[] }[];
  source?: string;
}
const PALETTE = ["#5980a6", "#3d6b4d", "#b07a2a", "#8d4a3c", "#6b5aa6", "#3f7a80", "#98989b"];

function parseSpec(raw: string): ChartSpec | null {
  try {
    const s = JSON.parse(raw) as ChartSpec;
    if (!Array.isArray(s.labels) || !Array.isArray(s.series) || !s.series.length) return null;
    const n = s.labels.length;
    if (!n || s.series.some((x) => !Array.isArray(x.values) || x.values.length !== n || x.values.some((v) => typeof v !== "number" || !Number.isFinite(v)))) return null;
    return s;
  } catch {
    return null;
  }
}
const fmt = (v: number, unit = "") => `${Math.abs(v) >= 1000 ? v.toLocaleString() : +v.toFixed(3)}${unit}`;

export function ChartBlock({ raw }: { raw: string }) {
  const spec = useMemo(() => parseSpec(raw), [raw]);
  if (!spec) return <figure className="ag-visual"><div className="ag-visual-wait">Drawing the chart…</div></figure>;
  const { type = "bar", title, unit = "", labels, series, source } = spec;
  const legend = series.length > 1 && type !== "pie";
  return (
    <figure className="ag-visual ag-chart" aria-label={title || "Chart"}>
      {title && <figcaption className="ag-chart-title">{title}</figcaption>}
      {type === "pie" ? <Pie labels={labels} values={series[0].values} unit={unit} /> : type === "line" ? <Line labels={labels} series={series} unit={unit} /> : type === "hbar" ? <HBar labels={labels} series={series} unit={unit} /> : <Bar labels={labels} series={series} unit={unit} />}
      {legend && (
        <div className="ag-chart-legend">
          {series.map((s, i) => s.name || `Series ${i + 1}`).map((name, i) => (
            <span key={name + i}><i style={{ background: PALETTE[i % PALETTE.length] }} />{name}</span>
          ))}
        </div>
      )}
      {source && <div className="ag-chart-source">Source: {source}</div>}
      <table className="ag-sr-only">
        <thead><tr><th>Label</th>{series.map((s, i) => <th key={i}>{s.name || `Series ${i + 1}`}</th>)}</tr></thead>
        <tbody>{labels.map((l, r) => <tr key={l + r}><td>{l}</td>{series.map((s, i) => <td key={i}>{fmt(s.values[r], unit)}</td>)}</tr>)}</tbody>
      </table>
    </figure>
  );
}

const W = 560, H = 260, PAD = { l: 44, r: 12, t: 12, b: 48 };
function scale(series: ChartSpec["series"]) {
  const all = series.flatMap((s) => s.values);
  const max = Math.max(0, ...all), min = Math.min(0, ...all);
  const span = max - min || 1;
  return { max, min, y: (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - (v - min) / span) };
}
function Axis({ min, max, y, unit }: { min: number; max: number; y: (v: number) => number; unit: string }) {
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => min + (max - min) * f);
  return (
    <g className="ag-chart-axis">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} />
          <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end">{fmt(t, unit)}</text>
        </g>
      ))}
    </g>
  );
}
const short = (s: string, n = 14) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

function Bar({ labels, series, unit }: { labels: string[]; series: ChartSpec["series"]; unit: string }) {
  const { min, max, y } = scale(series);
  const band = (W - PAD.l - PAD.r) / labels.length;
  const bw = Math.min(46, (band * 0.75) / series.length);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img">
      <Axis min={min} max={max} y={y} unit={unit} />
      {labels.map((l, i) => (
        <g key={l + i}>
          {series.map((s, k) => {
            const x = PAD.l + band * i + (band - bw * series.length) / 2 + bw * k;
            const v = s.values[i];
            return (
              <g key={k}>
                <rect x={x} y={Math.min(y(v), y(0))} width={bw - 2} height={Math.abs(y(v) - y(0))} fill={PALETTE[k % PALETTE.length]}><title>{`${l}: ${fmt(v, unit)}`}</title></rect>
                {series.length === 1 && <text className="ag-chart-val" x={x + (bw - 2) / 2} y={Math.min(y(v), y(0)) - 4} textAnchor="middle">{fmt(v, unit)}</text>}
              </g>
            );
          })}
          <text className="ag-chart-lab" x={PAD.l + band * i + band / 2} y={H - PAD.b + 16} textAnchor="middle">{short(l, Math.max(6, Math.floor(band / 7)))}</text>
        </g>
      ))}
    </svg>
  );
}

function HBar({ labels, series, unit }: { labels: string[]; series: ChartSpec["series"]; unit: string }) {
  const values = series[0].values;
  const max = Math.max(...values.map(Math.abs), 1e-9);
  const rowH = 26, h = labels.length * rowH + 8, lab = 170, w = W;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img">
      {labels.map((l, i) => {
        const bw = ((w - lab - 70) * Math.abs(values[i])) / max;
        return (
          <g key={l + i}>
            <text className="ag-chart-lab" x={lab - 8} y={i * rowH + 18} textAnchor="end">{short(l, 26)}</text>
            <rect x={lab} y={i * rowH + 5} width={bw} height={rowH - 10} fill={PALETTE[0]}><title>{`${l}: ${fmt(values[i], unit)}`}</title></rect>
            <text className="ag-chart-val" x={lab + bw + 6} y={i * rowH + 18}>{fmt(values[i], unit)}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Line({ labels, series, unit }: { labels: string[]; series: ChartSpec["series"]; unit: string }) {
  const { min, max, y } = scale(series);
  const step = labels.length > 1 ? (W - PAD.l - PAD.r) / (labels.length - 1) : 0;
  const x = (i: number) => PAD.l + step * i;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img">
      <Axis min={min} max={max} y={y} unit={unit} />
      {series.map((s, k) => (
        <g key={k}>
          <polyline fill="none" stroke={PALETTE[k % PALETTE.length]} strokeWidth={2.5} points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
          {s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={3.5} fill={PALETTE[k % PALETTE.length]}><title>{`${labels[i]}: ${fmt(v, unit)}`}</title></circle>)}
        </g>
      ))}
      {labels.map((l, i) => <text key={l + i} className="ag-chart-lab" x={x(i)} y={H - PAD.b + 16} textAnchor="middle">{short(l, 10)}</text>)}
    </svg>
  );
}

function Pie({ labels, values, unit }: { labels: string[]; values: number[]; unit: string }) {
  const total = values.reduce((a, b) => a + Math.max(0, b), 0) || 1;
  let a0 = -Math.PI / 2;
  const cx = 130, cy = 120, r = 100, ri = 56;
  return (
    <svg viewBox="0 0 560 240" role="img">
      {values.map((v, i) => {
        const a1 = a0 + (2 * Math.PI * Math.max(0, v)) / total;
        const large = a1 - a0 > Math.PI ? 1 : 0;
        const p = (a: number, rr: number) => `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`;
        const d = `M ${p(a0, r)} A ${r} ${r} 0 ${large} 1 ${p(a1, r)} L ${p(a1, ri)} A ${ri} ${ri} 0 ${large} 0 ${p(a0, ri)} Z`;
        a0 = a1;
        return <path key={i} d={d} fill={PALETTE[i % PALETTE.length]}><title>{`${labels[i]}: ${fmt(v, unit)} (${Math.round((100 * v) / total)}%)`}</title></path>;
      })}
      {labels.map((l, i) => (
        <g key={l + i}>
          <rect x={262} y={29 + i * 22} width={12} height={12} fill={PALETTE[i % PALETTE.length]} />
          <text className="ag-chart-lab" x={282} y={40 + i * 22}>
            {short(l, 30)} · {fmt(values[i], unit)} ({Math.round((100 * values[i]) / total)}%)
          </text>
        </g>
      ))}
    </svg>
  );
}
