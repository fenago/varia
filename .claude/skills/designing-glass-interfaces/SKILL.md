---
name: designing-glass-interfaces
description: "Designs and reviews glass-style interfaces (glassmorphism and Apple's 2025 Liquid Glass language: translucency, backdrop blur, vibrancy, layering, specular highlights, depth and motion) for the web, deciding when glass helps and when it hurts legibility, and specifying contrast fallbacks, prefers-reduced-transparency, prefers-reduced-motion and dark/light behaviour inside VARIA's Industry design system. Use when someone asks for a glass, frosted, translucent or Liquid Glass look, a floating toolbar, sheet or overlay, motion polish, or a review of whether an effect is readable."
---

# Designing glass interfaces

## What Apple actually says (HIG "Materials", updated 2025-09-09; verify on developer.apple.com, it changes)

Source: https://developer.apple.com/design/human-interface-guidelines/materials (accessed 2026-12-01). Related: WWDC25 "Meet Liquid Glass" (session 219) and "Get to know the new design system" (356).

- Liquid Glass is a **functional layer for controls and navigation** (tab bars, sidebars, toolbars) that floats **above** content. **Don't use it in the content layer**; use standard materials there. Exception: transient controls (sliders, toggles) may take on glass while being manipulated.
- **Use it sparingly.** Overusing it across custom controls distracts from content; limit it to the most important functional elements.
- Two variants: **regular** (blurs and adjusts luminosity for legibility; use for text-heavy components such as alerts, sidebars, popovers) and **clear** (highly translucent; only over visually rich media). Over bright content behind clear glass, consider a **dark dimming layer of about 35% opacity**.
- Standard materials (ultraThin, thin, regular, thick) separate content; **thicker = more opaque = better contrast** for text and fine detail; thinner keeps context visible.
- Put **vibrant/high-contrast foreground colours** on materials; avoid low-contrast label levels on thin materials. Pick materials by meaning, not by the colour they happen to produce, because system settings (Reduce Transparency, Increase Contrast) change them.

## Web translation

| Apple concept | CSS |
|---|---|
| Material / frosted | `background: color-mix(in srgb, var(--color-card) 72%, transparent); backdrop-filter: blur(16px) saturate(140%); -webkit-backdrop-filter: …` |
| Regular vs clear | Raise or lower the tint percentage (≈ 70–85% regular, ≈ 20–40% clear) and blur radius |
| Edge / specular highlight | `box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 45%, transparent), var(--shadow-md)`; a 1px hairline border from `--color-divider` |
| Lensing / refraction | SVG `feDisplacementMap` filter (Chromium) or WebGL; ReactBits Glass Surface does both (see `sourcing-components-21st-and-reactbits`) |
| Scroll edge effect | A gradient mask or progressive blur at the bar's edge (ReactBits Gradual Blur) |

## When glass helps vs hurts

- **Helps:** a toolbar or sheet floating over scrolling content (keeps place); overlays on rich media; a single hero object where depth signals "this is the control layer".
- **Hurts:** body text, tables, rubrics, integrity reports, numbers, forms, anything an instructor must read accurately; stacked glass on glass; busy backgrounds behind small text; long-lived panels where the background keeps changing contrast.
- For VARIA's screens (rubrics, reports, grading) the default answer is **no glass in the content layer**. Candidates: the mobile top bar/drawer, the Agents tab composer, floating "Show options" popovers, the voice overlay, modal scrims.

## Fitting VARIA's Industry system (`src/ui/styles/tokens.css`, never edited)

Square corners (radius tokens are 2–7px; "nothing rounded" in `designing-instructor-ux`), steel accent ramp, Barlow / Barlow Condensed, blueprint corner marks via `<Blueprint>`, light and `data-theme="dark"` themes. So: rectangular glass panes with blueprint corners, tint from `--color-card` / `--color-rail` tokens, accent only on the focus ring and active state, no pill-shaped capsules or bubbly radii from Apple's iOS look. Every value is a `var(--*)`.

## Required fallbacks (all of them, every time)

```css
.glass { background: color-mix(in srgb, var(--color-card) 78%, transparent);
         backdrop-filter: blur(16px) saturate(140%); -webkit-backdrop-filter: blur(16px) saturate(140%); }
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: var(--color-card); } }
@media (prefers-reduced-transparency: reduce) { .glass { background: var(--color-card); backdrop-filter: none; } }
@media (prefers-contrast: more) { .glass { background: var(--color-card); border-color: var(--color-text); } }
@media (prefers-reduced-motion: reduce) { .glass, .glass * { transition: none; animation: none; } }
```

- `prefers-reduced-transparency` is **not supported in Safari or Firefox** (MDN, accessed 2026-12-01: Chrome/Edge 118+ only). So the default tint must already be legible; the media query is a bonus, not the safety net.
- Contrast: measure text over the **worst-case** background behind the glass (lightest and darkest content that can scroll under it), in both themes, at 4.5:1 for body text. Accessibility sign-off is Simone's: HANDOFF ux-accessibility-designer.
- Motion: entrances ≤ 250ms, ease-out; no parallax or continuous shimmer on reading surfaces; every animated effect checks `reduceMotion()` as `src/agents/ui/fx.tsx` already does.
- Performance: `backdrop-filter` and WebGL cost GPU on low-end Chromebooks and phones; cap the number of simultaneous glass layers (≤ 2 on screen) and test at 360px.

## Review checklist

- [ ] Glass only on the control/navigation layer, never on rubric, report or grading content
- [ ] Legible with the effect removed (fallback first)
- [ ] Contrast measured on worst-case backdrop in light and dark
- [ ] Reduced motion, reduced transparency, increased contrast handled
- [ ] Square corners, tokens only, blueprint corners where the object is a card
- [ ] One glass layer per stack; ≤ 2 on screen

## Output

The surface and layer, the variant (regular/clear) and why, exact CSS with tokens, fallbacks, contrast results or "not measured — measure with a contrast tool", and handoffs.
