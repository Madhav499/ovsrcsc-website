# Project audit — OVSRCSC / Lok Vigyan Kendra website

Audited 2026-12-18 on `main` @ `e55ff51` (clean tree), before the institutional-platform work on
branch `feature/institutional-platform`.

## Verified stack

| Item | Found |
|---|---|
| Framework | Next.js 15.5.28 (App Router), React 19.2.0, TypeScript 5.9.3 |
| Data | Prisma 6.19.3 + PostgreSQL (local: Docker `ovsrcsc-postgres`, port 55432) |
| Auth | Own session system (argon2id hashes, hashed session tokens, CSRF same-origin check, rate limits) |
| Media | `/media/[...key]` route; local `storage/` or Vercel Blob (`MEDIA_*` env) |
| Translation | Google Cloud Translation v3, English-only editing, `TranslationState` bookkeeping |
| Tests | Vitest (unit), ESLint, `tsc --noEmit`; no committed E2E suite |
| Deploy | Vercel; `vercel-build` runs `prisma migrate deploy` via `scripts/vercel-migrate.mjs` |

## Institution identity (correction to the brief)

The codebase, CMS and design system consistently name the institution **Shri O. V. Sheth Regional
Community Science Center (OVSRCSC), Rajkot**, familiar name **Lok Vigyan Kendra**. The brief's
expansion "Om Vishwanath Science Research Centre" appears nowhere in the project and was **not used**.

## Content in the local database (development copy)

| Content | Count |
|---|---|
| CMS pages | 23 published (English only; gu/hi fall back) |
| Blog posts | 10 published |
| Gallery albums | 1 published ("Photo highlights", 21 photographs) |
| **Events** | **0** — the events calendar had never been populated locally |
| Media assets | 113 |

Production data was not accessed (no credentials, and none needed).

## Defects found before any change

| # | Severity | Defect |
|---|---|---|
| 1 | **Critical** | Admin event create/update passed `isPinned` and `updatedById` (not in the schema) through an `as any` cast — Prisma rejects unknown fields, so **events could not be saved**. |
| 2 | High | Event cover (`coverKey`) was accepted by the form but silently dropped by the service. |
| 3 | High | Editing an event could never clear end date, venue, deadline or capacity (`input ?? existing`). |
| 4 | High | Public event registration had **no server-side checks**: draft, archived, past, closed or full events accepted registrations from a crafted request; no rate limit. |
| 5 | Medium | Registration audit entries used `actorId: 'system'` (FK to User) — every write failed silently. |
| 6 | Medium | Section-scoped staff saw every event in the admin list (`where: {}`). |
| 7 | Medium | Emptying a number field in the admin stored `0` (e.g. capacity 0 = event full). |
| 8 | Low | Translation preview regex `/s+/` removed the letter "s" instead of whitespace. |
| 9 | Low | Duplicate audit-log writes for every event save. |
| 10 | Low | Dead, type-broken `src/server/actions/events.ts` (unused since the initial commit). |
| 11 | Low | Logo link and language switcher accessible names did not contain their visible text (WCAG 2.5.3). |
| 12 | Low | Event detail `<dl>` contained non-`dt/dd` children (invalid list structure). |

All twelve are fixed on the feature branch (see `INDEPENDENT_AUDIT_REPORT.md`).

## What works and was reused

- MERIDIAN design system (`design-system/ovsrcsc-meridian/MASTER.md`): palette, type, surfaces.
- Gallery album manager: multi-photo upload, captions, alt text, cover selection — reused as the
  event photo workflow instead of building a second uploader.
- Translation pipeline (`scheduleTranslation`) — extended to experiments and event summaries.
- Pendulum and zero-shadow simulations (physically computed) — reused as lab benches.
- Role/permission matrix and section scoping.

## Risks

- Production translation credentials: not present in any local environment, so gu/hi machine
  translations of new content could not be exercised end to end (the fallback path was verified).
- The production database has not been inspected; the migration is additive and idempotent.
