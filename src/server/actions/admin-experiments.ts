'use server';

import { revalidatePath } from 'next/cache';
import { assertSameOrigin } from '@/server/auth/csrf';
import { requireActor } from '@/server/auth/actor';
import {
  archiveExperiment,
  createExperiment,
  deleteExperimentCategory,
  saveExperimentCategory,
  updateExperiment,
  type ExperimentTranslationInput,
} from '@/server/services/experiments';
import { LOCALES } from '@/lib/constants';
import { readPayload, toActionFailure, type AdminActionState } from '@/lib/admin-payload';

interface ExperimentPayload {
  slug?: string;
  categoryId?: string;
  coverKey?: string | null;
  featured?: boolean;
  sortOrder?: number | string | null;
  simulation?: string | null;
  level?: string | null;
  durationMinutes?: number | string | null;
  relatedIds?: string[];
  publish?: boolean;
  wasPublished?: boolean;
  translations?: ExperimentTranslationInput[];
}

function numberOrNull(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function revalidateLab() {
  revalidatePath('/admin/experiments');
  for (const locale of LOCALES) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/experiments`, 'layout');
  }
}

export async function saveExperimentAction(previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  void previous;
  try {
    await assertSameOrigin();
    const actor = await requireActor();
    const payload = readPayload<ExperimentPayload>(formData);
    const id = String(formData.get('id') ?? '');
    const expectedUpdatedAt = String(formData.get('expectedUpdatedAt') ?? '') || undefined;
    const input = {
      slug: payload.slug?.trim() || undefined,
      categoryId: payload.categoryId ?? '',
      coverKey: payload.coverKey ?? null,
      featured: Boolean(payload.featured),
      sortOrder: numberOrNull(payload.sortOrder),
      simulation: payload.simulation ?? null,
      level: payload.level ?? null,
      durationMinutes: numberOrNull(payload.durationMinutes),
      relatedIds: Array.isArray(payload.relatedIds) ? payload.relatedIds.map(String) : [],
      translations: Array.isArray(payload.translations) ? payload.translations : [],
      intent:
        payload.publish === true
          ? ('publish' as const)
          : payload.publish === false && payload.wasPublished === true
            ? ('unpublish' as const)
            : ('save' as const),
    };
    if (id) await updateExperiment(actor, id, input, expectedUpdatedAt);
    else await createExperiment(actor, input);
    revalidateLab();
    return { status: 'success', message: id ? 'Experiment updated.' : 'Experiment created.' };
  } catch (error) {
    return toActionFailure(error, 'Failed to save the experiment. Please try again.');
  }
}

export async function archiveExperimentAction(previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  void previous;
  try {
    await assertSameOrigin();
    const actor = await requireActor();
    await archiveExperiment(actor, String(formData.get('id') ?? ''));
    revalidateLab();
    return { status: 'success', message: 'Experiment archived.' };
  } catch (error) {
    return toActionFailure(error, 'Failed to archive the experiment.');
  }
}

export async function saveExperimentCategoryAction(previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  void previous;
  try {
    await assertSameOrigin();
    const actor = await requireActor();
    const intent = String(formData.get('intent') ?? 'save');
    const id = String(formData.get('id') ?? '') || undefined;
    if (intent === 'delete' && id) {
      await deleteExperimentCategory(actor, id);
      revalidateLab();
      return { status: 'success', message: 'Subject removed.' };
    }
    await saveExperimentCategory(actor, {
      id,
      slug: String(formData.get('slug') ?? ''),
      nameEn: String(formData.get('nameEn') ?? ''),
      nameGu: String(formData.get('nameGu') ?? ''),
      nameHi: String(formData.get('nameHi') ?? ''),
      sortOrder: numberOrNull(formData.get('sortOrder')) ?? 0,
    });
    revalidateLab();
    return { status: 'success', message: id ? 'Subject updated.' : 'Subject added.' };
  } catch (error) {
    return toActionFailure(error, 'Failed to save the subject.');
  }
}
