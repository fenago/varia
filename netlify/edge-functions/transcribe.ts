// POST /api/transcribe (body: recorded audio) → { transcript } via Deepgram nova-3, with this site's key.
import { env, json, sameOrigin, forbidden } from "../shared/edge.ts";

const MAX_BYTES = 10_000_000; // about 10 minutes of webm/opus

export default async (req: Request) => {
  const key = env("DEEPGRAM_API_KEY");
  if (!key) return json(503, { error: "Voice isn't configured on this site (DEEPGRAM_API_KEY)." });
  if (req.method !== "POST") return json(405, { error: "POST only." });
  if (!sameOrigin(req)) return forbidden();
  const type = req.headers.get("content-type") ?? "";
  if (!type.startsWith("audio/")) return json(415, { error: "Send audio." });
  const audio = await req.arrayBuffer();
  if (!audio.byteLength) return json(400, { error: "Empty recording." });
  if (audio.byteLength > MAX_BYTES) return json(413, { error: "Recording too long." });
  const res = await fetch("https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&punctuate=true", {
    method: "POST",
    headers: { authorization: `Token ${key}`, "content-type": type },
    body: audio,
    signal: req.signal,
  });
  if (!res.ok) return json(res.status === 401 || res.status === 403 ? 502 : res.status, { error: `Deepgram returned ${res.status}.` });
  const data = (await res.json()) as { results?: { channels?: { alternatives?: { transcript?: string }[] }[] } };
  return json(200, { transcript: data.results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim() ?? "" });
};

export const config = { path: "/api/transcribe" };
