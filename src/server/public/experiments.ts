import 'server-only';
import { db } from '@/lib/db';
import type { LocaleCode } from '@/lib/constants';
import { isSimulationKey, type SimulationKey } from '@/lib/simulations';
import { getPublishedTranslation, isFallbackTranslation } from './content';

export interface LabCategory {
  id: string;
  slug: string;
  name: string;
  count: number;
}

export interface LabExperimentSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: { slug: string; name: string };
  simulation: SimulationKey | null;
  level: string | null;
  durationMinutes: number | null;
  coverKey: string | null;
  featured: boolean;
  isFallback: boolean;
}

function categoryName(category: { nameEn: string; nameGu: string; nameHi: string }, locale: LocaleCode) {
  if (locale === 'gu') return category.nameGu || category.nameEn;
  if (locale === 'hi') return category.nameHi || category.nameEn;
  return category.nameEn;
}

/** Subjects that have at least one published experiment, in editor order. */
export async function getLabCategories(locale: LocaleCode): Promise<LabCategory[]> {
  const categories = await db.experimentCategory.findMany({
    include: { _count: { select: { experiments: { where: { status: 'PUBLISHED' } } } } },
    orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
  });
  return categories
    .filter((category) => category._count.experiments > 0)
    .map((category) => ({
      id: category.id,
      slug: category.slug,
      name: categoryName(category, locale),
      count: category._count.experiments,
    }));
}

/** Every published experiment (the lab is small enough to filter on the client). */
export async function getPublishedExperiments(locale: LocaleCode, limit = 300): Promise<LabExperimentSummary[]> {
  const rows = await db.experiment.findMany({
    where: { status: 'PUBLISHED', translations: { some: { locale: 'EN' } } },
    include: {
      category: true,
      translations: { select: { locale: true, title: true, summary: true } },
    },
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }],
    take: limit,
  });
  return rows
    .map((row) => {
      const translation = getPublishedTranslation(row.translations, locale);
      if (!translation) return null;
      return {
        id: row.id,
        slug: row.slug,
        title: translation.title,
        summary: translation.summary,
        category: { slug: row.category.slug, name: categoryName(row.category, locale) },
        simulation: isSimulationKey(row.simulation) ? row.simulation : null,
        level: row.level,
        durationMinutes: row.durationMinutes,
        coverKey: row.coverKey,
        featured: row.featured,
        isFallback: isFallbackTranslation(translation, locale),
      };
    })
    .filter((row): row is LabExperimentSummary => row !== null);
}

const RELATED_INCLUDE = { category: true, translations: { select: { locale: true, title: true, summary: true } } } as const;

export async function getExperimentBySlug(slug: string, locale: LocaleCode) {
  const row = await db.experiment.findFirst({
    where: { slug, status: 'PUBLISHED' },
    include: {
      category: true,
      translations: true,
      related: { where: { status: 'PUBLISHED' }, include: RELATED_INCLUDE, take: 6 },
      relatedTo: { where: { status: 'PUBLISHED' }, include: RELATED_INCLUDE, take: 6 },
    },
  });
  if (!row) return null;
  const translation = getPublishedTranslation(row.translations, locale);
  if (!translation) return null;
  // A link made from either experiment counts for both.
  const linked = [...row.related, ...row.relatedTo].filter((item, index, all) => all.findIndex((other) => other.id === item.id) === index);
  const related = linked
    .slice(0, 6)
    .map((item) => {
      const t = getPublishedTranslation(item.translations, locale);
      if (!t) return null;
      return {
        slug: item.slug,
        title: t.title,
        summary: t.summary,
        category: categoryName(item.category, locale),
        categorySlug: item.category.slug,
        simulation: isSimulationKey(item.simulation),
        coverKey: item.coverKey,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
  return {
    id: row.id,
    slug: row.slug,
    category: { slug: row.category.slug, name: categoryName(row.category, locale) },
    simulation: isSimulationKey(row.simulation) ? row.simulation : null,
    level: row.level,
    durationMinutes: row.durationMinutes,
    coverKey: row.coverKey,
    updatedAt: row.updatedAt,
    publishedAt: row.publishedAt,
    isFallback: isFallbackTranslation(translation, locale),
    text: translation,
    related,
  };
}

export type LabExperiment = NonNullable<Awaited<ReturnType<typeof getExperimentBySlug>>>;

/** Whether a published experiment exists at this address (for links that must never 404). */
export async function isExperimentPublished(slug: string): Promise<boolean> {
  return (await db.experiment.count({ where: { slug, status: 'PUBLISHED' } })) > 0;
}
