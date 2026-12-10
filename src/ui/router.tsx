import { lazyRetry } from "./staleBuild";
import { Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./shell/Layout";
import { ReviewLayout } from "./shell/ReviewLayout";
import { PageTitleProvider } from "./shell/PageTitleContext";
import Start from "./pages/Start";
import Home from "./pages/Home";
import Summary from "./pages/Summary";
import Research from "./pages/Research";
import Glossary from "./pages/Glossary";
import Journey from "./pages/Journey";
import Task from "./pages/Task";
import Notes from "./pages/Notes";
import About from "./pages/About";
import Import from "./pages/Import";
import Blueprint from "./pages/Blueprint";
import Generate from "./pages/Generate";
import Report from "./pages/Report";
import Roster from "./pages/Roster";
import Grade from "./pages/Grade";
import Surface from "./pages/Surface";
import Console from "./pages/Console";
import Settings from "./pages/Settings";
import Employer from "./pages/Employer";
import Review from "./pages/Review";
import Evidence from "./pages/Evidence";
import Verify from "./pages/Verify";
import Share from "./pages/Share";
import For from "./pages/For";
import Portfolio from "./pages/Portfolio";
import Talent from "./pages/Talent";
import Credential from "./pages/Credential";
import Outcomes from "./pages/Outcomes";
import Agents from "./pages/Agents";
import Strategy from "./pages/Strategy";
import Value from "./pages/Value";
import Guides from "./pages/Guides";
import CanvasBuilder from "./pages/CanvasBuilder";
import Programs from "./pages/Programs";
import ProjectBasedLearning from "./pages/ProjectBasedLearning";

import JobMatch from "./pages/JobMatch";

const ExamsApp = lazyRetry(() => import("./pages/exams/ExamsApp"));
// The Axim-facing section: a parallel, story-first front. The classic site below is unchanged.
const AxShell = lazyRetry(() => import("./pages/axim/AxShell"));
const AxLanding = lazyRetry(() => import("./pages/axim/AxLanding"));
const AxAuthentic = lazyRetry(() => import("./pages/axim/AxAuthentic"));
const AxSkills = lazyRetry(() => import("./pages/axim/AxSkills"));
const AxPartnerships = lazyRetry(() => import("./pages/axim/AxPartnerships"));
const AxCourses = lazyRetry(() => import("./pages/axim/AxCourses"));
const AxInsights = lazyRetry(() => import("./pages/axim/AxInsights"));
const Survey = lazyRetry(() => import("./pages/Survey"));

export type PageKey =
  | "home"
  | "glossary"
  | "summary"
  | "research"
  | "start"
  | "notes"
  | "about"
  | "import"
  | "blueprint"
  | "generate"
  | "report"
  | "roster"
  | "grade"
  | "surface"
  | "console"
  | "settings"
  | "employer"
  | "review"
  | "evidence"
  | "verify"
  | "credential"
  | "share"
  | "for"
  | "journey"
  | "portfolio"
  | "task"
  | "talent"
  | "outcomes"
  | "strategy"
  | "value"
  | "guides"
  | "canvas"
  | "programs"
  | "agents"
  | "pbl"
  | "jobs"
  | "survey";

/** Crumb + title per page, copied from the mockup's PAGES map. */
export const PAGES: Record<PageKey, { crumb: string; title: string; path: string }> = {
  home: { crumb: "Home", title: "Proof an employer can verify", path: "/" },
  summary: { crumb: "Orientation", title: "Executive summary", path: "/summary" },
  research: { crumb: "Orientation", title: "Research grounding", path: "/research" },
  start: { crumb: "Orientation", title: "Getting started", path: "/start" },
  notes: { crumb: "Orientation", title: "Design notes and assumptions", path: "/notes" },
  about: { crumb: "Orientation", title: "About VARIA", path: "/about" },
  glossary: { crumb: "Orientation", title: "Glossary", path: "/glossary" },
  import: { crumb: "Instructor · step 1 of 6", title: "Load the assignment you already give", path: "/import" },
  blueprint: { crumb: "Instructor · step 2 of 6", title: "Check what we found", path: "/blueprint" },
  generate: { crumb: "Instructor · step 3 of 6", title: "Make the versions", path: "/generate" },
  report: { crumb: "Instructor · step 4 of 6", title: "Check the versions", path: "/report" },
  roster: { crumb: "Instructor · step 5 of 6", title: "Release to students", path: "/roster" },
  grade: { crumb: "Instructor · step 6 of 6", title: "Grade the work", path: "/grade" },
  surface: { crumb: "Oversight", title: "Strategy trade-off surface", path: "/surface" },
  console: { crumb: "Oversight", title: "Institution compliance console", path: "/console" },
  settings: { crumb: "Setup", title: "Your Claude key and models", path: "/settings" },
  employer: { crumb: "Oversight", title: "Employer validation", path: "/employer" },
  review: { crumb: "Employer review", title: "Validate an assessment", path: "/review" },
  evidence: { crumb: "Evidence record", title: "Evidence of demonstrated skill", path: "/evidence" },
  verify: { crumb: "Verification", title: "Verify an evidence record", path: "/verify" },
  credential: { crumb: "Credential", title: "Verified work sample credential", path: "/credential" },
  share: { crumb: "Your record", title: "Share your evidence record", path: "/share" },
  task: { crumb: "Task", title: "Your task", path: "/task" },
  for: { crumb: "Orientation", title: "Who VARIA is for", path: "/for" },
  journey: { crumb: "Orientation", title: "VARIA, in one picture", path: "/journey" },
  portfolio: { crumb: "Portfolio", title: "Your verified work", path: "/portfolio" },
  talent: { crumb: "Talent view", title: "Candidates who did your work", path: "/talent" },
  outcomes: { crumb: "Oversight", title: "Grant outcomes report", path: "/outcomes" },
  strategy: { crumb: "Oversight", title: "The strategy behind the outcomes", path: "/strategy" },
  value: { crumb: "Orientation", title: "The bridge between classroom and workplace", path: "/value" },
  guides: { crumb: "Orientation", title: "Guides: experience it yourself", path: "/guides" },
  canvas: { crumb: "Canvas", title: "Build a Canvas assignment", path: "/canvas" },
  programs: { crumb: "Programs & departments", title: "Common assessments across sections", path: "/programs" },
  jobs: { crumb: "Employers & programs", title: "Skills to courses", path: "/jobs" },
  agents: { crumb: "Expert team", title: "Ask the VARIA expert team", path: "/agents" },
  pbl: { crumb: "Employers", title: "Project-based learning with employers", path: "/pbl" },
  survey: { crumb: "Research", title: "Effectiveness survey", path: "/survey" },
};

/** Resolve the page key for a pathname (so /grade/v-07 → "grade", /review/b1 → "review"). */
export function pageKeyForPath(pathname: string): PageKey {
  if (pathname === "/") return "home";
  if (pathname === "/start" || pathname.startsWith("/start/")) return "start";
  const seg = "/" + pathname.split("/").filter(Boolean)[0];
  const hit = (Object.keys(PAGES) as PageKey[]).find((k) => PAGES[k].path === seg);
  return hit ?? "home";
}

export function App() {
  return (
    <PageTitleProvider>
      <Routes>
        <Route path="/exams/*" element={<Suspense fallback={null}><ExamsApp /></Suspense>} />
        <Route path="/axim" element={<Suspense fallback={null}><AxShell /></Suspense>}>
          <Route index element={<Suspense fallback={null}><AxLanding /></Suspense>} />
          <Route path="authentic" element={<Suspense fallback={null}><AxAuthentic /></Suspense>} />
          <Route path="skills" element={<Suspense fallback={null}><AxSkills /></Suspense>} />
          <Route path="partnerships" element={<Suspense fallback={null}><AxPartnerships /></Suspense>} />
          <Route path="courses" element={<Suspense fallback={null}><AxCourses /></Suspense>} />
          <Route path="insights" element={<Suspense fallback={null}><AxInsights /></Suspense>} />
          <Route path="*" element={<Suspense fallback={null}><AxLanding /></Suspense>} />
        </Route>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/start" element={<Start />} />
          <Route path="/summary" element={<Summary />} />
          <Route path="/research" element={<Research />} />
          <Route path="/glossary" element={<Glossary />} />
          <Route path="/survey" element={<Suspense fallback={null}><Survey /></Suspense>} />
          <Route path="/journey" element={<Journey />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="/about" element={<About />} />
          <Route path="/import" element={<Import />} />
          <Route path="/blueprint" element={<Blueprint />} />
          <Route path="/generate" element={<Generate />} />
          <Route path="/report" element={<Report />} />
          <Route path="/roster" element={<Roster />} />
          <Route path="/grade/:variantId" element={<Grade />} />
          <Route path="/grade" element={<Grade />} />
          <Route path="/surface" element={<Surface />} />
          <Route path="/console" element={<Console />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/employer" element={<Employer />} />
          <Route path="/outcomes" element={<Outcomes />} />
          <Route path="/strategy" element={<Strategy />} />
          <Route path="/value" element={<Value />} />
          <Route path="/pbl" element={<ProjectBasedLearning />} />
          <Route path="/guides" element={<Guides />} />
          <Route path="/canvas" element={<CanvasBuilder />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/jobs" element={<JobMatch />} />
          <Route path="/skills" element={<Navigate to="/jobs" replace />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/for" element={<For />} />
          <Route path="/for/:audience" element={<For />} />
          <Route path="*" element={<Home />} />
        </Route>
        <Route element={<ReviewLayout />}>
          <Route path="/review" element={<Review />} />
          <Route path="/review/:blueprintId" element={<Review />} />
          <Route path="/evidence/:variantId" element={<Evidence />} />
          <Route path="/evidence" element={<Evidence />} />
          <Route path="/verify/:recordId" element={<Verify />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/credential/:recordId" element={<Credential />} />
          <Route path="/credential" element={<Credential />} />
          <Route path="/share/:recordId" element={<Share />} />
          <Route path="/task/:variantId" element={<Task />} />
          <Route path="/task" element={<Task />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/portfolio/:learnerId" element={<Portfolio />} />
          <Route path="/talent" element={<Talent />} />
          <Route path="/talent/:partnerId" element={<Talent />} />
        </Route>
      </Routes>
    </PageTitleProvider>
  );
}
