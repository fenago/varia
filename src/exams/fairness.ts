/**
 * After the exam: did any version run harder? One-way ANOVA across versions on the scores,
 * plus a plain-language verdict and an optional per-version adjustment (mean equating).
 */
import Papa from "papaparse";

export interface ScoreRow {
  version: string;
  score: number;
  student?: string;
}

export interface VersionStat {
  version: string;
  n: number;
  mean: number;
  sd: number;
  /** Points to add so this version's average matches the overall average. */
  adjust: number;
}

export interface FairnessReport {
  stats: VersionStat[];
  overall: number;
  n: number;
  f: number;
  p: number;
  /** Largest gap between version averages, in points and as % of the max score. */
  gap: number;
  gapPct: number;
  verdict: "fair" | "uneven" | "too-few";
  message: string;
}

/** Read a CSV with a version column and a score column (header names are matched loosely). */
export function parseScores(csv: string): { rows: ScoreRow[]; problems: string[] } {
  const parsed = Papa.parse<Record<string, string>>(csv.trim(), { header: true, skipEmptyLines: true });
  const fields = parsed.meta.fields ?? [];
  const find = (re: RegExp) => fields.find((f) => re.test(f.trim()));
  const vCol = find(/^(version|form|exam ?version|ver)$/i) ?? find(/version|form/i);
  const sCol = find(/^(score|points|total|grade|marks?)$/i) ?? find(/score|points|total/i);
  const nCol = find(/name|student/i);
  const problems: string[] = [];
  if (!vCol) problems.push("Couldn't find a column for the version (call it \"version\").");
  if (!sCol) problems.push("Couldn't find a column for the score (call it \"score\").");
  if (problems.length) return { rows: [], problems };
  const rows: ScoreRow[] = [];
  let skipped = 0;
  for (const r of parsed.data) {
    const version = String(r[vCol!] ?? "").trim().toUpperCase();
    const score = Number(String(r[sCol!] ?? "").replace(/[^0-9.\-]/g, ""));
    if (!version || !Number.isFinite(score) || String(r[sCol!] ?? "").trim() === "") {
      skipped += 1;
      continue;
    }
    rows.push({ version, score, ...(nCol ? { student: String(r[nCol] ?? "").trim() } : {}) });
  }
  if (skipped) problems.push(`${skipped} row${skipped === 1 ? " was" : "s were"} skipped (missing version or score).`);
  return { rows, problems };
}

// ---- F distribution tail via the regularized incomplete beta (Numerical Recipes betacf)
function lgamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x;
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  for (const ci of c) ser += ci / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}
function betacf(a: number, b: number, x: number): number {
  const MAXIT = 200, EPS = 3e-12, FPMIN = 1e-300;
  let c = 1, d = 1 - ((a + b) * x) / (a + 1);
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((a - 1 + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + 1 + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
export function incompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}
/** P(F > f) for F(d1, d2). */
export function fTail(f: number, d1: number, d2: number): number {
  if (!(f > 0)) return 1;
  return incompleteBeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
}

export function fairnessReport(rows: ScoreRow[], maxScore: number): FairnessReport {
  const groups = new Map<string, number[]>();
  for (const r of rows) groups.set(r.version, [...(groups.get(r.version) ?? []), r.score]);
  const all = rows.map((r) => r.score);
  const N = all.length;
  const overall = N ? all.reduce((a, b) => a + b, 0) / N : 0;
  const stats: VersionStat[] = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([version, xs]) => {
      const m = xs.reduce((a, b) => a + b, 0) / xs.length;
      const sd = xs.length > 1 ? Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)) : 0;
      return { version, n: xs.length, mean: m, sd, adjust: overall - m };
    });
  const k = stats.length;
  const ssb = stats.reduce((a, s) => a + s.n * (s.mean - overall) ** 2, 0);
  const ssw = [...groups.values()].reduce((a, xs) => {
    const m = xs.reduce((p, q) => p + q, 0) / xs.length;
    return a + xs.reduce((p, x) => p + (x - m) ** 2, 0);
  }, 0);
  const d1 = k - 1, d2 = N - k;
  const f = d1 > 0 && d2 > 0 && ssw > 0 ? ssb / d1 / (ssw / d2) : 0;
  const p = d1 > 0 && d2 > 0 ? (ssw > 0 ? fTail(f, d1, d2) : ssb > 0 ? 0 : 1) : 1;
  const means = stats.map((s) => s.mean);
  const gap = k ? Math.max(...means) - Math.min(...means) : 0;
  const gapPct = maxScore > 0 ? (100 * gap) / maxScore : 0;
  const smallest = k ? Math.min(...stats.map((s) => s.n)) : 0;

  let verdict: FairnessReport["verdict"];
  let message: string;
  if (k < 2 || smallest < 3) {
    verdict = "too-few";
    message = "There aren't enough scores per version to judge fairness yet (VARIA needs at least 3 scores for each version).";
  } else if (p < 0.05 && gapPct >= 3) {
    const hi = stats.reduce((a, b) => (b.mean > a.mean ? b : a));
    const lo = stats.reduce((a, b) => (b.mean < a.mean ? b : a));
    verdict = "uneven";
    message = `Version ${lo.version} averaged ${gap.toFixed(1)} points (${gapPct.toFixed(1)}% of the exam) below version ${hi.version}, more than chance would explain. Consider adjusting, and look at which questions differed.`;
  } else {
    verdict = "fair";
    message = `The versions performed alike: the biggest gap between version averages is ${gap.toFixed(1)} points (${gapPct.toFixed(1)}% of the exam), within what chance explains.`;
  }
  return { stats, overall, n: N, f, p, gap, gapPct, verdict, message };
}
