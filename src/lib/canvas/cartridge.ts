/**
 * Canvas import package writer: CanvasAssignmentSpec -> .imscc (zip) built entirely in the browser.
 *
 * FORMAT: a "Canvas-flavoured" IMS Common Cartridge 1.1 package, i.e. exactly what Canvas itself
 * writes for Settings > Export Course Content, trimmed to one assignment, its assignment group and
 * its rubric. Plain CC 1.1/1.3 cannot carry a rubric, allowed extensions, attempts or peer reviews;
 * the Canvas extension files (namespace http://canvas.instructure.com/xsd/cccv1p0) can.
 *
 *   imsmanifest.xml                         CC 1.1 manifest (imscp_v1p1 + LOM metadata)
 *   course_settings/canvas_export.txt       the flag that makes Canvas treat this as a Canvas export
 *   course_settings/assignment_groups.xml   <assignmentGroups><assignmentGroup identifier=…>
 *   course_settings/rubrics.xml             <rubrics><rubric identifier=…><criteria><criterion>…
 *   <assignment id>/assignment_settings.xml <assignment identifier=…> with every setting
 *   <assignment id>/<slug>.html             the student-facing description
 *   README-how-to-import.txt                not referenced by the manifest, so Canvas ignores it
 *
 * SOURCES (instructure/canvas-lms on GitHub, master as of 2026-12-01):
 *   Exporter
 *   - lib/cc/cc_helper.rb: CANVAS_NAMESPACE, XSD_URI, LOR resource type
 *     "associatedcontent/imscc_xmlv1p1/learning-application-resource", file names, create_key
 *     ("g"/"i" + 32 hex), ims_datetime = due_at.utc.strftime("%Y-%m-%dT%H:%M:%S") (UTC, no suffix).
 *   - lib/cc/manifest.rb: CC 1.1.0 namespaces, metadata <schema>IMS Common Cartridge</schema>.
 *   - lib/cc/organization.rb: <organization identifier="org_1" structure="rooted-hierarchy">
 *     <item identifier="LearningModules">.
 *   - lib/cc/assignment_resources.rb (add_canvas_assignment / create_canvas_assignment): the
 *     <id>/<title.to_url>.html + <id>/assignment_settings.xml layout, one LOR resource listing
 *     both files, and the elements written (due_at, lock_at, unlock_at,
 *     assignment_group_identifierref, workflow_state, rubric_identifierref,
 *     rubric_use_for_grading, rubric_hide_*, allowed_extensions, points_possible, grading_type,
 *     submission_types, peer_reviews, allowed_attempts, ...).
 *   - lib/cc/canvas_resource.rb (add_canvas_non_cc_data, create_canvas_export_flag),
 *     lib/cc/assignment_groups.rb, lib/cc/rubrics.rb (rubric/criterion/rating element order).
 *   Importer
 *   - lib/canvas/migration/package_identifier.rb: a manifest whose resource href is
 *     "course_settings/canvas_export.txt" is identified as :canvas_cartridge (whichever of the two
 *     Content Types the instructor picks, both run CCWorker -> PackageIdentifier).
 *   - lib/cc/importer/canvas/{converter,course_settings,assignment_converter,rubrics_converter}.rb
 *     and lib/cc/importer/standard/assignment_converter.rb (parse_canvas_assignment_data): which
 *     elements are read. NB the rubric reader uses at_css("description") on the criterion, so the
 *     criterion's own <description> must come before <ratings> (as the exporter writes it).
 *   - lib/canvas/migration/xml_helper.rb convert_to_timestamp: ActiveSupport::TimeZone["UTC"].parse,
 *     so a date with no offset is read as UTC.
 *   - app/models/importers/assignment_importer.rb: workflow_state defaults to "published" when
 *     absent (we send "unpublished" so the instructor reviews first); rubric linked via
 *     rubric_migration_id + rubric_use_for_grading; missing group -> "Imported Assignments".
 *   - app/models/importers/assignment_group_importer.rb: an existing group with the same name (and
 *     no migration_id) is reused; NB its drop rules are replaced by ours (none).
 *   Schema / fixtures
 *   - lib/cc/xsd/cccv1p0.xsd (all Canvas XML here validates against it with xmllint --schema).
 *   - spec/fixtures/exporter/cc-with-modules-export.imscc and
 *     spec/fixtures/files/migration/migration_example.imscc: real exports mirrored file for file.
 *   Instructure guides (community.instructure.com, updated Oct 2026): "How do I import a Canvas
 *   course export package?" (Content Type "Canvas Course Export Package") — see importGuide.ts.
 *
 * DATES: CanvasAssignmentSpec dates are ISO 8601. A string with "Z" or an offset is honoured. A
 * string without one is wall-clock time in America/New_York (DST-aware). A date-only value means
 * 11:59:59 pm for due/lock and 12:00 am for unlock. All are written as UTC "YYYY-MM-DDTHH:MM:SS",
 * exactly as Canvas's exporter writes them.
 */
import { strToU8, zipSync } from "fflate";
import type { CanvasAssignmentSpec, SubmissionType } from "./spec";
import { importGuideText } from "./importGuide";

export const CANVAS_NS = "http://canvas.instructure.com/xsd/cccv1p0";
export const CANVAS_XSD = "https://canvas.instructure.com/xsd/cccv1p0.xsd";
export const LOR_TYPE = "associatedcontent/imscc_xmlv1p1/learning-application-resource";
export const DEFAULT_TIME_ZONE = "America/New_York";
export const README_NAME = "README-how-to-import.txt";

const CC_MANIFEST_NS_ATTRS =
  'xmlns="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1" ' +
  'xmlns:lom="http://ltsc.ieee.org/xsd/imsccv1p1/LOM/resource" ' +
  'xmlns:lomimscc="http://ltsc.ieee.org/xsd/imsccv1p1/LOM/manifest" ' +
  'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ' +
  'xsi:schemaLocation="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1 http://www.imsglobal.org/profile/cc/ccv1p1/ccv1p1_imscp_v1p2_v1p0.xsd ' +
  "http://ltsc.ieee.org/xsd/imsccv1p1/LOM/resource http://www.imsglobal.org/profile/cc/ccv1p1/LOM/ccv1p1_lomresource_v1p0.xsd " +
  'http://ltsc.ieee.org/xsd/imsccv1p1/LOM/manifest http://www.imsglobal.org/profile/cc/ccv1p1/LOM/ccv1p1_lommanifest_v1p0.xsd"';

const CANVAS_NS_ATTRS = `xmlns="${CANVAS_NS}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="${CANVAS_NS} ${CANVAS_XSD}"`;

const XML_DECL = '<?xml version="1.0" encoding="UTF-8"?>\n';

// ---------------------------------------------------------------------------------------------
// small helpers

/** Escape text for XML element content and attribute values; drop characters XML 1.0 forbids. */
export function xmlEscape(value: string | number | boolean): string {
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** HTML escaping is the same set; kept as a separate name for readability. */
const htmlEscape = xmlEscape;

/** URL-ish slug, like Ruby's String#to_url that the exporter uses for the html file name. */
export function slugify(text: string): string {
  const slug = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || "assignment";
}

/** 128-bit non-cryptographic hash (cyrb128) -> 32 lowercase hex chars. Deterministic. */
function hex32(input: string): string {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < input.length; i++) {
    const k = input.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1, h2, h3, h4].map((h) => (h >>> 0).toString(16).padStart(8, "0")).join("");
}

/**
 * Canvas-style identifier: "g" + 32 hex (cc_helper.rb create_key). Derived from the content, so
 * re-importing a revised package of the same assignment updates it instead of duplicating it
 * (the importer matches on migration_id).
 */
export function canvasIdentifier(seed: string): string {
  return "g" + hex32("varia-canvas:" + seed);
}

function num(n: number): string {
  return Number.isFinite(n) ? String(n) : "0";
}

// ---------------------------------------------------------------------------------------------
// dates

const ISO_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?$/i;

/** Offset (ms) of a time zone from UTC at a given instant, e.g. -4h for New York in summer. */
function zoneOffsetMs(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/**
 * Parse a spec date to a UTC epoch (ms). `endOfDay` decides what a bare date means.
 * Returns null for null/empty, NaN for an unparseable string.
 */
export function parseSpecDate(value: string | null | undefined, endOfDay: boolean, timeZone = DEFAULT_TIME_ZONE): number | null {
  if (value == null || value.trim() === "") return null;
  const m = ISO_RE.exec(value.trim());
  if (!m) return NaN;
  const [, y, mo, d, hh, mi, ss, tz] = m;
  const hasTime = hh !== undefined;
  const fields = {
    y: Number(y),
    mo: Number(mo),
    d: Number(d),
    h: hasTime ? Number(hh) : endOfDay ? 23 : 0,
    mi: hasTime ? Number(mi) : endOfDay ? 59 : 0,
    s: hasTime ? Number(ss ?? 0) : endOfDay ? 59 : 0,
  };
  if (fields.mo < 1 || fields.mo > 12 || fields.d < 1 || fields.d > 31 || fields.h > 23 || fields.mi > 59 || fields.s > 59) return NaN;
  const wall = Date.UTC(fields.y, fields.mo - 1, fields.d, fields.h, fields.mi, fields.s);
  // reject 2026-02-31 etc.
  if (new Date(wall).getUTCDate() !== fields.d) return NaN;
  if (tz) {
    if (tz.toUpperCase() === "Z") return wall;
    const sign = tz[0] === "-" ? -1 : 1;
    const digits = tz.slice(1).replace(":", "");
    const offMin = Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4) || 0);
    return wall - sign * offMin * 60_000;
  }
  // wall-clock time in `timeZone`: two passes handle DST transitions
  let utc = wall - zoneOffsetMs(wall, timeZone);
  utc = wall - zoneOffsetMs(utc, timeZone);
  return utc;
}

/** UTC epoch -> "YYYY-MM-DDTHH:MM:SS" (cc_helper.rb IMS_DATETIME applied to .utc). */
export function imsDateTime(utcMs: number): string {
  return new Date(utcMs).toISOString().slice(0, 19);
}

function specDateToCanvas(value: string | null, endOfDay: boolean): string {
  const ms = parseSpecDate(value, endOfDay);
  return ms == null || Number.isNaN(ms) ? "" : imsDateTime(ms);
}

// ---------------------------------------------------------------------------------------------
// markdown -> safe HTML (tiny, deliberately limited)

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

function inlineMarkdown(text: string): string {
  const stash: string[] = [];
  const keep = (html: string) => `\uE000${stash.push(html) - 1}\uE001`;
  // drop private-use placeholder chars so they cannot be forged
  let s = text.replace(/[\uE000\uE001]/g, "");
  // code spans first: their content is literal
  s = s.replace(/`([^`]+)`/g, (_m, code: string) => keep(`<code>${htmlEscape(code)}</code>`));
  // links [text](url "optional title")
  s = s.replace(/\[([^\]]+)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g, (_m, label: string, url: string) => {
    const inner = emphasis(htmlEscape(label));
    return SAFE_URL.test(url) ? keep(`<a href="${htmlEscape(url)}">${inner}</a>`) : keep(inner);
  });
  // bare URLs
  s = s.replace(/\bhttps?:\/\/[^\s<>"')\]]+[^\s<>"')\].,;:!?]/g, (url) => keep(`<a href="${htmlEscape(url)}">${htmlEscape(url)}</a>`));
  s = emphasis(htmlEscape(s));
  return s.replace(/\uE000(\d+)\uE001/g, (_m, i: string) => stash[Number(i)]);
}

function emphasis(escaped: string): string {
  return escaped
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "<strong>$1</strong>")
    .replace(/__(?=\S)([\s\S]*?\S)__/g, "<strong>$1</strong>")
    .replace(/\*(?=\S)([\s\S]*?\S)\*/g, "<em>$1</em>")
    .replace(/(^|[^\w])_(?=\S)([\s\S]*?\S)_(?![\w])/g, "$1<em>$2</em>");
}

/**
 * Markdown (or plain text) -> HTML. Supports headings (# -> h2, since Canvas renders the
 * assignment title as the page's h1), paragraphs (single newlines become <br/>), bullet and
 * numbered lists (one level), horizontal rules, block quotes, **bold**, *italic*, `code` and
 * http(s)/mailto links. Everything else is escaped text. Output is well-formed XHTML.
 */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let para: string[] = [];
  let quote: string[] = [];
  let list: { tag: "ul" | "ol"; start: number; items: string[] } | null = null;

  const flushPara = () => {
    if (para.length) out.push(`<p>${para.map(inlineMarkdown).join("<br/>")}</p>`);
    para = [];
  };
  const flushQuote = () => {
    if (quote.length) out.push(`<blockquote><p>${quote.map(inlineMarkdown).join("<br/>")}</p></blockquote>`);
    quote = [];
  };
  const flushList = () => {
    if (list) {
      const start = list.tag === "ol" && list.start !== 1 ? ` start="${list.start}"` : "";
      out.push(`<${list.tag}${start}>${list.items.map((i) => `<li>${inlineMarkdown(i)}</li>`).join("")}</${list.tag}>`);
    }
    list = null;
  };
  const flushAll = () => {
    flushPara();
    flushQuote();
    flushList();
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (line.trim() === "") {
      flushAll();
      continue;
    }
    let m: RegExpExecArray | null;
    if ((m = /^\s{0,3}(#{1,6})\s+(.*?)(?:\s+#+)?$/.exec(line))) {
      flushAll();
      const level = Math.min(6, m[1].length + 1);
      out.push(`<h${level}>${inlineMarkdown(m[2])}</h${level}>`);
    } else if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) {
      flushAll();
      out.push("<hr/>");
    } else if ((m = /^\s*[-*+]\s+(.*)$/.exec(line))) {
      flushPara();
      flushQuote();
      if (!list || list.tag !== "ul") {
        flushList();
        list = { tag: "ul", start: 1, items: [] };
      }
      list.items.push(m[1]);
    } else if ((m = /^\s*(\d{1,9})[.)]\s+(.*)$/.exec(line))) {
      flushPara();
      flushQuote();
      if (!list || list.tag !== "ol") {
        flushList();
        list = { tag: "ol", start: Number(m[1]), items: [] };
      }
      list.items.push(m[2]);
    } else if ((m = /^\s{0,3}>\s?(.*)$/.exec(line))) {
      flushPara();
      flushList();
      quote.push(m[1]);
    } else if (list && /^\s+\S/.test(raw)) {
      // indented continuation of the previous list item
      list.items[list.items.length - 1] += " " + line.trim();
    } else {
      flushList();
      flushQuote();
      para.push(line.trim());
    }
  }
  flushAll();
  return out.join("\n");
}

// ---------------------------------------------------------------------------------------------
// validation

const ONLINE_TYPES: SubmissionType[] = ["online_text_entry", "online_upload", "online_url", "media_recording"];

/** Human-readable problems that would block a good import. Empty array = fine. */
export function validateSpec(spec: CanvasAssignmentSpec): string[] {
  const problems: string[] = [];
  if (!spec.title?.trim()) problems.push("The assignment needs a title.");
  if (!spec.instructionsMarkdown?.trim()) problems.push("The assignment has no instructions for students.");

  if (!Number.isFinite(spec.pointsPossible) || spec.pointsPossible < 0) {
    problems.push("Points possible must be a number of 0 or more.");
  } else if (spec.pointsPossible === 0 && spec.gradingType !== "not_graded" && spec.gradingType !== "pass_fail") {
    problems.push("Points possible is 0 for a graded assignment.");
  }

  const types = spec.submissionTypes ?? [];
  if (types.length === 0) problems.push("Choose at least one submission type (or “No submission”).");
  if ((types.includes("none") || types.includes("on_paper")) && types.length > 1) {
    problems.push("“No submission” and “On paper” cannot be combined with other submission types.");
  }

  const exts = spec.allowedExtensions ?? [];
  if (exts.length > 0 && !types.includes("online_upload")) {
    problems.push("Allowed file extensions only apply to file uploads, but File Uploads is not a submission type.");
  }
  const badExts = exts.filter((e) => !/^\.?[a-z0-9][a-z0-9_-]{0,15}$/i.test(e.trim()));
  if (badExts.length) problems.push(`These file extensions look wrong: ${badExts.map((e) => `“${e}”`).join(", ")} (use e.g. pdf, docx).`);

  if (!Number.isInteger(spec.allowedAttempts) || (spec.allowedAttempts !== -1 && spec.allowedAttempts < 1)) {
    problems.push("Allowed attempts must be a whole number of 1 or more, or unlimited.");
  }
  if (!spec.assignmentGroup?.trim()) problems.push("The assignment group name is empty.");
  if (spec.peerReviews && !types.some((t) => ONLINE_TYPES.includes(t))) {
    problems.push("Peer reviews need an online submission type.");
  }

  const due = parseSpecDate(spec.dueAt, true);
  const unlock = parseSpecDate(spec.unlockAt, false);
  const lock = parseSpecDate(spec.lockAt, true);
  const label: [string, number | null, string | null][] = [
    ["due date", due, spec.dueAt],
    ["available-from date", unlock, spec.unlockAt],
    ["available-until date", lock, spec.lockAt],
  ];
  for (const [name, ms, raw] of label) {
    if (ms != null && Number.isNaN(ms)) problems.push(`The ${name} “${raw}” is not a valid date (use e.g. 2027-02-14T23:59).`);
  }
  const ok = (x: number | null): x is number => x != null && !Number.isNaN(x);
  if (ok(unlock) && ok(due) && unlock > due) problems.push("The assignment unlocks after it is due.");
  if (ok(due) && ok(lock) && lock < due) problems.push("The assignment locks before it is due.");
  if (ok(unlock) && ok(lock) && lock <= unlock) problems.push("The assignment locks before (or when) it unlocks.");

  const rubric = spec.rubric;
  if (rubric) {
    if (!rubric.title?.trim()) problems.push("The rubric needs a title.");
    if (!rubric.criteria?.length) problems.push("The rubric has no criteria.");
    rubric.criteria?.forEach((c, i) => {
      const n = `Rubric criterion ${i + 1}${c.description?.trim() ? ` (“${c.description.trim()}”)` : ""}`;
      if (!c.description?.trim()) problems.push(`${n} has no description.`);
      if (!c.ratings?.length) {
        problems.push(`${n} has no ratings.`);
        return;
      }
      if (c.ratings.some((r) => !Number.isFinite(r.points) || r.points < 0)) problems.push(`${n} has a rating with invalid points.`);
      if (c.ratings.some((r) => !r.description?.trim())) problems.push(`${n} has a rating with no description.`);
      for (let k = 1; k < c.ratings.length; k++) {
        if (c.ratings[k].points > c.ratings[k - 1].points) {
          problems.push(`${n}: ratings should go from highest to lowest points.`);
          break;
        }
      }
    });
    if (rubric.useForGrading && spec.gradingType !== "not_graded") {
      const total = rubricTotal(spec);
      if (Number.isFinite(spec.pointsPossible) && Math.abs(total - spec.pointsPossible) > 1e-9) {
        problems.push(
          `The rubric is used for grading but its top ratings add up to ${num(total)} points, not the assignment's ${num(spec.pointsPossible)}.`,
        );
      }
    }
  }
  return problems;
}

function criterionMax(ratings: { points: number }[]): number {
  const pts = ratings.map((r) => r.points).filter(Number.isFinite);
  return pts.length ? Math.max(...pts) : 0;
}

function rubricTotal(spec: CanvasAssignmentSpec): number {
  return (spec.rubric?.criteria ?? []).reduce((sum, c) => sum + criterionMax(c.ratings ?? []), 0);
}

// ---------------------------------------------------------------------------------------------
// package parts

/** "<slug>-canvas-assignment.imscc" */
export function packageFileName(spec: CanvasAssignmentSpec): string {
  return `${slugify(spec.title || "assignment")}-canvas-assignment.imscc`;
}

export interface PackageIds {
  course: string;
  assignment: string;
  group: string;
  rubric: string;
}

export function packageIds(spec: CanvasAssignmentSpec): PackageIds {
  const title = spec.title.trim() || "Untitled assignment";
  return {
    course: canvasIdentifier(`course:${title}`),
    assignment: canvasIdentifier(`assignment:${title}`),
    group: canvasIdentifier(`group:${spec.assignmentGroup.trim() || "Assignments"}`),
    rubric: canvasIdentifier(`rubric:${title}:${spec.rubric?.title ?? ""}`),
  };
}

function submissionTypesValue(spec: CanvasAssignmentSpec): string {
  if (spec.gradingType === "not_graded") return "not_graded";
  const types = [...new Set(spec.submissionTypes ?? [])];
  if (types.length === 0 || types.includes("none")) return "none";
  if (types.includes("on_paper")) return "on_paper";
  return types.join(",");
}

function extensionsValue(spec: CanvasAssignmentSpec): string {
  if (!(spec.submissionTypes ?? []).includes("online_upload")) return "";
  const exts = (spec.allowedExtensions ?? []).map((e) => e.trim().replace(/^\./, "").toLowerCase()).filter(Boolean);
  return [...new Set(exts)].join(",");
}

function el(name: string, value: string | number | boolean, indent = "  "): string {
  const v = typeof value === "number" ? num(value) : String(value);
  return v === "" ? `${indent}<${name}/>` : `${indent}<${name}>${xmlEscape(v)}</${name}>`;
}

export function assignmentSettingsXml(spec: CanvasAssignmentSpec, ids = packageIds(spec)): string {
  const title = spec.title.trim() || "Untitled assignment";
  const rubric = spec.rubric && spec.rubric.criteria?.length ? spec.rubric : null;
  const lines = [
    `<assignment identifier="${ids.assignment}" ${CANVAS_NS_ATTRS}>`,
    el("title", title),
    el("due_at", specDateToCanvas(spec.dueAt, true)),
    el("lock_at", specDateToCanvas(spec.lockAt, true)),
    el("unlock_at", specDateToCanvas(spec.unlockAt, false)),
    el("assignment_group_identifierref", ids.group),
    // Arrives unpublished so the instructor can check it; the import guide says how to publish.
    el("workflow_state", "unpublished"),
  ];
  if (rubric) {
    lines.push(
      el("rubric_identifierref", ids.rubric),
      el("rubric_use_for_grading", !!rubric.useForGrading),
      el("rubric_hide_points", false),
      el("rubric_hide_outcome_results", false),
      el("rubric_hide_score_total", false),
    );
  }
  lines.push(
    el("allowed_extensions", extensionsValue(spec)),
    el("has_group_category", false),
    el("points_possible", Number.isFinite(spec.pointsPossible) && spec.pointsPossible >= 0 ? spec.pointsPossible : 0),
    el("grading_type", spec.gradingType),
    el("submission_types", submissionTypesValue(spec)),
    el("position", 1),
    el("peer_review_count", 0),
    el("peer_reviews", !!spec.peerReviews),
    el("automatic_peer_reviews", false),
    el("anonymous_peer_reviews", false),
    el("grade_group_students_individually", false),
    el("freeze_on_copy", false),
    el("omit_from_final_grade", spec.gradingType === "not_graded"),
    el("only_visible_to_overrides", false),
    el("post_to_sis", false),
    el("moderated_grading", false),
    el("allowed_attempts", Number.isInteger(spec.allowedAttempts) && spec.allowedAttempts >= 1 ? spec.allowedAttempts : -1),
    "</assignment>",
  );
  return XML_DECL + lines.join("\n") + "\n";
}

export function assignmentGroupsXml(spec: CanvasAssignmentSpec, ids = packageIds(spec)): string {
  // No <position>, <group_weight> or <rules>: when the course already has a group with this name
  // the importer reuses it, and we do not want to move it or change its weight.
  return (
    XML_DECL +
    `<assignmentGroups ${CANVAS_NS_ATTRS}>\n` +
    `  <assignmentGroup identifier="${ids.group}">\n` +
    el("title", spec.assignmentGroup.trim() || "Assignments", "    ") +
    "\n  </assignmentGroup>\n</assignmentGroups>\n"
  );
}

export function rubricsXml(spec: CanvasAssignmentSpec, ids = packageIds(spec)): string | null {
  const rubric = spec.rubric;
  if (!rubric || !rubric.criteria?.length) return null;
  const i4 = "    ", i6 = "      ", i8 = "        ", i10 = "          ", i12 = "            ";
  const out: string[] = [
    `<rubrics ${CANVAS_NS_ATTRS}>`,
    `  <rubric identifier="${ids.rubric}">`,
    el("read_only", false, i4),
    el("title", rubric.title.trim() || `${spec.title.trim() || "Assignment"} rubric`, i4),
    el("reusable", false, i4),
    el("public", false, i4),
    el("points_possible", rubricTotal(spec), i4),
    el("hide_score_total", false, i4),
    el("free_form_criterion_comments", false, i4),
    `${i4}<criteria>`,
  ];
  rubric.criteria.forEach((c, ci) => {
    const critId = "_" + hex32(`${ids.rubric}:criterion:${ci}`).slice(0, 8);
    // exporter order: criterion_id, points, description, long_description, ratings
    out.push(`${i6}<criterion>`, el("criterion_id", critId, i8), el("points", criterionMax(c.ratings ?? []), i8), el("description", c.description ?? "", i8));
    if (c.longDescription?.trim()) out.push(el("long_description", c.longDescription, i8));
    out.push(`${i8}<ratings>`);
    (c.ratings ?? []).forEach((r, ri) => {
      out.push(
        `${i10}<rating>`,
        el("description", r.description ?? "", i12),
        el("points", Number.isFinite(r.points) ? r.points : 0, i12),
        el("criterion_id", critId, i12),
      );
      if (r.longDescription?.trim()) out.push(el("long_description", r.longDescription, i12));
      out.push(el("id", "_" + hex32(`${ids.rubric}:rating:${ci}:${ri}`).slice(0, 8), i12), `${i10}</rating>`);
    });
    out.push(`${i8}</ratings>`, `${i6}</criterion>`);
  });
  out.push(`${i4}</criteria>`, "  </rubric>", "</rubrics>");
  return XML_DECL + out.join("\n") + "\n";
}

/** Same shell as cc_helper.rb HtmlContentExporter#html_page. */
export function assignmentHtml(spec: CanvasAssignmentSpec): string {
  const title = spec.title.trim() || "Untitled assignment";
  return (
    '<html>\n<head>\n<meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>\n' +
    `<title>Assignment: ${htmlEscape(title)}</title>\n</head>\n<body>\n${markdownToHtml(spec.instructionsMarkdown ?? "")}\n</body>\n</html>`
  );
}

export function manifestXml(spec: CanvasAssignmentSpec, files: { html: string; hasRubric: boolean }, ids = packageIds(spec), today = new Date()): string {
  const title = spec.title.trim() || "Untitled assignment";
  const a = ids.assignment;
  const settingsFiles = ["course_settings/assignment_groups.xml", ...(files.hasRubric ? ["course_settings/rubrics.xml"] : []), "course_settings/canvas_export.txt"];
  return (
    XML_DECL +
    `<manifest identifier="${canvasIdentifier(`manifest:${title}`)}" ${CC_MANIFEST_NS_ATTRS}>
  <metadata>
    <schema>IMS Common Cartridge</schema>
    <schemaversion>1.1.0</schemaversion>
    <lomimscc:lom>
      <lomimscc:general>
        <lomimscc:title>
          <lomimscc:string>${xmlEscape(title)}</lomimscc:string>
        </lomimscc:title>
      </lomimscc:general>
      <lomimscc:lifeCycle>
        <lomimscc:contribute>
          <lomimscc:date>
            <lomimscc:dateTime>${today.toISOString().slice(0, 10)}</lomimscc:dateTime>
          </lomimscc:date>
        </lomimscc:contribute>
      </lomimscc:lifeCycle>
    </lomimscc:lom>
  </metadata>
  <organizations>
    <organization identifier="org_1" structure="rooted-hierarchy">
      <item identifier="LearningModules"/>
    </organization>
  </organizations>
  <resources>
    <resource identifier="${ids.course}" type="${LOR_TYPE}" href="course_settings/canvas_export.txt">
${settingsFiles.map((f) => `      <file href="${f}"/>`).join("\n")}
    </resource>
    <resource identifier="${a}" type="${LOR_TYPE}" href="${a}/${xmlEscape(files.html)}">
      <file href="${a}/${xmlEscape(files.html)}"/>
      <file href="${a}/assignment_settings.xml"/>
    </resource>
  </resources>
</manifest>
`
  );
}

/** Same text Canvas writes (canvas_resource.rb create_canvas_export_flag). Only its presence matters. */
const CANVAS_EXPORT_FLAG = "Q: What did the panda say when he was forced out of his natural habitat?\nA: This is un-BEAR-able\n";

/** Every file in the package, path -> text. Exposed for tests and previews. */
export function buildCanvasPackageFiles(spec: CanvasAssignmentSpec, today = new Date()): Record<string, string> {
  const ids = packageIds(spec);
  const html = `${slugify(spec.title)}.html`;
  const rubrics = rubricsXml(spec, ids);
  const files: Record<string, string> = {
    "imsmanifest.xml": manifestXml(spec, { html, hasRubric: rubrics != null }, ids, today),
    "course_settings/canvas_export.txt": CANVAS_EXPORT_FLAG,
    "course_settings/assignment_groups.xml": assignmentGroupsXml(spec, ids),
    [`${ids.assignment}/assignment_settings.xml`]: assignmentSettingsXml(spec, ids),
    [`${ids.assignment}/${html}`]: assignmentHtml(spec),
    [README_NAME]: importGuideText(spec).replace(/\r?\n/g, "\r\n"),
  };
  if (rubrics) files["course_settings/rubrics.xml"] = rubrics;
  return files;
}

/** Build the .imscc (a zip) for one assignment. Runs in the browser; no network. */
export async function buildCanvasPackage(spec: CanvasAssignmentSpec): Promise<Blob> {
  const files = buildCanvasPackageFiles(spec);
  const entries: Record<string, Uint8Array> = {};
  for (const [path, text] of Object.entries(files)) entries[path] = strToU8(text);
  // imsmanifest.xml first, as Canvas writes it
  const ordered: Record<string, Uint8Array> = { "imsmanifest.xml": entries["imsmanifest.xml"], ...entries };
  const zipped = zipSync(ordered, { level: 6 });
  return new Blob([zipped.slice().buffer as ArrayBuffer], { type: "application/zip" });
}
