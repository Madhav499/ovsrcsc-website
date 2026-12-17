import Link from 'next/link';
import { ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { CmsImage } from '@/components/meridian/media/cms-image';
import { isImageKey } from '@/lib/media';
import { SubjectGlyph } from './subject-glyph';

export interface SlipData {
  slug: string;
  title: string;
  summary: string;
  subjectSlug: string;
  subjectName: string;
  coverKey: string | null;
  hasBench: boolean;
  meta?: string;
}

/** One experiment in the lab index: a specimen slip with the subject's colour along its top edge. */
export function ExperimentSlip({ data, href, benchLabel, headingLevel = 'h3' }: { data: SlipData; href: string; benchLabel: string; headingLevel?: 'h2' | 'h3' }) {
  const Heading = headingLevel;
  return (
    <article className="lab-slip" data-subject={data.subjectSlug}>
      <div className="relative aspect-[16/9] overflow-hidden border-b border-(--lab-line)">
        {data.coverKey && isImageKey(data.coverKey) ? (
          <CmsImage storageKey={data.coverKey} alt="" sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw" />
        ) : (
          <SubjectGlyph subject={data.subjectSlug} className="absolute inset-0" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="lab-label inline-flex items-center gap-2 text-(--lab-subject)">
            <span className="lab-dot" aria-hidden="true" />
            {data.subjectName}
          </span>
          {data.hasBench ? (
            <span className="lab-label inline-flex items-center gap-1.5 text-(--lab-fg-2)">
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              {benchLabel}
            </span>
          ) : null}
        </p>
        <Heading className="mt-3 font-(family-name:--mx-font-display) text-[1.5rem] leading-[1.15] text-(--lab-fg)">
          <Link href={href} className="hover:underline hover:decoration-(--lab-subject) hover:underline-offset-4">
            {data.title}
          </Link>
        </Heading>
        <p className="mt-3 line-clamp-3 text-[0.9375rem] leading-relaxed text-(--lab-fg-2)">{data.summary}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="lab-label">{data.meta ?? ''}</span>
          <ArrowUpRight className="size-5 text-(--lab-subject)" aria-hidden="true" />
        </div>
      </div>
    </article>
  );
}
