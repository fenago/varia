/**
 * Exam versions (the "I teach a course" path): an instructor's own exam, and the
 * fair versions VARIA makes of it. Everything here is plain data, kept in the browser.
 */

/** Every question format an instructor can pick. */
export type QuestionType =
  | "multiple_choice" // one correct choice
  | "multiple_answers" // select all that apply
  | "true_false"
  | "matching"
  | "fill_blank" // short exact answer(s)
  | "numeric" // a number, with a tolerance
  | "short_answer" // a few sentences, graded by hand
  | "essay"
  | "problem" // worked problem: show your work, graded by hand
  | "case"; // case scenario (clinical, business…) with a question, graded by hand

export const QUESTION_TYPES: { id: QuestionType; label: string; hint: string; autoGraded: boolean }[] = [
  { id: "multiple_choice", label: "Multiple choice", hint: "One correct answer", autoGraded: true },
  { id: "multiple_answers", label: "Select all that apply", hint: "Several correct answers", autoGraded: true },
  { id: "true_false", label: "True / false", hint: "", autoGraded: true },
  { id: "matching", label: "Matching", hint: "Pair items in two columns", autoGraded: true },
  { id: "fill_blank", label: "Fill in the blank", hint: "A short exact answer", autoGraded: true },
  { id: "numeric", label: "Numeric answer", hint: "A number, with an allowed margin", autoGraded: true },
  { id: "short_answer", label: "Short answer", hint: "A few sentences, graded by hand", autoGraded: false },
  { id: "essay", label: "Essay", hint: "Graded by hand", autoGraded: false },
  { id: "problem", label: "Worked problem", hint: "Show your work, graded by hand", autoGraded: false },
  { id: "case", label: "Case scenario", hint: "A clinical or workplace case, graded by hand", autoGraded: false },
];

export const typeLabel = (t: QuestionType) => QUESTION_TYPES.find((q) => q.id === t)?.label ?? t;
export const isAutoGraded = (t: QuestionType) => QUESTION_TYPES.find((q) => q.id === t)?.autoGraded ?? false;

export type Difficulty = "easy" | "medium" | "hard";

export interface Choice {
  text: string;
  correct: boolean;
}

export interface ExamQuestion {
  /** Stable id of the ORIGINAL question ("q1"…); every version of it keeps this id. */
  id: string;
  type: QuestionType;
  points: number;
  /** What it tests, in plain words ("Solve a linear equation in one variable"). */
  skill: string;
  difficulty: Difficulty;
  /** The question text (Markdown allowed). For a case, the scenario and the question. */
  stem: string;
  /** multiple_choice, multiple_answers, true_false */
  choices?: Choice[];
  /** matching: left item ↔ its right match */
  pairs?: { left: string; right: string }[];
  /** fill_blank: accepted answers */
  answers?: string[];
  /** numeric */
  numeric?: { answer: number; tolerance: number };
  /** Hand-graded types: model answer / what a full-credit answer includes. Optional for others (an explanation). */
  modelAnswer?: string;
}

export interface Exam {
  title: string;
  course: string;
  instructions: string;
  questions: ExamQuestion[];
}

/** What VARIA may change between versions. */
export interface ChangeOptions {
  numbers: boolean; // numbers and values
  context: boolean; // names, settings, scenarios
  wording: boolean; // rephrase the question
  choiceOrder: boolean; // shuffle answer choices
  questionOrder: boolean; // shuffle question order
}

export interface VersionPlan {
  /** "rotate": a few versions handed around; "per-student": one each. */
  mode: "rotate" | "per-student";
  students: number;
  versions: number;
  keepOriginalAsA: boolean;
  change: ChangeOptions;
  /** Optional class list (one name per line) for the assignment sheet. */
  roster: string[];
}

export const DEFAULT_PLAN: VersionPlan = {
  mode: "rotate",
  students: 24,
  versions: 4,
  keepOriginalAsA: true,
  change: { numbers: true, context: true, wording: false, choiceOrder: true, questionOrder: false },
  roster: [],
};

export const MAX_VERSIONS = 40;

/** The judge's view of one version of one question. */
export interface QuestionCheck {
  sameSkill: number; // 0–1
  difficulty: "easier" | "same" | "harder";
  answerCorrect: boolean;
  /** Plain-language problem, "" when fine. */
  issue: string;
}

export interface ExamVersion {
  /** "A", "B", … (or "A1"… past Z) */
  label: string;
  /** Questions in the order this version shows them; each keeps its original id. */
  questions: ExamQuestion[];
  /** Per original question id: the check for this version's copy (absent for an untouched original). */
  checks: Record<string, QuestionCheck>;
}

export type Light = "ok" | "look";

/** One row of the "Same question, every version" review. */
export interface QuestionStatus {
  id: string;
  light: Light;
  /** Short plain reasons for "look". */
  reasons: string[];
}
