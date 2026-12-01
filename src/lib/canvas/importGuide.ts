/**
 * How an instructor imports the package that cartridge.ts writes.
 *
 * Click-path from Instructure's Canvas LMS Instructor Guide (community.instructure.com, both
 * pages "Last Updated: Oct 17, 2026"), checked against canvas-lms source:
 * - "How do I import a Canvas course export package?" — Settings > Import Course Content >
 *   Content Type "Canvas Course Export Package" > drag and drop / "browse your files" >
 *   "All content" or "Select specific content" > "Adjust events and due dates" > "Add to Import Queue".
 * - "How do I import content from Common Cartridge into Canvas?" — same path with
 *   "Common Cartridge 1.x Package". Our package also imports that way: both content types run the
 *   same worker, which recognises course_settings/canvas_export.txt and uses the Canvas importer
 *   (lib/canvas/migration/package_identifier.rb). "Canvas Course Export Package" is the accurate
 *   label and skips the question-bank options that CC shows, so we recommend it.
 * - "All content" is recommended: with "Select specific content", rubrics are a separate item
 *   (Importers::RubricImporter only imports rubrics selected for import), so ticking only the
 *   assignment would bring it in without its rubric.
 */
import type { CanvasAssignmentSpec } from "./spec";
import { packageFileName, parseSpecDate, DEFAULT_TIME_ZONE } from "./cartridge";

export const CANVAS_GUIDE_LINKS: { label: string; url: string }[] = [
  {
    label: "How do I import a Canvas course export package?",
    url: "https://community.instructure.com/en/kb/articles/660728-how-do-i-import-a-canvas-course-export-package",
  },
  {
    label: "How do I import content from Common Cartridge into Canvas?",
    url: "https://community.instructure.com/en/kb/articles/660732-how-do-i-import-content-from-common-cartridge-into-canvas",
  },
  {
    label: "How do I select specific content as part of a course import?",
    url: "https://community.instructure.com/en/kb/articles/660735-how-do-i-select-specific-content-as-part-of-a-course-import",
  },
  {
    label: "How do I adjust events and due dates in a course import?",
    url: "https://community.instructure.com/en/kb/articles/660737-how-do-i-adjust-events-and-due-dates-in-a-course-import",
  },
  {
    label: "How do I view the status of current and prior course imports?",
    url: "https://community.instructure.com/en/kb/articles/660738-how-do-i-view-the-status-of-current-and-prior-course-imports",
  },
];

export const CANVAS_IMPORT_STEPS: { title: string; detail: string }[] = [
  {
    title: "Download the package",
    detail: "Save the .imscc file. Do not unzip it — Canvas wants the file exactly as downloaded.",
  },
  {
    title: "Open the course's Settings",
    detail: "In Canvas, open the course that should get the assignment. In Course Navigation, click Settings.",
  },
  {
    title: "Click Import Course Content",
    detail: "It is in the sidebar on the right of the Settings page.",
  },
  {
    title: "Content Type: Canvas Course Export Package",
    detail:
      "In the Content Type drop-down menu, choose Canvas Course Export Package. (Common Cartridge 1.x Package also works with this file, but asks about question banks you do not need.)",
  },
  {
    title: "Choose the file",
    detail: "Drag and drop the .imscc file, or click browse your files, pick it and click Open.",
  },
  {
    title: "Content: All content",
    detail:
      "Select the All content radio button. The package holds only this one assignment, its assignment group and its rubric. If you choose Select specific content instead, tick the assignment AND the rubric, or the assignment arrives without it.",
  },
  {
    title: "Leave Adjust events and due dates unchecked",
    detail:
      "The due and availability dates in the package are already the real ones. Only tick it if you want Canvas to shift or remove them.",
  },
  {
    title: "Add to Import Queue",
    detail:
      "Canvas warns that content imported earlier from the same package is replaced; manually added content stays. Re-importing an updated package from VARIA updates this same assignment instead of making a copy. Click Add to Import Queue and wait until the Content imports section below shows Completed.",
  },
  {
    title: "Find the assignment",
    detail:
      "Open Assignments in Course Navigation. The assignment is in its assignment group and is unpublished, so students cannot see it yet. If the course already had a group with that name, Canvas puts it there; check that group's drop rules afterwards, because an import can reset them.",
  },
  {
    title: "Check settings and rubric",
    detail:
      "Open the assignment and click Edit to check points, display grade as, submission types, allowed file extensions, attempts, peer reviews and dates (shown in your course's time zone). Save or cancel, then scroll below the description: the rubric is attached there, with Use this rubric for assignment grading set as in VARIA.",
  },
  {
    title: "Publish",
    detail: "When it looks right, click Publish on the assignment page (or the publish icon in the Assignments list).",
  },
];

const GRADING_LABEL: Record<CanvasAssignmentSpec["gradingType"], string> = {
  points: "Points",
  percent: "Percentage",
  letter_grade: "Letter grade",
  pass_fail: "Complete/Incomplete",
  not_graded: "Not graded",
};

const SUBMISSION_LABEL: Record<string, string> = {
  online_text_entry: "Text entry",
  online_upload: "File uploads",
  online_url: "Website URL",
  media_recording: "Media recordings",
  on_paper: "On paper",
  none: "No submission",
};

function fmtDate(value: string | null, endOfDay: boolean): string {
  if (!value) return "none";
  const ms = parseSpecDate(value, endOfDay);
  if (ms == null || Number.isNaN(ms)) return `${value} (not a valid date; it will be left empty)`;
  const local = new Intl.DateTimeFormat("en-US", {
    timeZone: DEFAULT_TIME_ZONE,
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(ms));
  return `${local} (US Eastern)`;
}

function wrap(text: string, width = 78, indent = "   "): string {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (line && (line + " " + w).length > width - indent.length) {
      lines.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  return lines.map((l) => indent + l).join("\n");
}

/** Plain-text README (also shipped inside the zip as README-how-to-import.txt). */
export function importGuideText(spec: CanvasAssignmentSpec): string {
  const title = spec.title.trim() || "Untitled assignment";
  const file = packageFileName(spec);
  const types = spec.gradingType === "not_graded" ? "Not graded" : (spec.submissionTypes ?? []).map((t) => SUBMISSION_LABEL[t] ?? t).join(", ") || "No submission";
  const exts = (spec.allowedExtensions ?? []).filter(Boolean);
  const rubric = spec.rubric && spec.rubric.criteria?.length ? spec.rubric : null;
  const out: string[] = [];
  out.push(`How to import "${title}" into Canvas`, "=".repeat(Math.min(78, title.length + 26)), "");
  out.push(`File: ${file}`, "");
  out.push("What is in this package");
  out.push(`  Assignment:        ${title}`);
  out.push(`  Points:            ${spec.pointsPossible} (${GRADING_LABEL[spec.gradingType] ?? spec.gradingType})`);
  out.push(`  Submission types:  ${types}`);
  if ((spec.submissionTypes ?? []).includes("online_upload")) out.push(`  File extensions:   ${exts.length ? exts.join(", ") : "any"}`);
  out.push(`  Attempts:          ${spec.allowedAttempts === -1 ? "unlimited" : spec.allowedAttempts}`);
  out.push(`  Peer reviews:      ${spec.peerReviews ? "yes (assign them manually in Canvas)" : "no"}`);
  out.push(`  Assignment group:  ${spec.assignmentGroup.trim() || "Assignments"}`);
  out.push(`  Due:               ${fmtDate(spec.dueAt, true)}`);
  out.push(`  Available from:    ${fmtDate(spec.unlockAt, false)}`);
  out.push(`  Available until:   ${fmtDate(spec.lockAt, true)}`);
  out.push(
    `  Rubric:            ${
      rubric ? `${rubric.title} (${rubric.criteria.length} criteria${rubric.useForGrading ? ", used for grading" : ""})` : "none"
    }`,
  );
  out.push("  State:             unpublished (students cannot see it until you publish)", "");
  out.push("Steps", "");
  CANVAS_IMPORT_STEPS.forEach((s, i) => {
    out.push(`${i + 1}. ${s.title}`, wrap(s.detail), "");
  });
  out.push("Instructure's guides");
  for (const l of CANVAS_GUIDE_LINKS) out.push(`  - ${l.label}`, `    ${l.url}`);
  if (spec.notes?.trim()) {
    out.push("", "Your notes (not part of the assignment, not shown to students)", wrap(spec.notes.trim(), 78, "  "));
  }
  out.push("", "Made with VARIA.", "");
  return out.join("\n");
}
