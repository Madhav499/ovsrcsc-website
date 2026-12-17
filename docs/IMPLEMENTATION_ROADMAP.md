# Implementation roadmap and status

| Phase | Scope | Status |
|---|---|---|
| 1 Audit | Repository, CMS, data, design system, defects | ✅ `PROJECT_AUDIT.md`, `CMS_AUDIT.md` |
| 2 Homepage | Editorial events showcase, new order, CTAs, Science Lab teaser, navigation | ✅ |
| 3 Science Lab | Visual system, landing, discovery, experiment pages, 4 benches (2 new) | ✅ |
| 4 CMS | Event fields + fixes, featured logic, album link, cover picker, experiments admin, subjects, permissions, translation | ✅ |
| 5 QA | Unit tests, typecheck, lint, build, E2E admin/public, 100-cell responsive matrix, axe, Lighthouse, baseline comparison | ✅ (see `INDEPENDENT_AUDIT_REPORT.md`) |

## Before deploying (needs the institution / owner)

1. Review and merge `feature/institutional-platform` (nothing has been pushed or deployed).
2. Deploy — `vercel-build` applies the additive migration automatically.
3. In Admin → Events, publish real events with linked photo albums and feature one.
4. Run `npm run experiments:seed` against production (creates **drafts**), review the texts in
   Admin → Science Lab, add real photographs of the apparatus, then publish.
5. Configure Google Cloud Translation (`GOOGLE_TRANSLATE_*`) and run Translations → translate all,
   so gu/hi versions of events and experiments are generated (until then English is shown with a
   "not yet translated" notice).

## Next candidates (not started)

- More benches: lenses (thin-lens equation), Moon phases, inclined plane — each needs a checked model and tests.
- Gallery image sizes: the film strip requests 3840 px renditions; a tighter `sizes` would cut bytes.
- Remaining admin pages without an explicit permission gate render the error boundary instead of 404
  (services still enforce permissions, so this is cosmetic).
- Commit the Playwright E2E and responsive scripts as a project test suite (currently kept outside
  the repo to avoid adding dependencies).
