import type { Dictionary } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import type { LabExperimentSummary } from '@/server/public/experiments';
import { NUMBER_TAG } from '@/components/meridian/story/format';
import type { SlipData } from './experiment-slip';

/** "Introductory · 20 min" in the visitor's language (empty when neither is set). */
export function experimentMeta(item: Pick<LabExperimentSummary, 'level' | 'durationMinutes'>, dict: Dictionary, locale: LocaleCode) {
  const parts: string[] = [];
  const levelKey = `lab.level.${item.level}` as keyof Dictionary;
  if (item.level && levelKey in dict) parts.push(dict[levelKey]);
  if (item.durationMinutes) {
    parts.push(dict['lab.minutes'].replace('{count}', new Intl.NumberFormat(NUMBER_TAG[locale]).format(item.durationMinutes)));
  }
  return parts.join(' · ');
}

export function toSlip(item: LabExperimentSummary, dict: Dictionary, locale: LocaleCode): SlipData {
  return {
    slug: item.slug,
    title: item.title,
    summary: item.summary,
    subjectSlug: item.category.slug,
    subjectName: item.category.name,
    coverKey: item.coverKey,
    hasBench: item.simulation !== null,
    meta: experimentMeta(item, dict, locale),
  };
}
