/** Turn an uploaded exam (Word, PDF, text, or a Canvas/QTI quiz export .zip) into text for Claude. */
import { unzipSync, strFromU8 } from "fflate";
import { parseFiles } from "@lib/ingest";

function decode(s: string): string {
  return s
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");
}

/** QTI / Canvas export → readable text: question text, choices, and which response is correct. */
export function qtiZipToText(bytes: Uint8Array): string {
  const files = unzipSync(bytes);
  const parts: string[] = [];
  for (const [name, data] of Object.entries(files)) {
    if (!/\.xml$/i.test(name) || /imsmanifest|assessment_meta|meta\.xml/i.test(name)) continue;
    const xml = strFromU8(data);
    if (!/<(item|assessmentItem)\b/i.test(xml)) continue;
    // Choice ids → text, so the correct answer can be named.
    const text = xml
      .replace(/<varequal[^>]*>([^<]*)<\/varequal>/gi, "\n[correct response id: $1]\n")
      .replace(/<response_label[^>]*ident="([^"]*)"[^>]*>/gi, "\n(choice id $1) ")
      .replace(/<fieldentry>([^<]*)<\/fieldentry>/gi, " $1 ")
      .replace(/<item\b[^>]*title="([^"]*)"[^>]*>/gi, "\n\n=== Question: $1 ===\n")
      .replace(/<mattext[^>]*>([\s\S]*?)<\/mattext>/gi, (_, t) => " " + decode(decode(t)).replace(/<[^>]+>/g, " ") + " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n\s*\n\s*\n+/g, "\n\n");
    parts.push(`===== ${name} =====\n${decode(text).trim()}`);
  }
  if (!parts.length) throw new Error("That zip doesn't look like a quiz export (no QTI questions inside).");
  return parts.join("\n\n");
}

export async function readExamFiles(files: File[], signal?: AbortSignal): Promise<{ text: string; documents: { base64: string; mediaType: "application/pdf"; name: string }[]; names: string }> {
  const zips = files.filter((f) => /\.zip$/i.test(f.name));
  const rest = files.filter((f) => !/\.zip$/i.test(f.name));
  let text = "";
  for (const z of zips) text += `\n\n===== ${z.name} (quiz export) =====\n` + qtiZipToText(new Uint8Array(await z.arrayBuffer()));
  let documents: { base64: string; mediaType: "application/pdf"; name: string }[] = [];
  if (rest.length) {
    const parsed = await parseFiles(rest, "exam", { signal });
    const failed = parsed.sources.filter((s) => s.status === "failed");
    if (failed.length && !parsed.rawText && !parsed.documents.length && !text) throw new Error(`Couldn't read ${failed.map((f) => f.name).join(", ")}: ${failed[0].recognisedAs}.`);
    text += "\n\n" + parsed.rawText;
    // Send the PDF itself only when its text is thin (scans, equations as images).
    documents = parsed.documents.filter((d) => d.scanned || parsed.rawText.length < 400);
  }
  return { text: text.trim(), documents, names: files.map((f) => f.name).join(", ") };
}
