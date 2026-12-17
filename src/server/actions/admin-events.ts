'use server';

import { revalidatePath } from 'next/cache';
import { isAppError } from '@/lib/errors';
import { assertSameOrigin } from '@/server/auth/csrf';
import { requireActor } from '@/server/auth/actor';
import { createEvent, updateEvent, archiveEvent } from '@/server/services/events';
import { parseInstitutionLocal } from '@/lib/dates';
import { LOCALES } from '@/lib/constants';
import type { AdminActionState } from '@/lib/admin-payload';
import { toActionFailure } from '@/lib/admin-payload';

interface EventPayload {
  slug?: string;
  sectionId?: string;
  allDay?: boolean;
  startAt?: string;
  endAt?: string | null;
  location?: string;
  registrationEnabled?: boolean;
  registrationDeadline?: string | null;
  capacity?: number | string | null;
  publish?: boolean;
  wasPublished?: boolean;
  featured?: boolean;
  category?: string | null;
  albumId?: string | null;
  coverKey?: string | null;
  translations?: Array<{ locale?: string; title?: string; summary?: string; description?: string; location?: string }>;
}

function dateFromInput(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = parseInstitutionLocal(value) ?? new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Public pages that show events (all are rendered per request; this clears any router cache). */
function revalidateEventPages() {
  revalidatePath('/admin/events');
  for (const locale of LOCALES) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/events`);
  }
}

export async function saveEventAction(
  previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  void previous;
  try {
    await assertSameOrigin();
    const actor = await requireActor();
    const payload = JSON.parse(String(formData.get('payload') ?? '{}')) as EventPayload;
    const id = String(formData.get('id') ?? '');
    const expectedUpdatedAt = String(formData.get('expectedUpdatedAt') ?? '') || undefined;
    const sectionId = payload.sectionId ?? '';
    if (!sectionId) throw Error('Choose a section for this event.');
    const startAt = dateFromInput(payload.startAt) ?? new Date(NaN);
    if (Number.isNaN(startAt.getTime())) throw Error('Choose a valid start date and time.');

    const translations = (payload.translations ?? []).map((translation) => ({
      locale: (translation.locale ?? 'en') as 'en' | 'gu' | 'hi',
      title: translation.title ?? '',
      summary: translation.summary ?? null,
      description: translation.description ?? '',
      location: translation.location?.trim() ? translation.location.trim() : null,
    }));
    const capacity = payload.capacity === '' || payload.capacity == null ? null : Number(payload.capacity);

    const shared = {
      sectionId,
      startAt,
      endAt: dateFromInput(payload.endAt ?? null),
      allDay: Boolean(payload.allDay),
      location: payload.location?.trim() ? payload.location.trim() : null,
      registrationEnabled: Boolean(payload.registrationEnabled),
      registrationDeadline: dateFromInput(payload.registrationDeadline ?? null),
      capacity:
        payload.registrationEnabled && capacity !== null && Number.isFinite(capacity)
          ? Math.max(0, Math.round(capacity))
          : null,
      coverKey: payload.coverKey?.trim() ? payload.coverKey.trim() : null,
      featured: Boolean(payload.featured),
      category: payload.category?.trim() || null,
      albumId: payload.albumId?.trim() || null,
      translations,
      intent:
        payload.publish === true
          ? ('publish' as const)
          : payload.publish === false && payload.wasPublished === true
            ? ('unpublish' as const)
            : ('save' as const),
    };

    if (id) {
      await updateEvent(actor, id, { ...shared, slug: payload.slug?.trim() || undefined }, expectedUpdatedAt);
    } else {
      await createEvent(actor, { ...shared, slug: payload.slug?.trim() || undefined });
    }

    revalidateEventPages();
    return { status: 'success', message: id ? 'Event updated.' : 'Event created.' };
  } catch (error) {
    if (isAppError(error)) {
      return { status: 'error', message: error.message, fieldErrors: error.fieldErrors };
    }
    return toActionFailure(error, 'Failed to save event. Please try again.');
  }
}

export async function archiveEventAction(
  previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  void previous;
  try {
    await assertSameOrigin();
    const actor = await requireActor();
    const id = String(formData.get('id') ?? '');
    await archiveEvent(actor, id);
    revalidateEventPages();
    return { status: 'success', message: 'Event archived.' };
  } catch (error) {
    return toActionFailure(error, 'Failed to archive event.');
  }
}
