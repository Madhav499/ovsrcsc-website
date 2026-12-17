# Redesign plan (as implemented)

## Principle

Make people want to **visit** Lok Vigyan Kendra: show what is happening there, what can be
experienced, and how to come. Keep the approved MERIDIAN identity (mineral blue, Instrument Serif,
Manrope, IBM Plex Mono, Noto Gujarati/Devanagari); no green, no generic SaaS patterns.

## Homepage — new order

| # | Section | Source |
|---|---|---|
| — | Hero: CTAs now **Plan your visit**, **Discover experiments**, *Explore the centre* | unchanged composition |
| 01 | **Events & activities** — editorial showcase (lead + 2 side stories + 2 compact) | CMS events + albums |
| 02 | Who we are | existing |
| 03 | At a glance (verified figures, milestones) | existing |
| 04 | Five laboratories | existing |
| 05 | **Science Lab teaser** (dark instrument panel, 3 experiments) — hidden when none published | CMS experiments |
| 06 | Programmes | CMS |
| 07 | Upcoming events — only when real upcoming events exist | CMS |
| 08 | Beyond the classroom (astronomy night journey) | existing |
| 09–12 | Journal, gallery, notices, visit | CMS / existing |

Removed from the homepage: the pendulum and noon-Sun benches (now in the Science Lab, and the
pendulum still on the Laboratories page). Measured with the local data at 1440 px, the page is about 1,000 px shorter (21,002 → 20,035 px) despite the new sections.

Showcase design: asymmetric 7/5 grid with a ruled divider, large photographs, mono kicker
(category · date), serif headlines, photo counts. A designed mineral "photographs to follow"
panel replaces missing images. With a single item the lead switches to an image/text spread.

## Science Lab — `/[locale]/experiments`

Its own visual system (`src/styles/meridian/lab.css`, loaded only on lab routes): deep blue-black
bench `#10171D`, instrument grid that fades out, mono technical labels, one restrained signal colour
per subject, squared chips, specimen-slip cards with a coloured top edge, and benches mounted as
light "plates" on the dark table. Same header, fonts and footer as the institution.

- **Landing**: lab sub-bar (breadcrumb + "Main website"), intro with real counts, a working
  oscilloscope tracing a Lissajous figure (selectable 1:1…3:5 ratio, pausable, static under reduced
  motion), featured experiment, search + subject filters + "interactive only" (URL-synced),
  interactive-bench collection, visit call to action, ItemList structured data.
- **Experiment page**: breadcrumb, subject/level/time, sticky contents (collapsible on phones),
  numbered sections shown only when filled, safety callout, numbered procedure, bench, related
  experiments, HowTo structured data, "not yet translated" notice when falling back to English.
- **Benches** (code-split, one chunk per bench):
  - Pendulum — integrates θ'' = −(g/L) sin θ (existing).
  - Noon Sun over Rajkot — zenith distance φ − δ (existing).
  - Refraction — Snell's law, critical angle, Fresnel reflectance, total internal reflection (new,
    unit-tested against exact values).
  - Ohm's law — I = V/R, live I–V graph for six E6 resistors, ¼ W overheating warning (new).

## Other pages touched

Event detail (category eyebrow, album photos, album-cover fallback, valid `<dl>`), event cards
(album-cover fallback), navigation (Science Lab top-level + Explore menu), sitemap, logo and
language-switcher accessible names, gallery frame labels.
