/**
 * A Canvas assignment as the "Build a Canvas assignment" chat produces it. The package writer
 * (cartridge.ts) turns it into a .imscc file an instructor imports into a Canvas course.
 */
export type SubmissionType = "online_text_entry" | "online_upload" | "online_url" | "media_recording" | "on_paper" | "none";
export type GradingType = "points" | "percent" | "letter_grade" | "pass_fail" | "not_graded";

export interface RubricRating {
  /** e.g. "Exemplary" */
  description: string;
  /** optional longer text */
  longDescription?: string;
  points: number;
}
export interface RubricCriterion {
  description: string;
  longDescription?: string;
  /** highest rating first */
  ratings: RubricRating[];
}

export interface CanvasAssignmentSpec {
  title: string;
  /** HTML-safe Markdown or plain text: the student-facing instructions */
  instructionsMarkdown: string;
  pointsPossible: number;
  gradingType: GradingType;
  submissionTypes: SubmissionType[];
  /** when online_upload: e.g. ["pdf", "docx"]; empty = any */
  allowedExtensions: string[];
  /** ISO 8601 local date-time strings or null */
  dueAt: string | null;
  unlockAt: string | null;
  lockAt: string | null;
  /** e.g. "Assignments", "Projects" */
  assignmentGroup: string;
  /** -1 = unlimited */
  allowedAttempts: number;
  peerReviews: boolean;
  /** shown to students; optional */
  rubric: { title: string; criteria: RubricCriterion[]; useForGrading: boolean } | null;
  /** optional, for the instructor's notes (not shown to students) */
  notes?: string;
}

export const EMPTY_SPEC: CanvasAssignmentSpec = {
  title: "",
  instructionsMarkdown: "",
  pointsPossible: 100,
  gradingType: "points",
  submissionTypes: ["online_upload"],
  allowedExtensions: [],
  dueAt: null,
  unlockAt: null,
  lockAt: null,
  assignmentGroup: "Assignments",
  allowedAttempts: -1,
  peerReviews: false,
  rubric: null,
};
