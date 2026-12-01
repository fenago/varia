import type { LlmProvider, Settings } from "@shared/types";
import { createDemoProvider } from "@lib/store/demoProvider";
import { createLiveProvider } from "./live";

export { estimateRunCost, costOf } from "./cost";
export { shapeRequest, effortFor, FALLBACK_BETA } from "./shape";
export type { RequestKind, ShapedRequest } from "./shape";
export { emptyUsage, addUsage, usageOf } from "./live";
export { LlmError, toLlmError, withRetry } from "./errors";
export type { LlmErrorKind } from "./errors";
export { createLiveProvider } from "./live";
export { makeClient } from "./client";
export { buildGenerationPrompt } from "./prompts/strategies";
export { buildJudgePrompt } from "./prompts/judge";
export { buildExtractPrompt } from "./prompts/extract";
export {
  buildDraftAnchorsPrompt,
  buildCanonicalSolutionPrompt,
  buildFewShotAnchorsPrompt,
} from "./prompts/anchors";

/**
 * Live provider when the user has pasted a key or the site provides one (through
 * /api/anthropic), demo provider otherwise. The browser never sees the site's key.
 */
export function createProvider(settings: Settings): LlmProvider {
  const key = typeof settings.apiKey === "string" ? settings.apiKey.trim() : "";
  if (key.length > 0) return createLiveProvider({ ...settings, apiKey: key });
  if (settings.serverKey) return createLiveProvider({ ...settings, apiKey: null });
  return createDemoProvider();
}
