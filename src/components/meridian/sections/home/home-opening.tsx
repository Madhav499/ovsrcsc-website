import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Award, FlaskConical } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { formatDate, startOfInstitutionDay } from '@/lib/dates';
import { isEventCategory } from '@/lib/event-categories';
import type { ReelSlide } from '@/server/public/reel';
import { BRAND_PHOTOS } from '@/components/meridian/media/brand-photos';
import { NUMBER_TAG } from '@/components/meridian/story/format';
import { PhotoReel, type ReelSlideData } from './photo-reel';

const DAY = 24 * 60 * 60 * 1000;

function toSlideData(slide: ReelSlide, locale: LocaleCode, dict: Dictionary, now: Date): ReelSlideData {
  let kicker: string[] = [];
  let badge: string | null = null;
  if (slide.kind === 'event') {
    const category = slide.category && isEventCategory(slide.category) ? dict[`event.category.${slide.category}` as keyof Dictionary] : null;
    kicker = [category, slide.date ? formatDate(slide.date, locale) : null].filter((part): part is string => Boolean(part));
    if (slide.date) {
      // Never present a future event as having happened, or a past one as upcoming.
      const end = slide.endDate ?? new Date(startOfInstitutionDay(slide.date).getTime() + DAY);
      if (slide.date > now) badge = dict['showcase.upcoming'];
      else if (end > now) badge = dict['showcase.ongoing'];
    }
    if (!badge && slide.featured) badge = dict['showcase.lead'];
  } else {
    kicker = [dict['showcase.photoArchive'], slide.date ? formatDate(slide.date, locale, { month: 'long', year: 'numeric' }) : null].filter(
      (part): part is string => Boolean(part),
    );
  }
  return {
    id: slide.id,
    storageKey: slide.storageKey,
    alt: slide.alt,
    caption: slide.caption,
    kind: slide.kind,
    title: slide.title,
    summary: slide.summary,
    kicker: kicker.join(' · '),
    badge,
    href: slide.href,
  };
}

/**
 * The homepage opening: who the centre is, in a few lines, beside a reel of
 * real photographs of its activities. The photographs are visible in the
 * first viewport on every screen size; there is no separate full-screen hero.
 */
export function HomeOpening({ locale, dict, slides }: { locale: LocaleCode; dict: Dictionary; slides: ReelSlide[] }) {
  const p = `/${locale}`;
  const now = new Date();
  const digits = new Intl.NumberFormat(NUMBER_TAG[locale], { minimumIntegerDigits: 2 });
  const data = slides.map((slide) => toSlideData(slide, locale, dict, now));

  return (
    <section aria-labelledby="opening-title" className="mx-surface-ivory relative overflow-hidden pt-(--mx-header-h)">
      <div aria-hidden="true" className="mx-gridlines pointer-events-none absolute inset-x-0 top-0 h-80 opacity-30 [mask-image:linear-gradient(180deg,#000,transparent)]" />
      <div className="mx-container relative grid gap-x-12 gap-y-6 pb-12 pt-6 sm:pt-8 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:pb-16 lg:pt-10">
        {/* Identity */}
        <div className="min-w-0 lg:col-span-5 lg:row-start-1 xl:col-span-4">
          <p className="mx-eyebrow">{dict['mx.home.heroEyebrow']}</p>
          <h1 id="opening-title" className="mt-4 lg:mt-6">
            <span className="mx-display block text-[clamp(2.3rem,1.5rem+2.6vw,4.4rem)] leading-[0.98]">{dict['mx.brand.familiar']}</span>
            <span className="mx-serif-accent mt-3 block max-w-[24ch] text-[clamp(1.05rem,0.95rem+0.5vw,1.35rem)] leading-snug text-(--mx-accent)">
              {dict['site.name']}
            </span>
          </h1>
          <p className="mt-4 max-w-[34rem] text-[0.9375rem] leading-relaxed text-(--mx-fg-2) sm:text-[1.0625rem] lg:mt-6">{dict['site.description']}</p>
        </div>

        {/* Photographs of the centre's activities */}
        <div className="min-w-0 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 xl:col-span-8 xl:col-start-5">
          {data.length ? (
            <PhotoReel
              slides={data}
              numbers={data.map((_, index) => digits.format(index + 1))}
              labels={{
                region: dict['reel.region'],
                prev: dict['reel.prev'],
                next: dict['reel.next'],
                pause: dict['reel.pause'],
                play: dict['reel.play'],
                show: dict['reel.show'],
                of: dict['reel.of'],
                openEvent: dict['showcase.readEvent'],
                openAlbum: dict['reel.openAlbum'],
              }}
            />
          ) : (
            // No published photographs yet: the centre itself, never an empty frame.
            <figure>
              <div className="relative h-[min(56vw,25rem)] overflow-hidden rounded-(--mx-radius-sm) sm:h-[min(52vw,30rem)] lg:h-[clamp(22rem,calc(100svh-var(--mx-header-h)-15.5rem),36rem)]">
                <Image src={BRAND_PHOTOS.centreFacade} alt={dict['mx.home.visitCaption']} fill priority sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" />
              </div>
              <figcaption className="mx-meta mt-3">{dict['mx.home.visitCaption']}</figcaption>
            </figure>
          )}
        </div>

        {/* Next steps and a verified distinction */}
        <div className="min-w-0 lg:col-span-5 lg:row-start-2 lg:mt-4 lg:self-start xl:col-span-4">
          <div className="flex flex-wrap gap-3">
            <Link href={`${p}/visit`} className="mx-btn mx-btn-primary">
              {dict['home.ctaSecondary']}
              <ArrowRight className="mx-btn-icon" aria-hidden="true" />
            </Link>
            <Link href={`${p}/experiments`} className="mx-btn mx-btn-ghost">
              <FlaskConical className="size-4" aria-hidden="true" />
              {dict['mx.home.ctaLab']}
            </Link>
          </div>
          <p className="mt-6 flex max-w-md items-start gap-3 text-[0.8125rem] leading-relaxed text-(--mx-fg-3)">
            <Award className="mt-0.5 size-4 shrink-0 text-(--mx-brass-ink)" aria-hidden="true" />
            {dict['mx.home.heroAward']}
          </p>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[0.875rem] font-semibold">
            <a href="#home-intro" className="inline-flex min-h-11 items-center text-(--mx-fg-2) underline decoration-(--mx-line-strong) underline-offset-4 hover:text-(--mx-fg)">
              {dict['mx.home.ctaCentre']}
            </a>
            <Link href={`${p}/gallery`} className="inline-flex min-h-11 items-center text-(--mx-fg-2) underline decoration-(--mx-line-strong) underline-offset-4 hover:text-(--mx-fg)">
              {dict['showcase.gallery']}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
