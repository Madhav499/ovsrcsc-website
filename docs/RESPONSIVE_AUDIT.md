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

---

## Full responsive pass (2026-12-18, second round)

### Route inventory (from the repository)

Public, per locale (`en`, `gu`, `hi`): `/`, `/[...path]` CMS pages (23 published: about ×5,
activities ×5, projects ×9, infrastructure, publications, testimonials, future-plans), `/blog`,
`/blog/[slug]`, `/events`, `/events/[slug]`, `/notices`, `/notices/[slug]`, `/gallery`,
`/gallery/[slug]` (`?view=index`, `?photo=`), `/experiments`, `/experiments/[slug]`, `/visit`,
`/contact`, `/enquiries`, `/downloads`, `/search`, `/forgot-password`, `/reset-password`, 404.
Admin: `/admin/login`, `/admin/change-password`, and 17 protected pages.

### Method

- 45 routes × 12 viewports (320×740 … 1920×1080) = **540 loads** on a production build, with a
  checker for page overflow, elements escaping the viewport, clipped text, headings wider than the
  screen, touch targets < 44 px on touch widths, h1 under the fixed header, images downloaded > 2.6×
  their display size, console errors and status codes; first-screen screenshots of every load
  reviewed on contact sheets; full-length captures of key pages at 390/768/1024.
- Temporary local fixtures (a past event with album, an upcoming event with registration, a pinned
  notice with long titles) exercised event/notice layouts; removed afterwards.
- Admin: 13 pages + the event editor + the mobile admin drawer at 390/768/1280 (temporary local
  super-admin, removed afterwards).

### Results

| Check | Baseline | After |
|---|---|---|
| Page horizontal overflow | 0 | 0 |
| Elements escaping the viewport | 6 (astronomy diagram note) | 0 |
| Clipped text / over-wide headings / h1 under header | 0 / 0 / 0 | 0 / 0 / 0 |
| Images downloaded far larger than shown | 14 | 0 |
| Non-200 routes | 0 | 0 |
| Admin overflow (13 pages × 3 widths) | 0 | 0 |

### Fixed

| Area | Problem | Fix |
|---|---|---|
| Homepage 1024–1279 | Identity column 4/12 → heading in 3 lines, CTAs below the fold | 5/12 + 7/12 at `lg`, 4/8 from `xl`; gentler heading clamp |
| Photo reel, phones | Large frame ≈1.1:1 cropped landscape photos | ≈4:3 frame on phones |
| Photo reel, touch | Segments 20–26 px wide | 44 px tall on coarse pointers (WCAG 2.5.8 spacing already met) |
| Photo reel, drag | A drag leaving the stage was cancelled | Pointer captured once a drag starts (clicks still reach the link) |
| Visit 1024–1279 | Essentials card squeezed to one word per line, emails broken mid-word | Single column at `lg`, `overflow-wrap:anywhere` |
| Experiment page, phones | Breadcrumb in 3 lines; empty decorative panel (~250 px) without a photo | Current crumb hidden on phones (h1 names it); panel only on `lg` |
| Lab contents on touch | 36 px links | 44 px |
| Enquiries | Step cards dark text on dark fill (pre-existing contrast defect) | Raised paper surface, brass-ink numbers |
| Event card without photo | Empty charcoal box on phones | Hidden on phones; mineral panel with month on tablet/desktop |
| Kepler diagram (astronomy) | SVG note wider than the drawing on phones | Two-line note |
| Contact/footer phone & email links | 25–28 px tall | 44 px |
| Standalone arrow links (`.mx-link`) | 28–31 px | 44 px tap area on touch (underline unchanged) |
| Mobile menu language choices | 34 px | 44 px |
| Desktop mega-menu | Hover opened it and the click that followed closed it | A click within 0.5 s of hover-open keeps it open |
| Images | `sizes="(max-width: 1024px) 100vw"` in 9 components fetched full-width images at exactly 1024 px; film strip `sizes="60vw"` | `1023px` boundary; film strip 28/45/72vw |
| Admin user list | Mojibake (`â€”`, `â€¦`, `âœ“`) | Repaired |
| Hydration on slow connections | React #418 (whole page re-rendered) under server load | Homepage sections and the footer are their own Suspense boundaries; the language switcher no longer needs `useSearchParams`/Suspense (see below) |

### Verified behaviour

- Mobile menu (`en` 320, `gu` 360, `hi` 390, 768, 1024): opens, focus moves in, no overflow or
  clipped labels in any script, all controls ≥ 40 px, en/gu/hi switch keeps the page, Escape closes
  and returns focus, a link navigates and closes it, the page heading clears the fixed header —
  **52/52**. Desktop mega-menu opens on click.
- Photo reel: 5 s autoplay timing suite **20/20**; interaction suite **20/20**.
- axe-core WCAG A/AA at 390 and 1280 on 18 routes: 0 violations except the documented decorative
  film-strip edge print in the gallery.

### Remaining

- **Hydration race:** under heavy concurrent load (5–8 browsers against a local server) React
  could start hydrating while the page's streamed data was still arriving; the client tree then
  mismatched at varying places (instrumented React build: document still `loading`). After the
  boundaries: 0 of 70 stressed loads with integrity checks, 2 of 540 in the audit run (one of those
  also logged a `parentNode` TypeError from the streaming script). React recovers and the page
  stays usable. Not reproducible on single loads. Likely an upstream Next.js 15.5 / React 19
  streaming issue; worth re-checking after a Next.js upgrade.
- Lab breadcrumb at 320 px uses two short lines.
- Card titles whose link covers the whole card are reported as "small targets" by the checker
  (false positives).
