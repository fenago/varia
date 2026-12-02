/**
 * How to bring the exam into Canvas, in plain words. Data only; the UI renders it.
 *
 * Verified 2026-12-01 against the Instructure Canvas LMS Instructor Guides:
 *  - KB 660996 "How do I import quizzes from QTI packages?" (updated Aug 20 2026): Settings >
 *    Import Course Content > "QTI .zip file"; optional "Convert content to New Quizzes" checkbox
 *    (only shown when the institution allows it); imported New Quizzes appear on the Assignments
 *    page; "Question groups with manually created questions will migrate as item banks in New
 *    Quizzes".
 *  - KB 661050 "How do I import a quiz from a QTI package in New Quizzes?" (updated Sep 2 2026):
 *    create a New Quiz, Build > Options > Import Content; a QTI import can only create content in a
 *    new quiz; QTI 1.2 and 2.x supported.
 *  - KB 661025 "How do I assign a quiz to everyone, individual students, differentiation tags, or
 *    sections?" (updated Nov 4 2026): remove "Everyone", pick students/sections in "Assign To";
 *    covers both Classic and New Quizzes.
 *  - KB 661069 "How do I edit the assignment details of a New Quizzes quiz?": "Assign To" field.
 */
import type { CanvasQuizMode } from "./qti";

export interface Step {
  title: string;
  detail: string;
}

export interface GuideLink {
  label: string;
  url: string;
}

export interface CanvasQuizGuide {
  classic: Step[];
  newQuizzes: Step[];
  /** Giving each student their version (per-version file) or the random mix (mixed file). */
  assign: { classic: Step[]; newQuizzes: Step[] };
  notes: string[];
  links: GuideLink[];
}

export const CANVAS_GUIDE_LINKS = {
  importQti: "https://community.instructure.com/en/kb/articles/660996-how-do-i-import-quizzes-from-qti-packages",
  importQtiNewQuizzes: "https://community.instructure.com/en/kb/articles/661050-how-do-i-import-a-quiz-from-a-qti-package-in-new-quizzes",
  assignQuiz: "https://community.instructure.com/en/kb/articles/661025-how-do-i-assign-a-quiz-to-everyone-individual-students-differentiation-tags-or-sections",
  editNewQuiz: "https://community.instructure.com/en/kb/articles/661069-how-do-i-edit-the-assignment-details-of-a-new-quizzes-quiz",
} as const;

const importSteps = (newQuizzes: boolean): Step[] => [
  { title: "Open your course settings", detail: "In your Canvas course, click Settings, then Import Course Content." },
  { title: "Choose the file type", detail: "Under Content Type, pick “QTI .zip file”, then choose the .zip you downloaded here. Don’t unzip it." },
  newQuizzes
    ? {
        title: "Tick “Convert content to New Quizzes”",
        detail: "If you don’t see this box, your school hasn’t turned it on. Import without it (you’ll get Classic Quizzes) or ask your Canvas admin.",
      }
    : { title: "Leave “Convert content to New Quizzes” unticked", detail: "You can ignore the question bank option; leave it as it is." },
  { title: "Import", detail: "Click Import and wait until the job says Completed. It can take a minute or two." },
  newQuizzes
    ? { title: "Find your quizzes", detail: "New Quizzes show up on the Assignments page. They arrive unpublished." }
    : { title: "Find your quizzes", detail: "Open the Quizzes page. Each quiz arrives unpublished, so students can’t see it yet." },
  {
    title: "Check one quiz before you publish",
    detail: "Preview it, check the points and answers, and set the date and time limit. Answer notes for hand-graded questions are under each question’s general comments.",
  },
];

/** Import steps and assignment steps. `mode` tailors the "give each student their version" part. */
export function canvasQuizGuide(mode: CanvasQuizMode = "per-version"): CanvasQuizGuide {
  const assignClassic: Step[] =
    mode === "mixed"
      ? [
          {
            title: "Assign the one quiz to everyone",
            detail: "Canvas picks one version of each question at random for every student, so there’s nothing to hand out. Set dates, then Save & Publish.",
          },
        ]
      : [
          { title: "Open the Version A quiz and click Edit", detail: "Each version is its own quiz, named “… — Version A”, “… — Version B”, and so on." },
          { title: "Remove “Everyone”", detail: "In the Assign To box, click the × next to Everyone." },
          { title: "Add the students for this version", detail: "Type a few letters of each name (or a section) and pick it. Use the version list from VARIA." },
          { title: "Set dates, then Save & Publish", detail: "Do the same for each version. Every student should be on exactly one version." },
        ];
  const assignNew: Step[] =
    mode === "mixed"
      ? [
          {
            title: "Assign the one quiz to everyone",
            detail: "Each question group becomes an item bank that hands each student one version at random. Open Build to check every question shows “1 of N” before you publish.",
          },
        ]
      : [
          { title: "Open the Version A quiz and click Edit", detail: "Find it on the Assignments page." },
          { title: "Remove “Everyone” under Assign To", detail: "Click the × next to Everyone." },
          { title: "Add the students for this version", detail: "Pick each student or section from the list. Use the version list from VARIA." },
          { title: "Save, then repeat for each version", detail: "Publish when every student is on exactly one version." },
        ];
  return {
    classic: importSteps(false),
    newQuizzes: importSteps(true),
    assign: { classic: assignClassic, newQuizzes: assignNew },
    notes: [
      "The quizzes arrive unpublished, worth the exam’s points, with one attempt.",
      "Students don’t see the correct answers or their responses after submitting, so later test-takers can’t be tipped off. You can change this in the quiz settings.",
      "Short-answer, essay, worked-problem and case questions are graded by hand in SpeedGrader. The model answer is saved as the question’s general comment.",
      "Fill-in-the-blank answers must match one of the accepted answers exactly (Canvas ignores capital letters). Check a few by hand.",
      "Importing a New Quiz from inside one quiz (Build > Options > Import Content) also works, but makes one quiz at a time. The course import above is easier.",
      ...(mode === "mixed"
        ? ["If the mixed quiz doesn’t come through as expected, use the per-version file instead. It works the same in both quiz types."]
        : []),
    ],
    links: [
      { label: "Import quizzes from a QTI package (Canvas guide)", url: CANVAS_GUIDE_LINKS.importQti },
      { label: "Import a QTI package inside a New Quiz (Canvas guide)", url: CANVAS_GUIDE_LINKS.importQtiNewQuizzes },
      { label: "Assign a quiz to students or sections (Canvas guide)", url: CANVAS_GUIDE_LINKS.assignQuiz },
      { label: "Edit a New Quiz’s Assign To (Canvas guide)", url: CANVAS_GUIDE_LINKS.editNewQuiz },
    ],
  };
}

/** The shape asked for: both quiz engines' import steps. */
export const canvasQuizImportSteps: { classic: Step[]; newQuizzes: Step[] } = {
  classic: importSteps(false),
  newQuizzes: importSteps(true),
};
