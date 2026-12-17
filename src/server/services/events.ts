import 'server-only';
import type { ContentStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors';
import { hasPermission, isSuperAdmin } from '@/lib/permissions';
import { sanitizeRichHtml } from '@/lib/sanitize';
import { slugify } from '@/lib/utils';
import { isEventCategory } from '@/lib/event-categories';
import { normalizeMediaKey } from '@/lib/media';
import type { LocaleCode } from '@/lib/constants';
import { localeToPrismaLocale } from '@/i18n';
import {
  assertCanPublish,
  assertPermission,
  assertSectionAccess,
  type Actor,
} from '@/server/auth/actor';
import { writeAuditLog } from './audit';
import { consumeRateLimit } from '@/server/auth/rate-limit';
import { scheduleTranslation } from '@/server/translation/service';
import { englishSource } from '@/server/translation/source';

export interface EventTranslationInput {
  locale: LocaleCode;
  title: string;
  summary?: string | null;
  description: string;
  location?: string | null;
}

export interface EventInput {
  slug?: string;
  sectionId: string;
  startAt: Date;
  endAt?: Date | null;
  allDay: boolean;
  location?: string | null;
  registrationEnabled: boolean;
  registrationDeadline?: Date | null;
  capacity?: number | null;
  /** Media storage key of the cover photograph (falls back to the album cover). */
  coverKey?: string | null;
  /** Homepage lead story; featuring one event un-features the others. */
  featured: boolean;
  category?: string | null;
  /** Gallery album holding the event's photographs, captions and cover. */
  albumId?: string | null;
  translations: EventTranslationInput[];
  intent: 'save' | 'publish' | 'unpublish';
}

function normalizeTranslations(input: EventTranslationInput[]): EventTranslationInput[] {
  const seen = new Set<string>();
  const result: EventTranslationInput[] = [];
  for (const translation of input) {
    if (seen.has(translation.locale)) continue;
    seen.add(translation.locale);
    if (!translation.title.trim()) continue;
    if (!translation.description.trim()) continue;
    const summary = translation.summary?.replace(/\s+/g, ' ').trim() ?? '';
    result.push({
      locale: translation.locale,
      title: translation.title.trim().slice(0, 250),
      summary: summary ? summary.slice(0, 320) : null,
      description: sanitizeRichHtml(translation.description ?? ''),
      location: translation.location?.trim() || null,
    });
  }
  return result;
}

function resolveSlug(input: string | undefined, translations: EventTranslationInput[]): string {
  const source =
    input?.trim() ||
    translations.find((translation) => translation.locale === 'en')?.title ||
    translations[0]?.title ||
    '';
  const slug = slugify(source);
  if (!slug) throw new ValidationError('Please provide a valid event address.');
  return slug;
}

function validateDates(startAt: Date, endAt?: Date | null) {
  if (!Number.isFinite(startAt.getTime())) {
    throw new ValidationError('Please provide a valid start date.');
  }
  if (endAt && !Number.isFinite(endAt.getTime())) {
    throw new ValidationError('Please provide a valid end date.');
  }
  if (endAt && endAt.getTime() < startAt.getTime()) {
    throw new ValidationError('The event cannot end before it starts.');
  }
}

function coverKeyOrThrow(value: string | null | undefined): string | null {
  const key = normalizeMediaKey(value);
  if (key === undefined) throw new ValidationError('Choose the cover photograph from the media library.');
  return key;
}

async function validateRelations(input: EventInput): Promise<{ category: string | null; albumId: string | null }> {
  const category = input.category?.trim() || null;
  if (category && !isEventCategory(category)) throw new ValidationError('Choose a valid event category.');
  const albumId = input.albumId?.trim() || null;
  if (albumId) {
    const album = await db.galleryAlbum.findUnique({ where: { id: albumId }, select: { id: true } });
    if (!album) throw new ValidationError('The selected photo album no longer exists.');
  }
  return { category, albumId };
}

function nextStatus(
  actor: Actor,
  sectionId: string,
  intent: EventInput['intent'],
  current: ContentStatus,
): ContentStatus {
  if (intent === 'publish') {
    assertCanPublish(actor, sectionId);
    return 'PUBLISHED';
  }
  if (intent === 'unpublish') {
    assertCanPublish(actor, sectionId);
    return 'DRAFT';
  }
  if (current === 'PUBLISHED' && !hasPermission(actor, 'event.publish')) {
    throw new ForbiddenError('Published events can only be edited by staff with publishing rights.');
  }
  return current;
}

/** Featuring changes the homepage, so it needs publishing rights in the section. */
function assertCanFeature(actor: Actor, sectionId: string, featured: boolean, wasFeatured: boolean) {
  if (featured !== wasFeatured) assertCanPublish(actor, sectionId);
}

export async function createEvent(actor: Actor, input: EventInput) {
  assertPermission(actor, 'event.manage');
  assertSectionAccess(actor, input.sectionId);
  const translations = englishSource(normalizeTranslations(input.translations));
  if (translations.length === 0) {
    throw new ValidationError('Add the English event title and description.');
  }
  validateDates(input.startAt, input.endAt);
  const slug = resolveSlug(input.slug, translations);
  const duplicate = await db.event.findUnique({ where: { slug }, select: { id: true } });
  if (duplicate) throw new ConflictError('An event with this address already exists.');
  const { category, albumId } = await validateRelations(input);
  const coverKey = coverKeyOrThrow(input.coverKey);

  const status: ContentStatus = input.intent === 'publish' ? 'PUBLISHED' : 'DRAFT';
  if (input.intent === 'publish') assertCanPublish(actor, input.sectionId);
  assertCanFeature(actor, input.sectionId, input.featured, false);

  const event = await db.$transaction(async (transaction) => {
    if (input.featured) {
      await transaction.event.updateMany({ where: { featured: true }, data: { featured: false } });
    }
    return transaction.event.create({
      data: {
        slug,
        sectionId: input.sectionId,
        status,
        startAt: input.startAt,
        endAt: input.endAt ?? null,
        allDay: input.allDay,
        location: input.location ?? null,
        registrationEnabled: input.registrationEnabled,
        registrationDeadline: input.registrationDeadline ?? null,
        capacity: input.capacity ?? null,
        coverKey,
        featured: input.featured,
        category,
        albumId,
        createdById: actor.id,
        translations: {
          create: translations.map((translation) => ({
            locale: localeToPrismaLocale(translation.locale),
            title: translation.title,
            summary: translation.summary ?? null,
            description: translation.description,
            location: translation.location ?? null,
          })),
        },
      },
    });
  });
  await writeAuditLog({
    actorId: actor.id,
    action: 'event.create',
    entityType: 'Event',
    entityId: event.id,
    summary: `Created event ${event.slug} (${event.status})`,
    metadata: { featured: event.featured },
  });
  await scheduleTranslation('Event', event.id);
  return event;
}

export async function updateEvent(
  actor: Actor,
  eventId: string,
  input: EventInput,
  expectedUpdatedAt?: string,
) {
  assertPermission(actor, 'event.manage');
  const existing = await db.event.findUnique({ where: { id: eventId } });
  if (!existing) throw new NotFoundError('Event not found.');
  assertSectionAccess(actor, existing.sectionId);
  if (input.sectionId !== existing.sectionId) assertSectionAccess(actor, input.sectionId);
  if (expectedUpdatedAt) {
    const expected = new Date(expectedUpdatedAt);
    if (Number.isFinite(expected.getTime()) && existing.updatedAt.getTime() !== expected.getTime()) {
      throw new ConflictError('This event was changed by someone else. Reload and try again.');
    }
  }

  const translations = englishSource(normalizeTranslations(input.translations));
  if (translations.length === 0) {
    throw new ValidationError('Add the English event title and description.');
  }
  validateDates(input.startAt, input.endAt);
  const slug = resolveSlug(input.slug || existing.slug, translations);
  if (slug !== existing.slug) {
    const duplicate = await db.event.findUnique({ where: { slug }, select: { id: true } });
    if (duplicate) throw new ConflictError('An event with this address already exists.');
  }
  const status = nextStatus(actor, input.sectionId, input.intent, existing.status);
  const { category, albumId } = await validateRelations(input);
  const coverKey = coverKeyOrThrow(input.coverKey);
  assertCanFeature(actor, input.sectionId, input.featured, existing.featured);

  await db.$transaction(async (transaction) => {
    if (input.featured && !existing.featured) {
      await transaction.event.updateMany({
        where: { featured: true, id: { not: eventId } },
        data: { featured: false },
      });
    }
    await transaction.event.update({
      where: { id: eventId },
      data: {
        slug,
        sectionId: input.sectionId,
        status,
        startAt: input.startAt,
        // Optional fields are taken as submitted, so editors can clear them.
        endAt: input.endAt ?? null,
        allDay: input.allDay,
        location: input.location ?? null,
        registrationEnabled: input.registrationEnabled,
        registrationDeadline: input.registrationDeadline ?? null,
        capacity: input.capacity ?? null,
        coverKey,
        featured: input.featured,
        category,
        albumId,
      },
    });
    await transaction.eventTranslation.deleteMany({ where: { eventId, locale: 'EN' } });
    await transaction.eventTranslation.createMany({
      data: translations.map((translation) => ({
        eventId,
        locale: localeToPrismaLocale(translation.locale),
        title: translation.title,
        summary: translation.summary ?? null,
        description: translation.description,
        location: translation.location ?? null,
      })),
    });
  });

  await writeAuditLog({
    actorId: actor.id,
    action:
      input.intent === 'publish' ? 'event.publish' : input.intent === 'unpublish' ? 'event.unpublish' : 'event.update',
    entityType: 'Event',
    entityId: eventId,
    summary: `Updated event ${slug}`,
    metadata: { status, featured: input.featured },
  });
  await scheduleTranslation('Event', eventId);
  return db.event.findUniqueOrThrow({ where: { id: eventId } });
}

export async function archiveEvent(actor: Actor, eventId: string): Promise<void> {
  assertPermission(actor, 'event.manage');
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event) throw new NotFoundError('Event not found.');
  assertSectionAccess(actor, event.sectionId);
  assertCanPublish(actor, event.sectionId);
  await db.event.update({
    where: { id: eventId },
    // An archived event can no longer lead the homepage.
    data: { status: 'ARCHIVED', featured: false },
  });
  await writeAuditLog({
    actorId: actor.id,
    action: 'event.archive',
    entityType: 'Event',
    entityId: eventId,
    summary: `Archived event ${event.slug}`,
  });
}

export async function listEventsForAdmin(actor: Actor) {
  assertPermission(actor, 'event.view');
  const sections = isSuperAdmin(actor) ? undefined : actor.sections.map((item) => item.sectionId);
  if (sections && sections.length === 0) return [];
  return db.event.findMany({
    where: sections ? { sectionId: { in: sections } } : {},
    include: {
      section: { select: { id: true, nameEn: true } },
      album: { select: { id: true, coverKey: true } },
      translations: { orderBy: { locale: 'asc' } },
    },
    orderBy: [{ startAt: 'desc' }, { createdAt: 'desc' }],
    take: 200,
  });
}

export async function getEventForAdmin(actor: Actor, eventId: string) {
  assertPermission(actor, 'event.view');
  const event = await db.event.findUnique({
    where: { id: eventId },
    include: {
      section: true,
      translations: true,
    },
  });
  if (!event) throw new NotFoundError('Event not found.');
  assertSectionAccess(actor, event.sectionId);
  return event;
}

/**
 * Public registration. The form is only shown while registration is open, but
 * the same rules are enforced here so a crafted request cannot register for a
 * draft, archived, past, closed or full event.
 */
export async function registerForEvent(
  eventId: string,
  data: { name: string; email: string; phone: string; participants?: number; notes?: string; locale?: LocaleCode; ipHash?: string }
) {
  const participants = data.participants ?? 1;
  if (data.ipHash) {
    const limit = await consumeRateLimit(`event-registration:${data.ipHash}`, 8, 60 * 60);
    if (!limit.allowed) throw new AppError('Too many registrations. Please try again later.', { code: 'RATE_LIMITED', status: 429 });
  }
  const registration = await db.$transaction(async (transaction) => {
    const event = await transaction.event.findUnique({
      where: { id: eventId },
      select: { status: true, startAt: true, registrationEnabled: true, registrationDeadline: true, capacity: true },
    });
    const now = Date.now();
    if (
      !event ||
      event.status !== 'PUBLISHED' ||
      !event.registrationEnabled ||
      event.startAt.getTime() <= now ||
      (event.registrationDeadline && event.registrationDeadline.getTime() <= now)
    ) {
      throw new AppError('Registration for this event is closed.', { code: 'CONFLICT', status: 409 });
    }
    if (event.capacity !== null) {
      const taken = await transaction.eventRegistration.aggregate({
        where: { eventId, status: { not: 'CANCELLED' } },
        _sum: { participants: true },
      });
      if ((taken._sum.participants ?? 0) + participants > event.capacity) {
        throw new AppError('This event is full.', { code: 'CONFLICT', status: 409 });
      }
    }
    return transaction.eventRegistration.create({
      data: {
        eventId,
        name: data.name,
        email: data.email,
        phone: data.phone || '',
        participants,
        notes: data.notes,
        status: 'NEW',
        locale: localeToPrismaLocale(data.locale ?? 'en'),
        ipHash: data.ipHash,
      },
    });
    // Serializable: two simultaneous registrations cannot both take the last seats.
  }, { isolationLevel: 'Serializable' });
  await writeAuditLog({
    actorId: null,
    action: 'event.registration',
    entityType: 'EventRegistration',
    entityId: registration.id,
    summary: `Registered participant for event ${eventId}`,
  });
  return registration;
}
