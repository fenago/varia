/**
 * Runs a generation: generate every variant (3-wide), judge each (4-wide),
 * score the set, and hand progress back after every step so the UI can show
 * it and the store can persist partial work.
 */

import pLimit from "p-limit";
import type {
  Blueprint,
  IntegrityReport,
  LlmProvider,
  Run,
  RunProgress,
  Strategy,
  SurfaceAssignment,
  SurfaceDimension,
  ThresholdSet,
  UsageTotals,
  Variant,
  VariantMetrics,
} from "@shared/types";
import { aggregateJudge, applyFlags, computeReport, computeVariantMetrics, stepCount } from "@lib/metrics";
import { checkConsistency, parseQuantities, sampleQuantities } from "@lib/quantities";
import { DEFAULT_ADVANCED, type Quantity, type QuantityOutcome } from "@shared/types";
import { SOLVABILITY_DIMENSION } from "@lib/llm/prompts/judge";
import { nowIso, variantId, variantIndex } from "./ids";
import { progressStart, progressUpdate } from "./progress";

export interface RunGenerationArgs {
  run: Run;
  blueprint: Blueprint;
  provider: LlmProvider;
  thresholds: ThresholdSet;
  onUpdate: (run: Run) => void;
  signal: AbortSignal;
  /** Regenerate only these variants (keeps ids, bumps generation). */
  onlyVariantIds?: string[];
  /** Student ids in roster order, mapped onto v-01… */
  studentIds?: (string | null)[];
  /**
   * Resume a partial run: generate only the indexes that have no usable text,
   * judge every variant still lacking an equivalence score, then re-score.
   */
  resume?: boolean;
}


function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/**
 * Distinct surface tuples for every strategy (wave 6c). The two most
 * discriminating dimensions (largest cardinality first, typically domain and
 * stakeholder) are cycled so no pair repeats until every combination has been
 * used; the remaining dimensions cycle with a stride so tuples do not align.
 * Dimension-preserving treats the tuple as mandatory; the other strategies get
 * it as a strong hint.
 */
export function buildAssignments(dims: SurfaceDimension[], n: number, _strategy: Strategy): SurfaceAssignment[] {
  const usable = dims.filter((d) => !d.locked && d.enabled && d.values.length > 0);
  const out: SurfaceAssignment[] = [];
  if (!usable.length) {
    for (let i = 0; i < n; i++) out.push({});
    return out;
  }
  const ordered = [...usable].sort((a, b) => b.values.length - a.values.length);
  const [first, second, ...rest] = ordered;
  const pairs: [number, number][] = [];
  if (second) {
    const A = first.values.length;
    const B = second.values.length;
    for (let k = 0; k < A * B; k++) pairs.push([k % A, (k + Math.floor(k / A)) % B]);
  }
  for (let i = 0; i < n; i++) {
    const a: SurfaceAssignment = {};
    if (second) {
      const [ia, ib] = pairs[i % pairs.length];
      a[first.key] = first.values[ia];
      a[second.key] = second.values[ib];
    } else {
      a[first.key] = first.values[i % first.values.length];
    }
    rest.forEach((d, k) => {
      const stride = 1 + (k + 2) * 3;
      a[d.key] = d.values[(i * stride + k) % d.values.length];
    });
    out.push(a);
  }
  return out;
}

/**
 * Controlled figures for a run (wave 11). The blueprint's quantities, or the
 * built-in parser's read of the task prompt when the instructor has not
 * reviewed them (the UI shows the same fallback). Replayed recordings carry
 * their own numbers, so the demo provider gets none.
 */
export function quantityPlan(blueprint: Blueprint, providerMode: LlmProvider["mode"]): { quantities: Quantity[]; vary: boolean } {
  if (providerMode === "demo") return { quantities: [], vary: false };
  const qs = blueprint.quantities ?? (blueprint.taskPrompt ? parseQuantities(blueprint.taskPrompt) : []);
  const vary = blueprint.varyQuantities !== false && qs.some((q) => q.policy === "vary");
  return { quantities: qs, vary };
}

/**
 * The figures version `index` is built on: the originals when numbers are not
 * varied, otherwise a seeded draw (same run + index → same numbers, so a
 * resume or a regeneration keeps a student's figures) distinct from every
 * other version's. A draw that cannot satisfy a constraint falls back to the
 * originals rather than failing the version.
 */
export function chooseQuantityValues(
  plan: { quantities: Quantity[]; vary: boolean },
  runId: string,
  index: number,
  distinctFrom: Record<string, number>[],
): Record<string, number> | undefined {
  if (!plan.quantities.length) return undefined;
  const asKept = plan.quantities.map((q) => (q.policy === "vary" ? { ...q, policy: "keep" as const } : q));
  const originals = () => {
    try {
      return sampleQuantities(asKept, { seed: `${runId}:${index}` });
    } catch {
      return Object.fromEntries(plan.quantities.map((q) => [q.key, q.value]));
    }
  };
  if (!plan.vary) return originals();
  try {
    return sampleQuantities(plan.quantities, { seed: `${runId}:${index}`, distinctFrom });
  } catch {
    return originals();
  }
}

/** Median of one dimension across a variant's judge samples; null when it was not scored. */
export function judgedMedian(v: Pick<Variant, "metrics">, dimension: string): number | null {
  const vals = (v.metrics.judgeSamples ?? []).map((s) => s.dimensionScores?.[dimension]).filter((x): x is number => typeof x === "number" && Number.isFinite(x)).sort((a, b) => a - b);
  if (!vals.length) return null;
  const m = Math.floor(vals.length / 2);
  return vals.length % 2 ? vals[m] : (vals[m - 1] + vals[m]) / 2;
}

/** The judge said this version's figures do not pose the task well (median solvability ≤ 3): draw new ones. */
export function needsNewFigures(v: Pick<Variant, "metrics">): boolean {
  const s = judgedMedian(v, SOLVABILITY_DIMENSION);
  return s != null && s <= 3;
}

/**
 * What the judge found wrong with a version, for its regeneration: the
 * dimensions it scored ≤ 3 (median) and its distinct "what drifted"
 * rationales. Undefined when the version was never judged.
 */
export function judgeFeedbackNote(v: Pick<Variant, "metrics">, newFigures: boolean): string | undefined {
  const samples = v.metrics.judgeSamples ?? [];
  if (!samples.length) return undefined;
  const dims = new Set<string>();
  for (const s of samples) for (const k of Object.keys(s.dimensionScores ?? {})) dims.add(k);
  const weak = [...dims]
    .filter((d) => d !== SOLVABILITY_DIMENSION)
    .map((d) => ({ d, m: judgedMedian(v, d) }))
    .filter((x): x is { d: string; m: number } => x.m != null && x.m <= 3)
    .sort((a, b) => a.m - b.m);
  const reasons = [...new Set(samples.map((s) => (s.rationale ?? "").trim()).filter(Boolean))].slice(0, 3);
  const parts = [`An independent reviewer judged your previous version of this task as not measuring the same competency as the original.`];
  if (weak.length) parts.push(`Dimensions it scored low (1–5): ${weak.map((x) => `"${x.d}" ${x.m}`).join("; ")}.`);
  if (reasons.length) parts.push(`Its reasons: ${reasons.map((r) => `"${r}"`).join(" ")}`);
  if (newFigures) parts.push(`It also found the previous figures made the task unsolvable or weakened the intended finding; this version has new figures, so build the task around them.`);
  parts.push(`Write a new version that keeps your assigned surface but fixes exactly these points, so a good answer needs the same reasoning as the original. Do not change what the original asks for.`);
  return parts.join(" ");
}

function emptyUsage(): UsageTotals {
  return { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0, calls: 0 };
}

/** Add one call's usage to a variant's and the run's running totals. */
function accumulateUsage(r: Run, v: Variant | undefined, u: UsageTotals) {
  for (const target of [r, v]) {
    if (!target) continue;
    const t = target.usage ?? emptyUsage();
    t.inputTokens += u.inputTokens;
    t.outputTokens += u.outputTokens;
    t.cacheReadTokens += u.cacheReadTokens;
    t.cacheWriteTokens += u.cacheWriteTokens;
    t.costUsd += u.costUsd;
    t.calls += u.calls;
    target.usage = t;
  }
}

/** Kept for call sites that only know phase/done/total/message; routes through progressUpdate. */
function progress(prev: RunProgress | undefined, phase: RunProgress["phase"], done: number, total: number, message: string, extra: Record<string, unknown> = {}): RunProgress {
  const base = prev ?? progressStart(total, phase, message);
  return progressUpdate(base, { phase, done, total, message, ...extra });
}
const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

function metricsFrom(text: string, adaptedSolution: string, _scaffold: unknown, _mode: Run["mode"]): Omit<VariantMetrics, "equivalence" | "judgeSamples"> {
  // Every mode computes real metrics from the text; replayed recordings are re-scored like live output.
  return computeVariantMetrics(text, adaptedSolution);
}

function upsertVariant(r: Run, v: Variant) {
  const i = r.variants.findIndex((x) => x.id === v.id);
  if (i >= 0) r.variants[i] = v;
  else r.variants.push(v);
  r.variants.sort((a, b) => variantIndex(a.id) - variantIndex(b.id));
}

function isCancelled(signal: AbortSignal, e: unknown): boolean {
  return signal.aborted || (e instanceof Error && /cancelled/i.test(e.message));
}

/** How much of a run is done, for Resume affordances. */
export function runCompletion(r: Run): { generated: number; judged: number; n: number; resumable: boolean } {
  const generated = r.variants.filter((v) => v.text && !v.error).length;
  const judged = r.variants.filter((v) => v.text && !v.error && v.metrics.equivalence != null).length;
  const resumable = (r.status === "partial" || r.status === "cancelled" || r.status === "failed") && (generated < r.n || judged < generated || !r.report);
  return { generated, judged, n: r.n, resumable };
}

/**
 * Cancel or interruption never discards work: keep every variant, score what
 * can be scored, and mark the run partial so it can be resumed.
 */
function reportOpts(r: Run, blueprint: Blueprint) {
  const adv = r.advanced ?? DEFAULT_ADVANCED;
  return {
    outlierSigma: adv.outlierSigma,
    outlierMinNamed: adv.outlierMinNamed,
    canonicalStepCount: blueprint.canonicalSolution ? stepCount(blueprint.canonicalSolution) : null,
    quantitiesVaried: quantityPlan(blueprint, r.mode === "demo" ? "demo" : "live").vary,
  };
}

function finishPartial(r: Run, blueprint: Blueprint, thresholds: ThresholdSet, emit: () => void, why: string): Run {
  const judged = r.variants.filter((v) => v.text && !v.error && v.metrics.equivalence != null);
  if (judged.length >= 2) {
    try {
      const opts = reportOpts(r, blueprint);
      const report = computeReport(r, thresholds, opts);
      r.report = report;
      r.variants = applyFlags(r.variants, report, opts);
    } catch {
      /* leave report as is */
    }
  }
  r.status = "partial";
  r.finishedAt = nowIso();
  const { generated, n } = runCompletion(r);
  r.progress = progress(r.progress, "partial", generated, n, `${why}: ${generated} of ${n} versions kept. Resume to continue.`);
  emit();
  return r;
}

export async function runGeneration(args: RunGenerationArgs): Promise<Run> {
  const { blueprint, provider, thresholds, onUpdate, signal, onlyVariantIds, studentIds, resume } = args;
  let r = clone(args.run);
  const emit = () => onUpdate(clone(r));
  const adv = r.advanced ?? DEFAULT_ADVANCED;
  const GEN_CONCURRENCY = Math.max(1, Math.min(8, adv.concurrencyGenerate));
  const JUDGE_CONCURRENCY = Math.max(1, Math.min(8, adv.concurrencyJudge));

  const enabled = blueprint.surfaceDimensions.filter((d) => r.enabledDimensions.includes(d.key) || d.locked);
  const assignments = buildAssignments(enabled, r.n, r.strategy);
  const qPlan = quantityPlan(blueprint, provider.mode);

  const all = Array.from({ length: r.n }, (_, i) => i);
  const targets: number[] = onlyVariantIds?.length
    ? onlyVariantIds.map(variantIndex).filter((i) => i >= 0)
    : resume
      ? all.filter((i) => {
          const v = r.variants.find((x) => x.id === variantId(i));
          return !v || !v.text || !!v.error;
        })
      : all;
  const targetIds = new Set(targets.map(variantId));
  if (resume) {
    // Clear stale errors on variants we are about to retry so a judge retry is not blocked.
    for (const v of r.variants) if (targetIds.has(v.id)) v.error = undefined;
    r.error = undefined;
    r.finishedAt = null;
  }

  // Live runs show "Actual so far" from the first emit; demo runs report no usage.
  if (r.mode === "live" && !r.usage) r.usage = emptyUsage();

  const done0 = resume ? r.variants.filter((v) => v.text && !v.error && !targetIds.has(v.id)).length : 0;
  r.status = "generating";
  r.progress = progress(
    r.progress,
    "generating",
    0,
    targets.length,
    onlyVariantIds
      ? `Regenerating ${targets.length} version${targets.length === 1 ? "" : "s"}`
      : resume
        ? `Resuming: ${done0} of ${r.n} versions already done, generating ${targets.length} more`
        : `Generating ${targets.length} versions`,
  );
  emit();

  // Generation -----------------------------------------------------------
  const gen = pLimit(GEN_CONCURRENCY);
  let anyError = false;
  await Promise.all(
    targets.map((i) =>
      gen(async () => {
        if (signal.aborted) return;
        const id = variantId(i);
        const existing = r.variants.find((v) => v.id === id);
        r.progress = progressUpdate(r.progress, { current: `${id} · writing (${r.strategy})` });
        emit();
        const prior = r.variants.filter((v) => v.id !== id && v.text && !v.error).map((v) => v.text);
        if (existing?.text) prior.push(existing.text);
        // Usage for this variant's generation calls; merged into the variant record below.
        const vUsage: UsageTotals = existing?.usage ? { ...existing.usage } : emptyUsage();
        let vCalls = 0;
        // Controlled figures: a regeneration keeps the numbers the student already had,
        // unless the judge found them unsolvable; then the student gets a fresh draw.
        const otherValues = r.variants.filter((v) => v.id !== id && v.quantities?.values).map((v) => v.quantities!.values);
        const isFix = !!onlyVariantIds?.length && !!existing?.text;
        const redraw = isFix && !!existing?.quantities?.values && needsNewFigures(existing!);
        const quantityValues = redraw
          ? chooseQuantityValues(qPlan, `${r.id}:g${(existing?.generation ?? 0) + 1}`, i, [...otherValues, existing!.quantities!.values])
          : (existing?.quantities?.values ?? chooseQuantityValues(qPlan, r.id, i, otherValues));
        // A fix round tells the generator what the judge found, not just "try again".
        const feedback = isFix ? judgeFeedbackNote(existing!, redraw) : undefined;
        if (redraw) r.progress = progressUpdate(r.progress, { current: `${id} · new figures (the old ones did not pose the task)` });
        try {
          const onUsage = (u: UsageTotals) => {
            vCalls += u.calls;
            accumulateUsage(r, undefined, u);
            const t = vUsage;
            t.inputTokens += u.inputTokens;
            t.outputTokens += u.outputTokens;
            t.cacheReadTokens += u.cacheReadTokens;
            t.cacheWriteTokens += u.cacheWriteTokens;
            t.costUsd += u.costUsd;
            t.calls += u.calls;
          };
          const generate = (retryNote?: string) =>
            provider.generateVariant({
              blueprint,
              strategy: r.strategy,
              index: i,
              n: r.n,
              surfaceAssignment: assignments[i] ?? {},
              priorVariantTexts: prior,
              generatorModel: r.generatorModel,
              signal,
              advanced: adv,
              onUsage,
              ...(quantityValues ? { quantityValues } : {}),
              ...(retryNote ? { retryNote } : {}),
            });
          let out = await generate(feedback);
          // Consistency: every controlled figure must appear in the text and the model answer.
          // One retry that names what was left out; after that the version is kept and flagged.
          let outcome: QuantityOutcome | undefined;
          if (quantityValues) {
            outcome = checkConsistency(qPlan.quantities, quantityValues, [out.text, out.adaptedSolution]);
            if (!outcome.consistent && !signal.aborted) {
              const missingLabels = outcome.missing.map((k) => qPlan.quantities.find((q) => q.key === k)?.label ?? k);
              r.progress = progressUpdate(r.progress, { current: `${id} · rewriting: ${missingLabels.length} figure${missingLabels.length === 1 ? "" : "s"} missing` });
              emit();
              const retry = await generate(
                `${feedback ? feedback + " Also: it" : "It"} did not use these required figures in both the text and the adapted solution: ${missingLabels.join("; ")}. Write each listed figure exactly as given, at least once in the text and once in the adapted solution.`,
              );
              const retryOutcome = checkConsistency(qPlan.quantities, quantityValues, [retry.text, retry.adaptedSolution]);
              if (retryOutcome.consistent || retryOutcome.missing.length <= outcome.missing.length) {
                out = retry;
                outcome = retryOutcome;
              }
              if (!outcome.consistent) {
                r.progress = progressUpdate(r.progress, { warning: `${id}: ${outcome.missing.length} figure${outcome.missing.length === 1 ? "" : "s"} still missing after one rewrite (${missingLabels.slice(0, 3).join(", ")})` });
              }
            }
          }
          const base = metricsFrom(out.text, out.adaptedSolution, out.scaffold, r.mode);
          const v: Variant = {
            id,
            runId: r.id,
            studentId: existing?.studentId ?? studentIds?.[i] ?? null,
            text: out.text,
            adaptedSolution: out.adaptedSolution,
            surfaceAssignment: out.surfaceAssignment ?? assignments[i] ?? {},
            metrics: { ...base, equivalence: null, judgeSamples: [] },
            flags: { p4Outlier: false, p2Low: false },
            status: existing ? "regenerated" : "draft",
            generation: (existing?.generation ?? 0) + 1,
            scaffold: out.scaffold,
            ...(outcome ? { quantities: outcome } : {}),
          };
          if (vCalls > 0 || existing?.usage) v.usage = vUsage;
          upsertVariant(r, v);
          r.progress = progressUpdate(r.progress, { lastDone: `${id} generated (${words(out.text)} words)` });
        } catch (e) {
          if (isCancelled(signal, e)) return;
          anyError = true;
          r.progress = progressUpdate(r.progress, { warning: `${id} failed: ${(e as Error).message}` });
          const v: Variant = existing
            ? { ...existing, error: (e as Error).message, ...(vCalls > 0 || existing.usage ? { usage: vUsage } : {}) }
            : {
                id,
                runId: r.id,
                studentId: studentIds?.[i] ?? null,
                text: "",
                adaptedSolution: "",
                surfaceAssignment: assignments[i] ?? {},
                metrics: { fleschEase: 0, lexicalComplexity: 0, stepCount: 0, solutionFleschEase: 0, equivalence: null, judgeSamples: [] },
                flags: { p4Outlier: false, p2Low: false },
                status: "draft",
                generation: 1,
                error: (e as Error).message,
                ...(vCalls > 0 ? { usage: vUsage } : {}),
              };
          upsertVariant(r, v);
        }
        r.progress = progressUpdate(r.progress, { done: r.progress.done + 1, total: targets.length, itemJustFinished: true, message: `${r.progress.done + 1} of ${targets.length} versions generated` });
        emit();
      }),
    ),
  );

  if (signal.aborted) return finishPartial(r, blueprint, thresholds, emit, "Cancelled during generation");

  // Judging -----------------------------------------------------------------
  // On resume, judge everything still missing a score, not only this pass's targets.
  const toJudge = r.variants.filter((v) => v.text && !v.error && (resume ? v.metrics.equivalence == null : targetIds.has(v.id)));
  r.status = "judging";
  r.progress = progress(r.progress, "judging", 0, toJudge.length * r.judgeSamples, `Judging every version · ${r.judgeSamples} samples`);
  emit();
  const judge = pLimit(JUDGE_CONCURRENCY);
  await Promise.all(
    toJudge.map((v) =>
      judge(async () => {
        if (signal.aborted) return;
        r.progress = progressUpdate(r.progress, { current: `${v.id} · judging ${r.judgeSamples} samples` });
        emit();
        try {
          const samples = await provider.judgeVariant({
            blueprint,
            variantText: v.text,
            judgeModel: r.judgeModel,
            samples: r.judgeSamples,
            ...(v.quantities?.values && qPlan.quantities.length ? { quantityValues: v.quantities.values } : {}),
            signal,
            onUsage: (u) => accumulateUsage(r, r.variants.find((x) => x.id === v.id), u),
          });
          const cur = r.variants.find((x) => x.id === v.id);
          if (cur) {
            const eq = aggregateJudge(samples);
            cur.metrics = { ...cur.metrics, judgeSamples: samples, equivalence: eq };
            r.progress = progressUpdate(r.progress, { lastDone: `${v.id} judged · equivalence ${eq == null ? "—" : eq.toFixed(2)}` });
          }
        } catch (e) {
          if (isCancelled(signal, e)) return;
          anyError = true;
          const cur = r.variants.find((x) => x.id === v.id);
          if (cur) cur.error = `Judge failed: ${(e as Error).message}`;
          r.progress = progressUpdate(r.progress, { warning: `${v.id} judge failed: ${(e as Error).message}` });
        }
        const judgedSoFar = Math.min(toJudge.length, Math.floor(r.progress.done / r.judgeSamples) + 1);
        r.progress = progressUpdate(r.progress, { done: judgedSoFar * r.judgeSamples, total: toJudge.length * r.judgeSamples, itemJustFinished: true, message: `${judgedSoFar} of ${toJudge.length} versions judged` });
        emit();
      }),
    ),
  );

  if (signal.aborted) return finishPartial(r, blueprint, thresholds, emit, "Cancelled during judging");

  // Scoring -----------------------------------------------------------------
  r.status = "scoring";
  r.progress = progress(r.progress, "scoring", 0, 1, "Scoring the set on all four properties");
  emit();
  const opts = reportOpts(r, blueprint);
  const report: IntegrityReport = computeReport(r, thresholds, opts);
  r.report = report;
  r.variants = applyFlags(r.variants, report, opts);
  const ok = r.variants.filter((v) => v.text && !v.error).length;
  const incomplete = anyError || ok < r.n;
  r.status = incomplete ? "partial" : "complete";
  r.finishedAt = nowIso();
  r.progress = progress(r.progress, r.status, 1, 1, incomplete ? `${ok} of ${r.n} versions completed; resume to retry the rest` : `${r.n} versions generated, judged and scored`, { itemJustFinished: true, current: undefined });
  emit();
  return r;
}
