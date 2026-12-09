/**
 * "I teach a course": fair versions of your own exam, in four steps.
 * Own simple layout (no left rail): one question per screen, plain words, autosaved.
 */
import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SAMPLE_EXAMS } from "../../../exams/samples";
import { ThemeToggle } from "@ui/shell/ThemeToggle";
import { TeamDrawer } from "../../../agents/ui/TeamDrawer";
import type { StarterGroup } from "../../../agents/ui/Composer";
import { useExams, type Step } from "../../../exams/store";
import { typeLabel } from "../../../exams/types";
import { questionStatus, versionCount } from "../../../exams/versions";
import { UploadStep, CheckStep, PlanStep } from "./Steps";
import { ResultsStep, useVersions } from "./Results";
import { AfterStep } from "./After";
import "./exams.css";

const STEPS: { n: Step; label: string; title: string; sub: string }[] = [
  { n: 1, label: "Upload", title: "Upload your exam", sub: "Get fair versions in about five minutes. Nothing to install, nothing to learn." },
  { n: 2, label: "Check", title: "Check what VARIA understood", sub: "What each question tests and its answer. Fix anything that's off." },
  { n: 3, label: "Versions", title: "Choose your versions", sub: "How many, and what may change. Sensible choices are already made." },
  { n: 4, label: "Download", title: "Your versions", sub: "Checked for fairness. Review any question side by side, then download." },
];

const EXAM_STARTERS: StarterGroup[] = [
  {
    group: "Ask the team about your exam",
    items: [
      { label: "How does this work?", q: "How does making exam versions in VARIA work, step by step, and how do I know the versions are really equally fair?" },
      { label: "How many versions should I make?", q: "For my exam and class, how many versions should I make, and should I give every student their own? Explain the trade-offs simply." },
      { label: "Is it fair to give different versions?", q: "Is it fair to give students different versions of the same exam? What does the research say, and what should I tell students?" },
      { label: "How do I give these in Canvas?", q: "How do I give these versions in Canvas (Classic Quizzes or New Quizzes) so each student gets the right one?" },
      { label: "A student says their version was harder", q: "A student says their version of my exam was harder than their friend's. How do I check that, and what do I do if they're right?" },
    ],
  },
];

function useContextText(): () => string {
  const versions = useVersions();
  return () => {
    const s = useExams.getState();
    const step = s.after ? "After the exam: checking fairness from scores" : STEPS[s.step - 1].title;
    const lines = [`Page: VARIA "Exam versions" for an individual instructor. Current step: ${step}.`];
    if (s.exam) {
      const types = [...new Set(s.exam.questions.map((q) => typeLabel(q.type)))].join(", ");
      lines.push(`Exam: "${s.exam.title}"${s.exam.course ? ` (${s.exam.course})` : ""}, ${s.exam.questions.length} questions (${types}), ${s.exam.questions.reduce((a, q) => a + q.points, 0)} points.`);
      lines.push(`Skills tested: ${s.exam.questions.map((q, i) => `${i + 1}. ${q.skill}`).join("; ")}`.slice(0, 1500));
      const p = s.plan;
      lines.push(`Plan: ${p.mode === "rotate" ? `${versionCount(p)} versions rotated` : "one version per student"} for ${p.students} students; may change: ${Object.entries(p.change).filter(([, v]) => v).map(([k]) => k).join(", ") || "nothing"}.`);
      if (versions.length) {
        const look = s.exam.questions.map((q, i) => ({ i, st: questionStatus(q, versions) })).filter((x) => x.st.light === "look");
        lines.push(look.length ? `Results: ${look.length} questions need a look: ${look.map((x) => `Q${x.i + 1}: ${x.st.reasons.slice(0, 2).join(" ")}`).join(" | ")}`.slice(0, 1500) : `Results: all ${versions.length} versions passed the checks.`);
      }
    }
    return lines.join("\n");
  };
}

export default function ExamsApp() {
  const { step, setStep, exam, result, after, setAfter, busy } = useExams();
  const context = useContextText();
  // Shareable demo links: /exams?sample=nursing opens that sample on the "Check" step.
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    const id = params.get("sample");
    if (!id) return;
    const s = SAMPLE_EXAMS.find((x) => x.id === id);
    if (s && !useExams.getState().busy) {
      setAfter(false);
      useExams.getState().setExam(structuredClone(s.exam), `Sample: ${s.label}`);
    }
    setParams({}, { replace: true });
  }, [params, setParams, setAfter]);
  const cur = after ? { title: "After the exam", sub: "Did any version run harder? Upload the scores to find out." } : STEPS[step - 1];
  useEffect(() => {
    document.title = `${cur.title} · VARIA`;
    window.scrollTo({ top: 0 });
  }, [cur.title]);
  const reachable = (n: Step) => !busy && (n === 1 || (n === 2 && !!exam) || (n === 3 && !!exam) || (n === 4 && !!result));

  return (
    <div className="ex-app">
      <header className="ex-top">
        <Link to="/" className="ex-brand" aria-label="VARIA home">
          <img src="/mdc-logo.png" alt="" width={96} height={23} decoding="async" />
          <span>VARIA</span>
          <span className="ex-brand-sub">Exam versions</span>
        </Link>
        <div className="ex-top-right">
          <Link to="/" className="btn btn-ghost">Other VARIA paths</Link>
          <ThemeToggle />
        </div>
      </header>

      {!after && (
        <nav className="ex-stepper" aria-label="Steps">
          {STEPS.map((s) => (
            <button key={s.n} type="button" className={`ex-stepper-item ${s.n === step ? "is-on" : ""} ${s.n < step ? "is-done" : ""}`} aria-current={s.n === step ? "step" : undefined} disabled={!reachable(s.n)} onClick={() => setStep(s.n)}>
              <span className="ex-stepper-n">{s.n < step ? "✓" : s.n}</span>
              <span>{s.label}</span>
            </button>
          ))}
        </nav>
      )}

      <main className="ex-main">
        <div className="ex-title">
          <h1>{cur.title}</h1>
          <p className="text-muted">{cur.sub}</p>
        </div>
        {after ? <AfterStep /> : step === 1 ? <UploadStep /> : step === 2 ? <CheckStep /> : step === 3 ? <PlanStep /> : <ResultsStep />}
        {!after && step === 1 && (
          <p className="ex-after-link">
            Already gave an exam with versions? <button type="button" className="btn btn-ghost" onClick={() => setAfter(true)}>Check whether it was fair →</button>
          </p>
        )}
        {exam && !busy && (
          <p className="ex-startover">
            <button type="button" className="btn btn-ghost" onClick={() => { if (window.confirm("Start over with a new exam? Your current exam and versions will be cleared from this browser.")) useExams.getState().startOver(); }}>Start over with a new exam</button>
          </p>
        )}
      </main>

      <TeamDrawer storeKey="exams" context={context} starters={EXAM_STARTERS} title="Ask the team" intro="VARIA's synthetic employees, AI experts not real people. They can see this page; watch them work out your answer." />
    </div>
  );
}
