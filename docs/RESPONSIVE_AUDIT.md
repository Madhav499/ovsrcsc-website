# Responsive audit

Method: Playwright (system Chrome) against the local server; for every route × width the script
measures document `scrollWidth` vs viewport and lists any un-clipped element extending past the
right edge, plus console errors and failed (≥400) requests. Screenshots were inspected by eye at
320, 390 and 1440 px (homepage, showcase, lab landing, experiment page, benches).

## Matrix (2026-12-18)

Widths: 320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1600.
Routes: `/en`, `/en/experiments`, `/en/experiments/ohms-law`, `/en/experiments/zero-shadow-day`,
`/en/events`, `/en/events/<event>`, `/en/gallery`, `/en/visit`, `/gu`, `/hi/experiments/simple-pendulum`.

Result: **100 / 100 combinations** — no horizontal overflow, no console errors, no failed requests.

## Issues found visually and fixed

| Width | Issue | Fix |
|---|---|---|
| all | Subject glyph (missing-photo fallback) rendered as an empty frame | `cn()` does not merge Tailwind classes, so `relative` overrode `absolute inset-0`; root class fixed |
| 1440 | A single showcase item left the right half empty | "solo" spread layout (image 7 / text 5) |
| 320 | Lab stats labels ran together ("EXPERIMENTS SUBJECTS") | column gap |
| 320 | Ohm bench SVG labels too small | larger SVG text |

## Mobile behaviour by design

- Showcase stacks: lead full width, other stories as thumbnail-left rows.
- Experiment contents become a `<details>` "On this page" control; no horizontal scrollers.
- All bench controls are native range inputs or ≥44 px buttons; nothing depends on hover;
  animations stop off-screen and under `prefers-reduced-motion`.
- Lab chips and buttons have a 44 px minimum target.

## Known, not changed

- The pre-existing homepage hero keeps `min-height: 100svh`; on phones the area below the award
  line is empty dark space before the scroll cue (unchanged from `main`).
- Showcase compact rows can wrap the "·" separator onto the end of a line at 320–390 px (cosmetic).
