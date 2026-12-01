---
name: sourcing-components-21st-and-reactbits
description: "Finds, vets and adapts UI components from 21st.dev (community React + Tailwind components in the shadcn registry format, with a CLI and an MCP server) and React Bits (reactbits.dev: animated React components in JS/TS and CSS/Tailwind flavours) for VARIA, using a curated catalog of components that fit VARIA's Industry design system, with install commands, dependencies, licensing and a port-to-tokens checklist. Use when someone wants a ready-made component, an animation or effect, a glass element, a stepper, an empty state, an upload zone, or asks 'is there a 21st.dev or React Bits component for this'."
---

# Sourcing components from 21st.dev and React Bits

Catalog with names, URLs, install commands and VARIA fit: [references/catalog.md](references/catalog.md). It was compiled from the live sites on **2026-12-01**; both sites change weekly (authors rename handles, components move). **Verify on the site before recommending.** In Claude Code, open the URL (WebFetch) first; in the VARIA web app you have no tools, so cite the catalog and write "verify on the site".

## The two libraries in one paragraph each

**21st.dev** (21st Labs Inc.): a marketplace of 12,000+ community React + TypeScript components styled with **Tailwind CSS on shadcn/ui conventions**, published in the shadcn registry format. Install per component with the shadcn CLI (`npx shadcn@latest add "https://21st.dev/r/<author>/<component>"`, the exact command is on each component page), the 21st CLI (`npm i -g @21st-dev/cli`, `21st login`, `21st search "…"`, `21st add <author>/<component>`), or the **21st MCP** (formerly "Magic MCP"; `https://21st.dev/api/mcp` with an `x-api-key` header; Claude Code plugin: `/plugin marketplace add 21st-dev/claude-code-plugin` then `/plugin install 21st@21st`; the old `@21st-dev/magic` package still forwards). Free accounts: search is free, **2 component-code retrievals a day**; paid plans from US$6/month billed yearly (21st.dev/mcp and home page, 2026-12-01). License is **per component** (many show "MIT License" on the page); check each one.

**React Bits** (reactbits.dev, by David Haz): ~220 free animated components in five categories — Text Animations, Animations, Components, Micro, Backgrounds — each in **four flavours: JS-CSS, JS-TW, TS-CSS, TS-TW**. Install with `npx shadcn@latest add https://reactbits.dev/r/<Component>-<LANG>-<STYLE>` (e.g. `SpotlightCard-TS-CSS`) or `npx jsrepo@latest add …`, or copy the source. No runtime package; dependencies vary per component (**gsap, motion, three, ogl**). License: **MIT + Commons Clause** — use in any app, but don't sell or redistribute the components themselves. A paid React Bits Pro (from US$79/year) adds blocks, app UI, templates and agent skills. Machine index: `https://reactbits.dev/llms.txt`; MCP setup at `/get-started/mcp`.

## VARIA fit rules (decide before installing anything)

1. **VARIA has no Tailwind and no shadcn setup** (`package.json`; plain CSS with tokens in `src/ui/styles/tokens.css`). So:
   - React Bits → choose the **TS-CSS** flavour, then replace colours, fonts, radii and shadows with `var(--*)` tokens.
   - 21st.dev → treat as **reference designs**: port the markup and behaviour to plain CSS with tokens, as `src/agents/ui/fx.tsx` did for React Bits effects. Adding Tailwind or shadcn is an architecture decision: HANDOFF solutions-architect.
2. **No new heavy dependency without a reason.** three/ogl/WebGL backgrounds add weight and GPU cost on student phones and Chromebooks. Prefer dependency-free ports.
3. **Industry look wins:** square corners (set radius props to 0 or token), steel accent, Barlow, blueprint corners via `<Blueprint>`. Reject anything whose value is a rounded, neon or playful style.
4. **Motion is opt-out:** every effect must check `prefers-reduced-motion` (use `reduceMotion()` from `src/agents/ui/fx.tsx`).
5. **Content screens stay calm:** no cursor effects, particle or shader backgrounds on rubric, report, grading or student task pages. Effects belong to the Home hero, the Agents tab and celebratory moments.
6. **Accessibility:** keyboard, focus-visible, labels and contrast are re-checked after porting (HANDOFF ux-accessibility-designer for sign-off).
7. **Never edit `tokens.css`.** Touching `src/ui/**` is for whoever owns the change; recommend, don't commit.

## Process

1. Name the user task and screen (and the step of the six-step journey, if any).
2. Search the catalog; if nothing fits, search the sites (`21st search "…"`, reactbits.dev/llms.txt).
3. For each candidate, record: URL, flavour, dependencies, license, a11y risks, motion, effort to port.
4. Pick one; write the port plan (props to keep, styles to replace with tokens, reduced-motion path).
5. State what you could not verify.

## Output template

```
**Need:** [task, screen]   **Pick:** [Component] — [URL] (verified on site: yes/no, date)
**Install:** [command or "port by hand"]   **Flavour:** TS-CSS   **Deps:** ..   **License:** ..
**Port plan:** tokens replaced, radius 0, Blueprint corners, reduced-motion path
**A11y checks:** keyboard, focus, contrast, labels → HANDOFF ux-accessibility-designer
**Rejected:** [component — why]
```
