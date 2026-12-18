import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { getDictionary, isLocale, type Dictionary } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { isImageKey, mediaUrl } from '@/lib/media';
import { localeAlternates, siteOrigin } from '@/lib/meridian/site';
import { getExperimentBySlug } from '@/server/public/experiments';
import { CmsImage } from '@/components/meridian/media/cms-image';
import { FallbackNotice } from '@/components/meridian/states/states';
import { JsonLd } from '@/components/meridian/primitives/json-ld';
import { LabBar } from '@/components/lab/lab-bar';
import { SubjectGlyph } from '@/components/lab/subject-glyph';
import { ExperimentSlip } from '@/components/lab/experiment-slip';
import { Bench } from '@/components/lab/bench';
import { experimentMeta } from '@/components/lab/meta';

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const experiment = await getExperimentBySlug(slug, locale);
  if (!experiment) return {};
  const dict = getDictionary(locale);
  const image = experiment.coverKey && isImageKey(experiment.coverKey) ? mediaUrl(experiment.coverKey) : undefined;
  return {
    title: `${experiment.text.title} · ${dict['lab.name']}`,
    description: experiment.text.summary,
    alternates: localeAlternates(locale, `/experiments/${experiment.slug}`),
    openGraph: {
      type: 'article',
      title: experiment.text.title,
      description: experiment.text.summary,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

const paragraphs = (text: string | null | undefined) =>
  (text ?? '')
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
const lines = (text: string | null | undefined) =>
  (text ?? '')
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

function Prose({ text }: { text: string | null | undefined }) {
  return (
    <div className="lab-prose">
      {paragraphs(text).map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

export default async function ExperimentPage({ params }: PageProps) {
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: LocaleCode = rawLocale;
  const dict = getDictionary(locale);
  const experiment = await getExperimentBySlug(slug, locale);
  if (!experiment) notFound();
  const { text } = experiment;
  const p = `/${locale}`;
  const materials = lines(text.materials);
  const steps = lines(text.procedure);
  const meta = experimentMeta(experiment, dict, locale);

  // Only sections with content are shown (and listed in the contents).
  type SectionKey = 'overview' | 'principle' | 'materials' | 'safety' | 'procedure' | 'bench' | 'observations' | 'explanation' | 'conclusion';
  const sections: Array<{ key: SectionKey; title: string }> = (
    [
      ['overview', paragraphs(text.overview).length > 0],
      ['principle', paragraphs(text.principle).length > 0],
      ['materials', materials.length > 0],
      ['safety', paragraphs(text.safety).length > 0],
      ['procedure', steps.length > 0],
      ['bench', experiment.simulation !== null],
      ['observations', paragraphs(text.observations).length > 0],
      ['explanation', paragraphs(text.explanation).length > 0],
      ['conclusion', paragraphs(text.conclusion).length > 0],
    ] as Array<[SectionKey, boolean]>
  )
    .filter(([, present]) => present)
    .map(([key]) => ({ key, title: dict[`lab.s.${key}` as keyof Dictionary] }));
  const number = (index: number) => new Intl.NumberFormat(locale === 'gu' ? 'gu-IN-u-nu-gujr' : 'en-IN', { minimumIntegerDigits: 2 }).format(index + 1);

  const body: Record<SectionKey, React.ReactNode> = {
    overview: <Prose text={text.overview} />,
    principle: <Prose text={text.principle} />,
    materials: (
      <ul className="lab-materials">
        {materials.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    ),
    safety: (
      <div className="lab-safety flex gap-4">
        <ShieldAlert className="mt-1 size-5 shrink-0 text-(--mx-brass-ink)" aria-hidden="true" />
        <Prose text={text.safety} />
      </div>
    ),
    procedure: (
      <ol className="lab-steps" aria-label={dict['lab.s.procedure']}>
        {steps.map((step, index) => (
          <li key={index}>
            <span>
              <span className="sr-only">
                {dict['lab.step']} {index + 1}:{' '}
              </span>
              {step}
            </span>
          </li>
        ))}
      </ol>
    ),
    bench: experiment.simulation ? (
      <div>
        <p className="mb-6 max-w-[68ch] text-(--lab-fg-2)">{dict['lab.benchIntro']}</p>
        <div className="lab-bench">
          <div className="lab-bench-plate mx-surface-white">
            <Bench simulation={experiment.simulation} locale={locale} dict={dict} />
          </div>
        </div>
      </div>
    ) : null,
    observations: <Prose text={text.observations} />,
    explanation: <Prose text={text.explanation} />,
    conclusion: <Prose text={text.conclusion} />,
  };

  const hasCover = experiment.coverKey !== null && isImageKey(experiment.coverKey);

  return (
    <article data-subject={experiment.category.slug}>
      <header className="relative isolate overflow-hidden pt-(--mx-header-h)">
        <div aria-hidden="true" className="lab-grid pointer-events-none absolute inset-0 -z-10" />
        <LabBar
          locale={locale}
          dict={dict}
          crumbs={[
            { label: experiment.category.name, href: `${p}/experiments?subject=${experiment.category.slug}` },
            { label: text.title },
          ]}
        />
        <div className="mx-container grid gap-10 pb-14 pt-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-end lg:gap-14 lg:pb-20 lg:pt-14">
          <div className="min-w-0">
            <p className="lab-label inline-flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-2 text-(--lab-subject)">
                <span className="lab-dot" aria-hidden="true" />
                {experiment.category.name}
              </span>
              {experiment.simulation ? (
                <span className="inline-flex items-center gap-1.5 text-(--lab-fg-2)">
                  <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                  {dict['lab.hasBench']}
                </span>
              ) : null}
              {meta ? <span>{meta}</span> : null}
            </p>
            <h1 className="mx-h1 mt-6 max-w-[20ch] text-(--lab-fg)">{text.title}</h1>
            <p className="mx-body-lg mt-6 max-w-[40rem] text-(--lab-fg-2)">{text.summary}</p>
            {experiment.simulation ? (
              <a href="#bench" className="mx-btn mx-btn-primary mt-8">
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                {dict['lab.s.bench']}
              </a>
            ) : null}
          </div>
          <div className={`relative aspect-[4/3] overflow-hidden rounded-(--mx-radius-md) border border-(--lab-line) ${hasCover ? '' : 'max-lg:hidden'}`}>
            {hasCover ? (
              <CmsImage storageKey={experiment.coverKey!} alt="" sizes="(min-width: 1024px) 40vw, 100vw" priority />
            ) : (
              <SubjectGlyph subject={experiment.category.slug} className="absolute inset-0" />
            )}
          </div>
        </div>
      </header>

      <div className="mx-container pb-20">
        {experiment.isFallback ? <FallbackNotice className="mx-surface-ivory mb-8">{dict['page.notTranslated']}</FallbackNotice> : null}
        <div className="grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
          <nav aria-labelledby="lab-toc-title" className="lab-toc lg:sticky lg:top-[calc(var(--mx-header-h)+1.5rem)] lg:self-start">
            <details className="group border-y border-(--lab-line) py-2 lg:hidden">
              <summary className="flex min-h-11 cursor-pointer items-center justify-between font-semibold text-(--lab-fg)">
                <span id="lab-toc-title">{dict['lab.onThisPage']}</span>
                <span aria-hidden="true" className="transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <ol className="pb-2">
                {sections.map((section, index) => (
                  <li key={section.key}>
                    <a href={`#${section.key}`}>
                      <span>{number(index)}</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
            <div className="hidden lg:block">
              <p className="lab-label pt-10" aria-hidden="true">{dict['lab.onThisPage']}</p>
              <ol className="mt-3">
                {sections.map((section, index) => (
                  <li key={section.key}>
                    <a href={`#${section.key}`}>
                      <span>{number(index)}</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>

          <div className="min-w-0">
            {sections.map((section, index) => (
              <section key={section.key} id={section.key} aria-labelledby={`${section.key}-title`} className="lab-section">
                <p className="lab-section-num" aria-hidden="true">{number(index)}</p>
                <h2 id={`${section.key}-title`} className="mx-h3 mb-6 mt-2 text-(--lab-fg)">{section.title}</h2>
                {body[section.key]}
              </section>
            ))}
          </div>
        </div>
      </div>

      {experiment.related.length ? (
        <section aria-labelledby="lab-related" className="border-t border-(--lab-line) bg-(--lab-bg-2) py-16 lg:py-20">
          <div className="mx-container">
            <h2 id="lab-related" className="mx-h3 text-(--lab-fg)">{dict['lab.s.related']}</h2>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {experiment.related.map((item) => (
                <li key={item.slug}>
                  <ExperimentSlip
                    data={{ ...item, subjectSlug: item.categorySlug, subjectName: item.category, hasBench: item.simulation }}
                    href={`${p}/experiments/${item.slug}`}
                    benchLabel={dict['lab.hasBench']}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <div className="mx-container py-10">
        <Link href={`${p}/experiments`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-(--lab-fg-2) hover:text-(--lab-fg)">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {dict['lab.backToLab']}
        </Link>
      </div>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: text.title,
          description: text.summary,
          inLanguage: locale,
          url: `${siteOrigin()}${p}/experiments/${experiment.slug}`,
          image: hasCover ? `${siteOrigin()}${mediaUrl(experiment.coverKey)}` : undefined,
          totalTime: experiment.durationMinutes ? `PT${experiment.durationMinutes}M` : undefined,
          supply: materials.map((name) => ({ '@type': 'HowToSupply', name })),
          step: steps.map((step, index) => ({ '@type': 'HowToStep', position: index + 1, text: step })),
          publisher: { '@type': 'EducationalOrganization', name: dict['site.name'] },
        }}
      />
    </article>
  );
}
