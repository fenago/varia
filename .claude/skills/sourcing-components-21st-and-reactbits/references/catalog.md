# Curated catalog: 21st.dev and React Bits for VARIA

Compiled 2026-12-01 from https://21st.dev, https://21st.dev/mcp, 21st.dev category pages (`/community/components/s/glass`, `/s/stepper`, `/s/empty-state`, `/s/upload-download`) and https://reactbits.dev, https://reactbits.dev/llms.txt. Sites change often: authors rename handles (e.g. `@easemize/components/spotlight-card` now redirects to `@jahed/components/spotlight-card`), so **verify every URL and license on the site before recommending**.

Fit key: **A** = good fit after token port; **B** = fits one place, needs care; **C** = avoid for VARIA (kept so you can say why).

## Contents

1. React Bits — picks for VARIA
2. React Bits — glass and depth
3. React Bits — avoid
4. 21st.dev — picks for VARIA
5. 21st.dev — glass components
6. 21st.dev — categories to browse

## 1. React Bits — picks for VARIA

Install pattern: `npx shadcn@latest add https://reactbits.dev/r/<CLI>-TS-CSS`. All links below are `https://reactbits.dev` + path.

| Component | Path | CLI | What it does | VARIA use | Fit |
|---|---|---|---|---|---|
| Spotlight Card | `/components/spotlight-card` | `SpotlightCard` | Soft spotlight follows the pointer and reaches nearby cards | Agents tab expert cards (already ported in `src/agents/ui/fx.tsx`) | A |
| Count Up | `/text-animations/count-up` | `CountUp` | Animated number counter with formatting | StatTile numbers on Home/outcomes; already ported in fx.tsx | A |
| Counter | `/components/counter` | `Counter` | Odometer digits roll to each new value | Cost-so-far and k-of-n in the progress block | A |
| Stepper | `/components/stepper` | `Stepper` | Multi-step flow with gliding indicator, horizontal or vertical | Onboarding, Getting started, employer review flow | A |
| Animated List | `/components/animated-list` | `AnimatedList` | Rows spring in, gliding selection, arrow keys | Variant list on the report; agent list | A |
| Gradual Blur | `/animations/gradual-blur` | `GradualBlur` | Progressive edge blur for headers/footers | Scroll-edge effect under a glass top bar | A |
| Status Mark | `/micro/status-mark` | `StatusMark` | Idle ring → progress arc → check | Per-variant generation status | A |
| Thought Line | `/micro/thought-line` | `ThoughtLine` | Reasoning trace header with live clock, folds when done | Marisol's "consulting experts" trace | A |
| Lattice Loader | `/micro/lattice-loader` | `LatticeLoader` | Agent status row with wave of cells and stopwatch | Agents tab waiting state (with words, never alone) | A |
| Animated Content / Fade Content | `/animations/animated-content`, `/animations/fade-content` | `AnimatedContent`, `FadeContent` | Scroll reveals | Home and Who-it's-for sections only | B |
| Prompt Bar | `/micro/prompt-bar` | `PromptBar` | Composer with @ sources, / commands, model picker, dictation | Agents tab composer reference | B |
| Voice Pill | `/micro/voice-pill` | `VoicePill` | Mic swells into live equaliser capsule | Agents voice input (square it) | B |
| Hold Button | `/micro/hold-button` | `HoldButton` | Hold-to-confirm | "Release anyway" friction; needs a keyboard and screen-reader alternative | B |
| Dot Grid | `/backgrounds/dot-grid` | `DotGrid` | Springy dot grid, click shockwaves | Blueprint-paper hero on Home, static under reduced motion | B |
| Blur Text / Shiny Text / Decrypted Text | `/text-animations/blur-text`, `/text-animations/shiny-text`, `/text-animations/decrypted-text` | — | Text reveals | Already ported in fx.tsx; headings only | A |

## 2. React Bits — glass and depth

| Component | Path | Notes | Fit |
|---|---|---|---|
| Glass Surface | `/components/glass-surface` | "Apple-style liquid glass that bends what is behind it." Props include `borderRadius` (set 0), `refraction`, `blur`, `backgroundOpacity`, `renderer` ('auto' uses SVG filters in Chromium; WebGL in Safari/Firefox only when a `backdrop` ref is passed, otherwise a frosted look). One control-layer element at most | B |
| Specular Button | `/components/specular-button` | Glass button whose edge catches the light | B (primary actions must stay solid steel per design system) |
| Glass Icons | `/components/glass-icons` | Liquid glass icons bending colour behind them | C for app UI; B for a marketing strip |
| Fluid Glass | `/components/fluid-glass` | 3D glass object refracting content (three.js) | C (heavy) |
| Flex Carousel | `/components/flex-carousel` | Image row flowing through liquid glass at the edges | C |
| Tilted Card | `/components/tilted-card` | 3D tilt with glare | B (employer or credential showcase only) |

## 3. React Bits — avoid for VARIA (and why)

Splash Cursor, Ghost Cursor, Blob Cursor, Swarm Cursor (cursor hijacking, distracting, motion-heavy); Ballpit, Hyperspeed, Galaxy, Balatro, Lightning (WebGL weight, off-brand); Falling Text, Glitch Text, Fuzzy Text (legibility); Holo Card, Lanyard (playful, off-brand). Fine for a demo, wrong for instructors grading work.

## 4. 21st.dev — picks for VARIA

Install: the exact `npx shadcn@latest add "https://21st.dev/r/<author>/<component>"` command is on each page (needs a free account to view source; 2 retrievals/day free). All are React + Tailwind: port to plain CSS + tokens. License: shown per component page — not checked for each row below.

| Component | URL | VARIA use | Fit |
|---|---|---|---|
| Stepper — with checkmarks (Origin UI) | https://21st.dev/@originui/components/stepper/with-checkmarks | Six-step journey indicator | A |
| Stepper — with titles and descriptions (Origin UI) | https://21st.dev/@originui/components/stepper/with-titles-and-descriptions | Getting started / onboarding | A |
| Stepper — vertical (Origin UI) | https://21st.dev/@originui/components/stepper/vertical | Rail-style progress on mobile | A |
| Onboarding dialog (Origin UI) | https://21st.dev/@originui/components/dialog/onboardin-dialog | First-run instructor welcome (URL spelling is the site's) | A |
| Onboarding checklist | https://21st.dev/@chowlol202/components/onboarding-checklist | "Your first variant set" checklist | A |
| Tour popover | https://21st.dev/@ruixen.ui/components/tour-popover | Optional guided tour of the report | B |
| Progress tracker | https://21st.dev/@flohoeller/components/progress-tracker | Multi-stage run progress | A |
| Staged progress bar | https://21st.dev/@dhxwhy/components/staged-progress-bar | Generate → judge → check stages | A |
| Empty (shadcn) | https://21st.dev/@shadcn/components/empty | Empty states (no assignment yet, no runs) | A |
| Empty state — no results | https://21st.dev/@sudharshanpanidev/components/empty-state/no-results-empty-state | Search/filter with no matches | A |
| Dropzone (Hayden Bleasel) | https://21st.dev/@haydenbleasel/components/dropzone | Step 1: load the assignment | A |
| File input (Origin UI) | https://21st.dev/@originui/components/input/file-input | Accessible file picker fallback | A |
| Files table upload | https://21st.dev/@anubra266/components/file-upload-1/files-table-upload | Upload assignment + rubric + model answer together | B |
| Command palette | https://21st.dev/@sarmaasis/components/command-palette | Power-user jump between steps and pages | B |
| Number Flow | https://21st.dev/@educalvolpz/components/number-flow | Animated numbers (alternative to CountUp) | B |
| Spotlight Card | https://21st.dev/@jahed/components/spotlight-card | Same idea as React Bits Spotlight Card | B (duplicate) |

## 5. 21st.dev — glass components (from `/community/components/s/glass`, 16 listed)

Glass Stepper https://21st.dev/@deepraj21/components/glass-stepper · Glass Toolbar https://21st.dev/@deepraj21/components/glass-toolbar · Glass Dock https://21st.dev/@deepraj21/components/glass-dock · Glass Toast https://21st.dev/@deepraj21/components/glass-toast · Glass Notification https://21st.dev/@deepraj21/components/glass-notification · Glass Input https://21st.dev/@deepraj21/components/glass-input · Glass Select https://21st.dev/@deepraj21/components/glass-select · Glass Card https://21st.dev/@educalvolpz/components/glass-card · Liquid Glass Button https://21st.dev/@aakashmehra/components/liquid-glass-button · Distorted Glass (cult-ui) https://21st.dev/@cult-ui/components/distorted-glass · Input Group Glass https://21st.dev/@ai2/components/input-group-glass · Liquid Glass Accordion https://21st.dev/@obaidqatan/components/liquid-glass-accordion · Glassmorphism Trust Hero https://21st.dev/@jahed/components/glassmorphism-trust-hero

VARIA reading: Glass Toolbar and Glass Toast are the only plausible control-layer uses (floating toolbar over the report; transient toasts). Glass inputs, selects and accordions put glass in the content layer, which Apple's HIG advises against and which hurts form legibility: **C**.

## 6. 21st.dev — categories worth browsing

`https://21st.dev/community/components/s/<slug>` with slug: `steps`, `stepper`, `onboarding`, `empty-state`, `upload-download`, `table`, `progress`, `toast`, `tooltip`, `tabs`, `sidebar`, `notification`, `data-visualization`, `ai-chat`, `timeline`. Home-page category counts (2026-12-01): Hero sections 1.4K, Shaders 690, Backgrounds 562, Buttons 1.8K, AI chats 463, Cards & grids 1.4K, Navigation 568, Sign ins & widgets 96.
