import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowDown, ArrowRight, SlidersHorizontal } from 'lucide-react';
import { getDictionary, isLocale } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { isImageKey } from '@/lib/media';
import { localeAlternates, siteOrigin } from '@/lib/meridian/site';
import { NUMBER_TAG } from '@/components/meridian/story/format';
import { getLabCategories, getPublishedExperiments } from '@/server/public/experiments';
import { experimentMeta, toSlip } from '@/components/lab/meta';
import { CmsImage } from '@/components/meridian/media/cms-image';
import { JsonLd } from '@/components/meridian/primitives/json-ld';
import { LabBar } from '@/components/lab/lab-bar';
import { LissajousScope } from '@/components/lab/lissajous-scope';
import { SubjectGlyph } from '@/components/lab/subject-glyph';
import { ExperimentSlip } from '@/components/lab/experiment-slip';
import { LabDiscovery, type DiscoveryItem } from '@/components/lab/lab-discovery';

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return {
    title: dict['lab.metaTitle'],
    description: dict['lab.metaDescription'],
    alternates: localeAlternates(locale, '/experiments'),
    openGraph: { title: dict['lab.metaTitle'], description: dict['lab.metaDescription'] },
  };
}

export default async function ExperimentsPage({ params, searchParams }: PageProps) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: LocaleCode = rawLocale;
  const dict = getDictionary(locale);
  const query = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';

  const [experiments, categories] = await Promise.all([getPublishedExperiments(locale), getLabCategories(locale)]);
  const number = new Intl.NumberFormat(NUMBER_TAG[locale]);
  const benches = experiments.filter((item) => item.simulation !== null);
  const featured = experiments.find((item) => item.featured) ?? null;
  const p = `/${locale}`;

  const items: DiscoveryItem[] = experiments.map((item) => ({
    ...toSlip(item, dict, locale),
    haystack: `${item.title} ${item.summary} ${item.category.name}`.toLocaleLowerCase().normalize('NFKC'),
  }));

  const stats = [
    { value: experiments.length, label: dict['lab.statExperiments'] },
    { value: categories.length, label: dict['lab.statSubjects'] },
    { value: benches.length, label: dict['lab.statBenches'] },
  ];

  return (
    <>
      {/* Intro: the bench is switched on */}
      <section data-mx-hero="dark" aria-labelledby="lab-title" className="relative isolate overflow-hidden pt-(--mx-header-h)">
        <div aria-hidden="true" className="lab-grid pointer-events-none absolute inset-0 -z-10" />
        <LabBar locale={locale} dict={dict} />
        <div className="mx-container grid gap-12 pb-16 pt-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-16 lg:pb-24 lg:pt-16">
          <div className="min-w-0">
            <p className="lab-label text-(--lab-signal)">{dict['lab.eyebrow']}</p>
            <h1 id="lab-title" className="mx-display mt-6 text-(--lab-fg)">
              <span className="block">{dict['lab.title']}</span>
              <span className="mx-serif-accent block text-(--lab-signal)">{dict['lab.titleAccent']}</span>
            </h1>
            <p className="mx-body-lg mt-7 max-w-[36rem] text-(--lab-fg-2)">{dict['lab.intro']}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#lab-index" className="mx-btn mx-btn-primary">
                {dict['lab.start']}
                <ArrowDown className="mx-btn-icon" aria-hidden="true" />
              </a>
              <Link href={`${p}/visit`} className="mx-btn mx-btn-ghost">
                {dict['lab.planVisit']}
              </Link>
            </div>
            {experiments.length ? (
              <dl className="mt-12 grid max-w-lg grid-cols-3 gap-x-4 border-t border-(--lab-line) pt-6">
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <dt className="lab-label">{stat.label}</dt>
                    <dd className="mx-numeric mt-2 text-[2.25rem] leading-none text-(--lab-fg)">{number.format(stat.value)}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
          <div className="mx-auto w-full max-w-[26rem] lg:max-w-none">
            <LissajousScope
              labels={{
                figure: dict['lab.scope.figure'],
                caption: dict['lab.scope.caption'],
                ratio: dict['lab.scope.ratio'],
                pause: dict['lab.scope.pause'],
                play: dict['lab.scope.play'],
              }}
            />
          </div>
        </div>
      </section>

      {experiments.length === 0 ? (
        <section className="mx-container pb-24" aria-labelledby="lab-empty">
          <div className="lab-panel grid gap-6 p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-12">
            <div>
              <h2 id="lab-empty" className="mx-h3 text-(--lab-fg)">{dict['lab.emptyTitle']}</h2>
              <p className="mt-3 max-w-2xl text-(--lab-fg-2)">{dict['lab.emptyText']}</p>
            </div>
            <Link href={`${p}/infrastructure`} className="mx-btn mx-btn-primary">
              {dict['mx.nav.labs']}
              <ArrowRight className="mx-btn-icon" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <>
          {featured ? (
            <section aria-labelledby="lab-featured" className="mx-container pb-16 lg:pb-24" data-subject={featured.category.slug}>
              <div className="lab-panel grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
                  <p className="lab-label inline-flex items-center gap-2 text-(--lab-subject)">
                    <span className="lab-dot" aria-hidden="true" />
                    {dict['lab.featured']} · {featured.category.name}
                  </p>
                  <h2 id="lab-featured" className="mx-h2 mt-5 text-(--lab-fg)">{featured.title}</h2>
                  <p className="mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-(--lab-fg-2)">{featured.summary}</p>
                  <p className="lab-label mt-6 flex flex-wrap items-center gap-3">
                    {featured.simulation ? (
                      <span className="inline-flex items-center gap-1.5 text-(--lab-fg-2)">
                        <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                        {dict['lab.hasBench']}
                      </span>
                    ) : null}
                    <span>{experimentMeta(featured, dict, locale)}</span>
                  </p>
                  <Link href={`${p}/experiments/${featured.slug}`} className="mx-btn mx-btn-primary mt-8 self-start">
                    {dict['lab.openExperiment']}
                    <ArrowRight className="mx-btn-icon" aria-hidden="true" />
                  </Link>
                </div>
                <div className="relative min-h-64 border-t border-(--lab-line) lg:min-h-[26rem] lg:border-l lg:border-t-0">
                  {featured.coverKey && isImageKey(featured.coverKey) ? (
                    <CmsImage storageKey={featured.coverKey} alt="" sizes="(min-width: 1024px) 50vw, 100vw" />
                  ) : (
                    <SubjectGlyph subject={featured.category.slug} className="absolute inset-0" />
                  )}
                </div>
              </div>
            </section>
          ) : null}

          <section id="lab-index" aria-labelledby="lab-index-title" className="scroll-mt-(--mx-header-h) border-t border-(--lab-line) bg-(--lab-bg-2) py-16 lg:py-24">
            <div className="mx-container">
              <h2 id="lab-index-title" className="mx-h2 mb-10 text-(--lab-fg)">{dict['lab.statExperiments']}</h2>
              <LabDiscovery
                locale={locale}
                items={items}
                subjects={categories.map((category) => ({ ...category, countLabel: number.format(category.count) }))}
                initial={{ q: first(query.q).slice(0, 80), subject: first(query.subject), bench: first(query.bench) === '1' }}
                labels={{
                  search: dict['lab.search'],
                  placeholder: dict['lab.searchPlaceholder'],
                  subjects: dict['lab.subjects'],
                  all: dict['lab.allSubjects'],
                  benchOnly: dict['lab.benchOnly'],
                  results: dict['lab.results'],
                  result: dict['lab.result'],
                  noResults: dict['lab.noResults'],
                  noResultsHint: dict['lab.noResultsHint'],
                  clear: dict['lab.clear'],
                  bench: dict['lab.hasBench'],
                }}
              />
            </div>
          </section>

          {benches.length > 1 ? (
            <section aria-labelledby="lab-benches" className="py-16 lg:py-24">
              <div className="mx-container">
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-end lg:gap-16">
                  <h2 id="lab-benches" className="mx-h2 text-(--lab-fg)">{dict['lab.collectionBenches']}</h2>
                  <p className="text-(--lab-fg-2)">{dict['lab.collectionBenchesIntro']}</p>
                </div>
                <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {benches.slice(0, 4).map((item) => (
                    <li key={item.slug}>
                      <ExperimentSlip data={toSlip(item, dict, locale)} href={`${p}/experiments/${item.slug}`} benchLabel={dict['lab.hasBench']} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ) : null}
        </>
      )}

      <section aria-labelledby="lab-visit" className="border-t border-(--lab-line) py-16 lg:py-20">
        <div className="mx-container grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-12">
          <div>
            <h2 id="lab-visit" className="mx-h3 text-(--lab-fg)">{dict['lab.visitTitle']}</h2>
            <p className="mt-3 max-w-2xl text-(--lab-fg-2)">{dict['lab.visitText']}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={`${p}/visit`} className="mx-btn mx-btn-primary">
              {dict['lab.planVisit']}
              <ArrowRight className="mx-btn-icon" aria-hidden="true" />
            </Link>
            <Link href={`${p}/contact`} className="mx-btn mx-btn-ghost">
              {dict['lab.contact']}
            </Link>
          </div>
        </div>
      </section>

      {experiments.length ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: dict['lab.metaTitle'],
            itemListElement: experiments.slice(0, 50).map((item, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: `${siteOrigin()}${p}/experiments/${item.slug}`,
              name: item.title,
            })),
          }}
        />
      ) : null}
    </>
  );
}
