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

## Revision — photograph-led opening (2026-12-18)

Direction: 70% institutional identity, 30% design expression. The full-screen dark hero with the
3D atom is gone; nothing pushes the centre's photographs below the fold any more.

**Audit of the previous opening.** `home-hero.tsx` was a `min-h-[100svh]` dark block (3D atom,
scroll-linked starfield); the first real photograph appeared only in section 01
(`home-showcase.tsx`), below the fold. No carousel existed; the gallery's WebGL film strip is
scroll-driven and too heavy to reuse. Events and albums are linked through `Event.albumId`; album
photos open in the gallery viewer through `/gallery/<album>?photo=<mediaId>`.

**Opening (`home-opening.tsx`).** Left: eyebrow, *Lok Vigyan Kendra, Rajkot* with the full
institutional name, the verified one-paragraph description, Plan your visit / Discover experiments,
the NCSTC 2008 award. Right: the photo reel. On phones the order is identity → photographs →
calls to action, so a photograph is in the first viewport at every width from 320 px.

**Photo reel (`photo-reel.tsx`, data `server/public/reel.ts`).**
- Source: published events (featured first, then the latest that have started: cover + album
  photos) and published albums not linked to an event. Drafts, archived records, private or archived
  media and non-image files never appear. Camera photographs come before graphics (PNG slides,
  posters) within an activity; otherwise the editor's order. Activities are interleaved and capped
  at max(3, ⌈12 ÷ activities⌉) photos each, so the reel shows variety.
- Composition: one large frame and three stepped preview frames of different proportions; frames
  never change size, photographs travel through them horizontally (transforms only — CLS 0) in a
  short cascade. Each photo shows its number, category · date (or "Photo archive"), title, its own
  caption or the activity summary, and a link to the event or to that photo in the gallery.
  "Upcoming"/"On now"/"Featured" badges only when true.
- Navigation (revised 2026-12-18): autoplay every **5 s**, looping forever, with a progress bar; previous/next; a segment per photo (direct
  selection); tapping a preview; ArrowLeft/Right; touch swipe and mouse drag (48 px); loops both
  ways. Every change (automatic or manual) restarts the 5 s countdown from the photo now shown.
  Pauses only while a mouse pointer is over it, while it is pressed or dragged, while it has keyboard
  focus, when off-screen or the tab is hidden, or after Pause; resumes as soon as those end. Reduced motion:
  no autoplay and no movement (Play still offered). WAI carousel roles; changes announced only when
  the visitor caused them.
- Empty state: the centre's own façade photograph with its caption.

**Homepage order now:** opening (identity + reel) → who we are → at a glance (history, verified
figures) → laboratories → Science Lab → programmes → upcoming events (when any) → previous
activities → journal → notices → visit. Removed: the 3D-atom hero, the cinematic night-journey
section and the separate gallery strip (the reel and previous-activities section cover them).
Page length at 1440 px: 20,035 → 15,984 px.
