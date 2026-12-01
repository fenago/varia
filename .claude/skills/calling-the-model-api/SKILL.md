---
name: calling-the-model-api
description: "Current Claude API practice for VARIA's browser client and the Agents tab: model IDs, effort and adaptive thinking, structured outputs with Zod, streaming, prompt caching, refusal fallbacks, error handling and key safety. Use when designing, reviewing or debugging any code that calls Claude in this repository."
---

# Calling the model API (Claude)

Ground truth in this repo: `src/lib/llm/` (client.ts, shape.ts, live.ts, errors.ts), `src/shared/models.ts`, and the Agents tab's `src/agents/claude.ts`. Live docs: https://platform.claude.com/docs (check before asserting a feature is unsupported).

## Models (December 2026)

| Use | Model ID | Notes |
|---|---|---|
| Judgment-heavy agents, synthesis | `claude-opus-5-5` | thinking always on (omit `thinking` or send adaptive); effort default `medium` |
| Most agents, summaries, debate | `claude-sonnet-5-5` | effort default `high`; set `low` for chat speed |
| Cheap simple tasks | `claude-haiku-5-5` | no server-side fallback |

Use exact IDs, never date suffixes. The app's generator/judge catalog lives in `src/shared/models.ts`.

## Request shape

- Browser client: `new Anthropic({ apiKey, dangerouslyAllowBrowser: true })`; the key comes only from the Settings store.
- Depth via `output_config: { effort }`. Never send `temperature`, `top_p`, `top_k` or `budget_tokens` to 5-family models (400). Never prefill the assistant turn (400).
- **Structured output:** `client.beta.messages.parse({ ..., output_config: { format: betaZodOutputFormat(Schema) } })` and guard `parsed_output === null`.
- **Streaming** for long answers: `client.beta.messages.stream(params)`, read `content_block_delta` / `text_delta`, then `await stream.finalMessage()`.
- **Prompt caching:** put the large stable block first (research pack), then the agent prompt, each with `cache_control: { type: "ephemeral" }`; volatile content after the last breakpoint. Check `usage.cache_read_input_tokens` > 0 on repeat calls.
- **Refusals:** check `stop_reason === "refusal"` before reading content. On Opus 5.5 and Sonnet 5.5 send `betas: ["server-side-fallback-2026-07-01"]` with `fallbacks: "default"`.
- `max_tokens`: ~16000 non-streaming; larger only when streaming.

## Errors

Map most-specific first (see `src/lib/llm/errors.ts`): AuthenticationError → send the user to Settings; RateLimitError and 5xx/529 → back off and retry; APIConnectionError → network message; other APIError → show status and message. Never string-match error text.

## Key safety

Keys (Anthropic, GitHub, Deepgram) live only in this browser's storage and go only to their own API host. Never log them, bundle them, read them from `import.meta.env`, or commit them.
