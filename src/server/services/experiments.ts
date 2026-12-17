import 'server-only';
import type { ContentStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors';
import { hasPermission } from '@/lib/permissions';
import { normalizeMediaKey } from '@/lib/media';
import { isExperimentLevel, isSimulationKey } from '@/lib/simulations';
import { slugify } from '@/lib/utils';
import { assertPermission, type Actor } from '@/server/auth/actor';
import { writeAuditLog } from './audit';
import { scheduleTranslation } from '@/server/translation/service';
import { englishSource } from '@/server/translation/source';

/*
 * Science Lab experiments. English is the editable source; Gujarati and Hindi
 * are produced by the translation service. Text fields are stored as plain
 * text (paragraphs separated by blank lines; list fields one item per line)
 * and always rendered as text, never as HTML.
 */

export const EXPERIMENT_TEXT_FIELDS = [
  'summary',
  'overview',
  'principle',
  'materials',
  'safety',
  'procedure',
  'observations',
  'explanation',
  'conclusion',
] as const;
type TextField = (typeof EXPERIMENT_TEXT_FIELDS)[number];

const LIMITS: Record<TextField, number> = {
  summary: 400,
  overview: 4000,
  principle: 4000,
  materials: 3000,
  safety: 3000,
  procedure: 6000,
  observations: 4000,
  explanation: 6000,
  conclusion: 3000,
};

export interface ExperimentTranslationInput extends Partial<Record<TextField, string | null>> {
  locale?: string;
  title: string;
}

export interface ExperimentInput {
  slug?: string;
  categoryId: string;
  coverKey?: string | null;
  featured: boolean;
  sortOrder?: number | null;
  simulation?: string | null;
  level?: string | null;
  durationMinutes?: number | null;
  relatedIds?: string[];
  translations: ExperimentTranslationInput[];
  intent: 'save' | 'publish' | 'unpublish';
}

/** Plain text: control characters removed, line breaks normalised, surrounding space trimmed. */
function cleanText(value: string | null | undefined, max: number): string | null {
  const text = (value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!text) return null;
  if (text.length > max) throw new ValidationError(`One of the experiment texts is too long (maximum ${max} characters).`);
  return text;
}

function normalizeEnglish(input: ExperimentTranslationInput[]) {
  const en = englishSource(input)[0];
  const title = en?.title?.replace(/\s+/g, ' ').trim().slice(0, 200) ?? '';
  if (!en || !title) throw new ValidationError('Add the English experiment title.');
  const fields = Object.fromEntries(
    EXPERIMENT_TEXT_FIELDS.map((field) => [field, cleanText(en[field], LIMITS[field])]),
  ) as Record<TextField, string | null>;
  if (!fields.summary) throw new ValidationError('Add a short English summary of the experiment.');
  if (!fields.overview) throw new ValidationError('Add the English overview of the experiment.');
  return { title, ...fields, summary: fields.summary, overview: fields.overview };
}

async function validate(input: ExperimentInput, selfId?: string) {
  const category = await db.experimentCategory.findUnique({ where: { id: input.categoryId }, select: { id: true } });
  if (!category) throw new ValidationError('Choose a subject for this experiment.');
  const simulation = input.simulation?.trim() || null;
  if (simulation && !isSimulationKey(simulation)) throw new ValidationError('Choose an interactive bench from the list.');
  const level = input.level?.trim() || null;
  if (level && !isExperimentLevel(level)) throw new ValidationError('Choose a valid level.');
  const duration = input.durationMinutes == null || Number.isNaN(input.durationMinutes) ? null : Math.round(input.durationMinutes);
  if (duration !== null && (duration < 1 || duration > 600)) {
    throw new ValidationError('Duration must be between 1 and 600 minutes.');
  }
  const coverKey = normalizeMediaKey(input.coverKey);
  if (coverKey === undefined) throw new ValidationError('Choose the cover photograph from the media library.');
  const relatedIds = [...new Set((input.relatedIds ?? []).filter((id) => id && id !== selfId))].slice(0, 6);
  if (relatedIds.length) {
    const found = await db.experiment.count({ where: { id: { in: relatedIds } } });
    if (found !== relatedIds.length) throw new ValidationError('One of the related experiments no longer exists.');
  }
  const sortOrder = Number.isFinite(input.sortOrder) ? Math.max(-9999, Math.min(9999, Math.round(input.sortOrder!))) : 0;
  return { simulation, level, duration, coverKey, relatedIds, sortOrder };
}

function assertPublishRights(actor: Actor, intent: ExperimentInput['intent'], featuredChanged: boolean) {
  if ((intent !== 'save' || featuredChanged) && !hasPermission(actor, 'experiment.publish')) {
    throw new ForbiddenError('Publishing and featuring experiments needs publishing rights.');
  }
}

export async function createExperiment(actor: Actor, input: ExperimentInput) {
  assertPermission(actor, 'experiment.manage');
  const en = normalizeEnglish(input.translations);
  const v = await validate(input);
  const slug = slugify(input.slug?.trim() || en.title);
  if (!slug) throw new ValidationError('Please provide a valid web address for the experiment.');
  if (await db.experiment.findUnique({ where: { slug }, select: { id: true } })) {
    throw new ConflictError('An experiment with this address already exists.');
  }
  assertPublishRights(actor, input.intent, input.featured);
  const status: ContentStatus = input.intent === 'publish' ? 'PUBLISHED' : 'DRAFT';

  const experiment = await db.experiment.create({
    data: {
      slug,
      status,
      categoryId: input.categoryId,
      coverKey: v.coverKey,
      featured: input.featured,
      sortOrder: v.sortOrder,
      simulation: v.simulation,
      level: v.level,
      durationMinutes: v.duration,
      publishedAt: status === 'PUBLISHED' ? new Date() : null,
      createdById: actor.id,
      related: { connect: v.relatedIds.map((id) => ({ id })) },
      translations: { create: { locale: 'EN', ...en } },
    },
  });
  await writeAuditLog({
    actorId: actor.id,
    action: 'experiment.create',
    entityType: 'Experiment',
    entityId: experiment.id,
    summary: `Created experiment ${slug} (${status})`,
  });
  await scheduleTranslation('Experiment', experiment.id);
  return experiment;
}

export async function updateExperiment(actor: Actor, id: string, input: ExperimentInput, expectedUpdatedAt?: string) {
  assertPermission(actor, 'experiment.manage');
  const existing = await db.experiment.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Experiment not found.');
  if (expectedUpdatedAt) {
    const expected = new Date(expectedUpdatedAt);
    if (Number.isFinite(expected.getTime()) && expected.getTime() !== existing.updatedAt.getTime()) {
      throw new ConflictError('This experiment was changed by someone else. Reload and try again.');
    }
  }
  if (existing.status === 'PUBLISHED' && !hasPermission(actor, 'experiment.publish')) {
    throw new ForbiddenError('Published experiments can only be edited by staff with publishing rights.');
  }
  const en = normalizeEnglish(input.translations);
  const v = await validate(input, id);
  const slug = slugify(input.slug?.trim() || existing.slug);
  if (!slug) throw new ValidationError('Please provide a valid web address for the experiment.');
  if (slug !== existing.slug && (await db.experiment.findUnique({ where: { slug }, select: { id: true } }))) {
    throw new ConflictError('An experiment with this address already exists.');
  }
  assertPublishRights(actor, input.intent, input.featured !== existing.featured);
  const status: ContentStatus =
    input.intent === 'publish' ? 'PUBLISHED' : input.intent === 'unpublish' ? 'DRAFT' : existing.status;

  await db.$transaction([
    db.experiment.update({
      where: { id },
      data: {
        slug,
        status,
        categoryId: input.categoryId,
        coverKey: v.coverKey,
        featured: input.featured,
        sortOrder: v.sortOrder,
        simulation: v.simulation,
        level: v.level,
        durationMinutes: v.duration,
        publishedAt: status === 'PUBLISHED' ? (existing.publishedAt ?? new Date()) : existing.publishedAt,
        related: { set: v.relatedIds.map((relatedId) => ({ id: relatedId })) },
      },
    }),
    db.experimentTranslation.upsert({
      where: { experimentId_locale: { experimentId: id, locale: 'EN' } },
      create: { experimentId: id, locale: 'EN', ...en },
      update: en,
    }),
  ]);
  await writeAuditLog({
    actorId: actor.id,
    action: input.intent === 'save' ? 'experiment.update' : `experiment.${input.intent}`,
    entityType: 'Experiment',
    entityId: id,
    summary: `Updated experiment ${slug} (${status})`,
  });
  await scheduleTranslation('Experiment', id);
}

export async function archiveExperiment(actor: Actor, id: string) {
  assertPermission(actor, 'experiment.publish');
  const existing = await db.experiment.findUnique({ where: { id }, select: { slug: true } });
  if (!existing) throw new NotFoundError('Experiment not found.');
  await db.experiment.update({ where: { id }, data: { status: 'ARCHIVED', featured: false } });
  await writeAuditLog({
    actorId: actor.id,
    action: 'experiment.archive',
    entityType: 'Experiment',
    entityId: id,
    summary: `Archived experiment ${existing.slug}`,
  });
}

export async function listExperimentsForAdmin(actor: Actor) {
  assertPermission(actor, 'experiment.view');
  return db.experiment.findMany({
    include: {
      category: { select: { id: true, nameEn: true } },
      translations: true,
      related: { select: { id: true } },
    },
    orderBy: [{ status: 'asc' }, { sortOrder: 'asc' }, { updatedAt: 'desc' }],
    take: 300,
  });
}

export async function listExperimentCategories() {
  return db.experimentCategory.findMany({
    include: { _count: { select: { experiments: true } } },
    orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
  });
}

export interface ExperimentCategoryInput {
  id?: string;
  slug?: string;
  nameEn: string;
  nameGu?: string;
  nameHi?: string;
  sortOrder?: number;
}

/** Subject names are short labels, so all three languages are edited by hand. */
export async function saveExperimentCategory(actor: Actor, input: ExperimentCategoryInput) {
  assertPermission(actor, 'experiment.publish');
  const label = (value: string | undefined) => (value ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const nameEn = label(input.nameEn);
  if (!nameEn) throw new ValidationError('Add the English subject name.');
  const data = {
    nameEn,
    nameGu: label(input.nameGu),
    nameHi: label(input.nameHi),
    sortOrder: Number.isFinite(input.sortOrder) ? Math.round(input.sortOrder!) : 0,
  };
  if (input.id) {
    const category = await db.experimentCategory.update({ where: { id: input.id }, data });
    await writeAuditLog({
      actorId: actor.id,
      action: 'experiment.category.update',
      entityType: 'ExperimentCategory',
      entityId: category.id,
      summary: `Updated subject ${category.slug}`,
    });
    return category;
  }
  const slug = slugify(input.slug?.trim() || nameEn);
  if (!slug) throw new ValidationError('Please provide a valid subject address.');
  if (await db.experimentCategory.findUnique({ where: { slug }, select: { id: true } })) {
    throw new ConflictError('A subject with this address already exists.');
  }
  const category = await db.experimentCategory.create({ data: { slug, ...data } });
  await writeAuditLog({
    actorId: actor.id,
    action: 'experiment.category.create',
    entityType: 'ExperimentCategory',
    entityId: category.id,
    summary: `Created subject ${slug}`,
  });
  return category;
}

export async function deleteExperimentCategory(actor: Actor, id: string) {
  assertPermission(actor, 'experiment.publish');
  const category = await db.experimentCategory.findUnique({
    where: { id },
    include: { _count: { select: { experiments: true } } },
  });
  if (!category) throw new NotFoundError('Subject not found.');
  if (category._count.experiments > 0) {
    throw new ConflictError('Move or archive the experiments in this subject before removing it.');
  }
  await db.experimentCategory.delete({ where: { id } });
  await writeAuditLog({
    actorId: actor.id,
    action: 'experiment.category.delete',
    entityType: 'ExperimentCategory',
    entityId: id,
    summary: `Removed subject ${category.slug}`,
  });
}
