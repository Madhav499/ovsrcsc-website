import Link from 'next/link';
import { ArrowRight, ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import type { LabExperimentSummary } from '@/server/public/experiments';
import { SectionHeading } from '@/components/meridian/primitives/section-heading';
import { NUMBER_TAG } from '@/components/meridian/story/format';

/**
 * The doorway from the main site into the Science Lab: a dark instrument
 * panel listing a few published experiments. Hidden when none are published.
 */
export function HomeLabTeaser({
  locale,
  dict,
  experiments,
  index,
}: {
  locale: LocaleCode;
  dict: Dictionary;
  experiments: LabExperimentSummary[];
  index?: string;
}) {
  const p = `/${locale}`;
  const number = new Intl.NumberFormat(NUMBER_TAG[locale], { minimumIntegerDigits: 2 });
  return (
    <section aria-labelledby="home-lab-title" className="mx-surface-stone mx-section relative isolate overflow-hidden">
      <div aria-hidden="true" className="mx-gridlines pointer-events-none absolute inset-0 -z-10 opacity-40" />
      <div className="mx-container grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <SectionHeading
            id="home-lab-title"
            index={index}
            eyebrow={dict['labTeaser.eyebrow']}
            title={dict['labTeaser.title']}
            accent={dict['labTeaser.titleAccent']}
            intro={<p>{dict['labTeaser.intro']}</p>}
            action={
              <Link href={`${p}/experiments`} className="mx-btn mx-btn-primary">
                {dict['labTeaser.cta']}
                <ArrowRight className="mx-btn-icon" aria-hidden="true" />
              </Link>
            }
          />
        </div>
        <ol className="border-t border-(--mx-line) lg:col-span-7 lg:self-end">
          {experiments.map((experiment, i) => (
            <li key={experiment.id} className="group relative border-b border-(--mx-line)">
              <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-start gap-4 py-6 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]">
                <span className="mx-mono-label pt-1.5 text-(--mx-accent)" aria-hidden="true">
                  {number.format(i + 1)}
                </span>
                <div className="min-w-0">
                  <p className="mx-mono-label flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>{experiment.category.name}</span>
                    {experiment.simulation ? (
                      <span className="inline-flex items-center gap-1.5 text-(--mx-accent)">
                        <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                        {dict['lab.hasBench']}
                      </span>
                    ) : null}
                  </p>
                  <h3 className="mx-h3 mt-2 text-balance">
                    <Link href={`${p}/experiments/${experiment.slug}`} className="after:absolute after:inset-0 group-hover:text-(--mx-accent)">
                      {experiment.title}
                    </Link>
                  </h3>
                  <p className="mt-2 line-clamp-2 max-w-xl text-[0.9375rem] leading-relaxed text-(--mx-fg-2) max-sm:hidden">{experiment.summary}</p>
                </div>
                <ArrowUpRight className="mt-1.5 size-5 text-(--mx-fg-3) transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-(--mx-accent)" aria-hidden="true" />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
