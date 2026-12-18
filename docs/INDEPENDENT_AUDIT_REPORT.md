# Independent audit report

Date: 2026-12-18 · Branch `feature/institutional-platform` · Environment: local (Windows, Node 26,
PostgreSQL 16 in Docker, system Chrome). **Nothing was deployed; production was not tested.**

Approach: every claim below was checked by running code — an automated Playwright run that drives
the real admin UI and public site (45 checks), a 100-cell responsive matrix, axe-core, Lighthouse,
unit tests and a production build. Features with only a visual representation were not credited.

## Results by requirement

| # | Requirement | Test performed | Actual result | Severity of issues found | Status |
|---|---|---|---|---|---|
| 1 | Homepage retrieves real published events | Created events through the admin UI, loaded `/en`, read the showcase DOM | Lead and recent items are the CMS records; drafts absent; album photo counts real | — | ✅ |
| 2 | Featured-event management through the admin | Featured event A, then B, then none; counted lead badges in the admin list | Lead follows the flag; exactly one featured; with none, the latest past event leads | — | ✅ |
| 3 | New events appear without code changes | Published new events, reloaded homepage | Appear immediately (pages render per request, paths also revalidated) | — | ✅ |
| 4 | Experiments is a separate immersive experience | Visual review at 320/390/1440; lab CSS scoped to the route | Distinct dark lab system, own sub-navigation, breadcrumbs, return route; same institutional header/footer | — | ✅ |
| 5 | Interactive experiments functional and accurate | Unit tests (exact Snell/critical angle/Fresnel values); E2E drove sliders and buttons | Water→air at 60° shows total internal reflection; 12 V / 10 Ω gives 1.20 A and the ¼ W warning; pendulum and noon-Sun models reviewed | One author-side error caught: my first draft materials list paired a 47 Ω ¼ W resistor with 6 V (0.77 W, would overheat) — corrected to 220 Ω/470 Ω/1 kΩ | ✅ |
| 6 | Every public page works at required widths | 10 routes × 10 widths: overflow, console errors, failed requests; screenshots reviewed | 100/100 clean; four visual defects found and fixed (see `RESPONSIVE_AUDIT.md`) | Medium (empty fallback frame) → fixed | ✅ |
| 7 | Admin authentication/authorization intact | Signed in as super admin, events manager (no publish right) and contributor; anonymous access | Anonymous → login redirect; manager cannot feature, cannot open Science Lab admin (404); contributor cannot publish experiments and has no event editor | Low: contributor opening `/admin/events` hit an error boundary → now 404 | ✅ |
| 8 | Gujarati and Hindi supported | `/gu`, `/hi` pages, `lang` attributes, untranslated experiment in gu | `lang="gu-IN"/"hi-IN"`; 119 new UI strings hand-written in gu/hi; untranslated CMS text falls back to English with a notice | High (new, fixed): that notice was unreadable on the dark lab (1.05:1) | ✅ |
| 9 | Broken links, missing images, console/database errors | Matrix + E2E + DB file check | 0 console errors, 0 failed requests; 21/21 gallery files served; one broken in-page anchor (`#pendulum-lab` on the homepage) found and repointed | Medium → fixed | ✅ |
| 10 | Production build succeeds | `npm run build` (three times during QA) | Succeeds; lab pages 118–121 kB first-load JS | — | ✅ |
| 11 | Performance regressions | Lighthouse 12.6.1 on production builds of `main` and this branch, 2 runs each | Homepage desktop 94–97 vs 96; mobile 77–80 vs 78–83; CLS 0 both; mobile LCP +0.3–0.6 s, +119 KiB (event photographs in the new showcase). Lab: desktop 99, mobile 73–81 | Low: mobile LCP slightly higher; no significant code regression | ⚠️ acceptable |
| 12 | Database changes safe and documented | `migrate deploy`, `migrate status`, `migrate diff` DB↔schema | Additive only; idempotent seed rows; no drift | — | ✅ |

## Defects fixed during the audit (pre-existing unless marked new)

| Severity | Defect | Fix |
|---|---|---|
| Critical | Events could not be saved (unknown Prisma fields via `as any`) | Service rewritten; typed, no casts |
| High | Registration accepted for draft/archived/past/closed/full events; no rate limit | Server-side checks in a serializable transaction; 8/hour per IP hash |
| High | Event cover silently discarded; optional fields could not be cleared | Saved; fields taken as submitted |
| High (new) | Lab "not translated" notice unreadable | Notice placed on a light surface |
| Medium | Registration audit writes always failed (`actorId: 'system'`) | `actorId: null` |
| Medium | Section-scoped staff saw all events | List filtered by assigned sections |
| Medium | Emptied number fields saved as 0 | Empty stays empty |
| Medium (new) | Missing-photo glyph rendered empty | Class conflict fixed |
| Low | Logo / language switcher names did not contain visible text (WCAG 2.5.3) | Names start with the visible text |
| Low | Invalid `<dl>` on event pages | `dt`/`dd` are direct children |
| Low | Translation preview stripped the letter "s" | Regex fixed |

## Measurements

- Unit tests: **51 passed** (9 files; new: optics, translation line fields).
- `tsc --noEmit`: 0 errors. ESLint: 0 errors, 1 pre-existing warning (`user-manager.tsx`).
- E2E (admin + public): **45 / 45 passed**.
- axe-core WCAG 2.0/2.1 A+AA, reduced motion, 390 and 1280 px, 14 routes incl. gu/hi:
  **0 violations except the gallery film strip**, where axe counts the decorative, `aria-hidden`
  edge print ("OVSRCSC · RAJKOT 01") as visible text of the frame button (pre-existing; documented,
  not changed).
- Lighthouse (production build, simulated throttling):

| Page | Mobile perf | Desktop perf | A11y | Best practices | SEO |
|---|---|---|---|---|---|
| `/en` | 77–80 | 94–97 | 96→fixed* | 100 | 100 |
| `/en/experiments` | 81 | 99 | 100 | 100 | 100 |
| `/en/experiments/refraction-of-light` | 73 | 99 | 100 | 100 | 100 |
| event page | 86 | 99 | 93→fixed* | 100 | 100 |

\* Accessibility items behind those scores (label-in-name, `dl` structure) were fixed and confirmed
with axe afterwards; Lighthouse was not re-run for the accessibility category. The homepage
contrast item was a mid-animation false positive and does not reproduce once animations settle.

## Limitations (honest)

- No production or Vercel deployment verification was performed.
- Google Cloud Translation is not configured locally, so machine-translated gu/hi experiment and
  event text was not generated; only the English fallback path was verified.
- Local QA events/accounts were created for testing and then deleted; the local database still has
  the four starter experiments **published** (seeded with `--publish` for testing).
- Real event content and experiment photographs must come from the institution.
- Lighthouse mobile scores vary ±5 between runs on this machine.

## Addendum — photograph-led opening (2026-12-18)

| Check | Result |
|---|---|
| Photographs in the first viewport | Yes at 320–1440 px (reel top 120 px at 1440; photo centre 499 px at 390×844) |
| Reel interaction test (Playwright, 20 checks) | **20/20**: autoplay ~7 s; hover, focus and Pause stop it; prev/next; loop both ways; hand-picked photo held; ArrowLeft/Right; mouse drag; touch swipe (CDP touch events); links open the right event / gallery photo; 44 px controls; reduced motion = no autoplay with Play offered |
| Layout shift while photos change | 0.0000 (first version measured 0.027 from resizing frames — redesigned to transform-only) |
| Event data | With temporary local events: featured event leads with its real category, date and summary; draft never shown; variety cap applied. Temporary records deleted. |
| Responsive matrix | 6 routes × 9 widths (320–1440): 54/54 no overflow, no console errors, no failed requests |
| axe WCAG A/AA | `/en`, `/gu`, `/hi` at 390 and 1280: 0 violations |
| Lighthouse `/en` (2 runs) | Desktop 99/99 (was 94–97), mobile 81–83 (was 77–80), TBT 10–30 ms mobile (was 220–280), CLS 0; LCP element is the first activity photograph (mobile 4.4–4.8 s, desktop 1.0 s) |
| Build / tests | Production build OK; 51 unit tests; typecheck and lint clean (1 old warning) |
