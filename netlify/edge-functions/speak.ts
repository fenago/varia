// POST /api/speak { text, voice } → Deepgram Aura-2 audio (mp3), with this site's key.
import { env, json, sameOrigin, forbidden } from "../shared/edge.ts";

const MAX_CHARS = 2000;

export default async (req: Request) => {
  const key = env("DEEPGRAM_API_KEY");
  if (!key) return json(503, { error: "Voice isn't configured on this site (DEEPGRAM_API_KEY)." });
  if (req.method !== "POST") return json(405, { error: "POST only." });
  if (!sameOrigin(req)) return forbidden();
  let body: { text?: unknown; voice?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Invalid JSON." });
  }
  const text = typeof body.text === "string" ? body.text.trim().slice(0, MAX_CHARS) : "";
  if (!text) return json(400, { error: "Nothing to say." });
  const voice = typeof body.voice === "string" && /^aura-2-[a-z]+-[a-z]{2}$/.test(body.voice) ? body.voice : "aura-2-athena-en";
  const res = await fetch(`https://api.deepgram.com/v1/speak?model=${voice}`, {
    method: "POST",
    headers: { authorization: `Token ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ text }),
    signal: req.signal,
  });
  if (!res.ok) return json(res.status === 401 || res.status === 403 ? 502 : res.status, { error: `Deepgram returned ${res.status}.` });
  return new Response(res.body, { status: 200, headers: { "content-type": res.headers.get("content-type") ?? "audio/mpeg", "cache-control": "no-store" } });
};

export const config = { path: "/api/speak" };
