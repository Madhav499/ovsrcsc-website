import Link from 'next/link';
import { ArrowRight, Images } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { formatDate, startOfInstitutionDay } from '@/lib/dates';
import { isImageKey } from '@/lib/media';
import { isEventCategory } from '@/lib/event-categories';
import { cn } from '@/lib/utils';
import type { ActivityShowcase, PublicEvent, ShowcaseAlbum } from '@/server/public/queries';
import { CmsImage } from '@/components/meridian/media/cms-image';
import { SectionHeading } from '@/components/meridian/primitives/section-heading';
import { Reveal } from '@/components/meridian/motion/reveal';
import { NUMBER_TAG } from '@/components/meridian/story/format';

type Item = ({ kind: 'event' } & PublicEvent) | ShowcaseAlbum;

interface Story {
  key: string;
  href: string;
  title: string;
  summary: string;
  imageKey: string | null;
  kicker: string;
  /** "Upcoming" / "On now" for events that have not finished; never shown for past ones. */
  status: string | null;
  date: string;
  linkLabel: string;
  photos: string | null;
}

function toStory(item: Item, locale: LocaleCode, dict: Dictionary, now: Date): Story {
  const number = new Intl.NumberFormat(NUMBER_TAG[locale]);
  const photos = (count: number) => (count > 0 ? dict['showcase.photos'].replace('{count}', number.format(count)) : null);
  if (item.kind === 'album') {
    return {
      key: `album-${item.id}`,
      href: `/${locale}/gallery/${item.slug}`,
      title: item.title,
      summary: item.summary,
      imageKey: item.imageKey,
      kicker: dict['showcase.photoArchive'],
      status: null,
      date: item.date ? formatDate(item.date, locale, { month: 'long', year: 'numeric' }) : '',
      linkLabel: dict['showcase.viewPhotos'],
      photos: photos(item.photoCount),
    };
  }
  // An event is "on now" from its start until its end (or the end of its start day).
  const end = item.endAt ?? new Date(startOfInstitutionDay(item.startAt).getTime() + 24 * 60 * 60 * 1000);
  const status = item.startAt > now ? dict['showcase.upcoming'] : end > now ? dict['showcase.ongoing'] : null;
  const category = item.category && isEventCategory(item.category) ? dict[`event.category.${item.category}` as keyof Dictionary] : item.sectionName;
  return {
    key: `event-${item.id}`,
    href: `/${locale}/events/${item.slug}`,
    title: item.title,
    summary: item.summary,
    imageKey: item.imageKey,
    kicker: category,
    status,
    date: formatDate(item.startAt, locale),
    linkLabel: dict['showcase.readEvent'],
    photos: item.album ? photos(item.album.photoCount) : null,
  };
}

/** Designed stand-in when an activity has no photograph yet: never a broken or empty frame. */
function NoPhoto({ story, label, large }: { story: Story; label: string; large?: boolean }) {
  return (
    <div aria-hidden="true" className="mx-surface-mineral absolute inset-0 flex flex-col justify-between overflow-hidden p-5 sm:p-7">
      <div className="mx-gridlines pointer-events-none absolute inset-0 opacity-50" />
      <p className="mx-mono-label relative">{story.kicker}</p>
      <div className="relative">
        <p className={cn('mx-serif-accent leading-none text-(--mx-accent)', large ? 'text-[clamp(2.5rem,1.5rem+4vw,4.5rem)]' : 'text-[2rem]')}>{story.date || label}</p>
        <p className="mx-mono-label mt-3">{label}</p>
      </div>
    </div>
  );
}

function Meta({ story }: { story: Story }) {
  return (
    <p className="mx-mono-label flex flex-wrap items-center gap-x-3 gap-y-1">
      {story.status ? (
        <span className="rounded-(--mx-radius-xs) bg-(--mx-mineral) px-2 py-0.5 text-(--mx-ivory)">{story.status}</span>
      ) : null}
      <span className="text-(--mx-accent)">{story.kicker}</span>
      {story.date ? (
        <>
          <span aria-hidden="true">·</span>
          <span>{story.date}</span>
        </>
      ) : null}
    </p>
  );
}

/** The lead story; `solo` lays image and text side by side when nothing else is published. */
function Lead({ story, dict, solo }: { story: Story; dict: Dictionary; solo?: boolean }) {
  return (
    <article className={cn('group relative', solo && 'lg:grid lg:grid-cols-12 lg:items-center lg:gap-12')}>
      <div className={cn('relative aspect-[4/3] overflow-hidden rounded-(--mx-radius-sm) bg-(--mx-stone) sm:aspect-[3/2]', solo && 'lg:col-span-7')}>
        {story.imageKey && isImageKey(story.imageKey) ? (
          <CmsImage
            storageKey={story.imageKey}
            alt=""
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="transition-transform duration-700 ease-(--mx-ease-out) motion-safe:group-hover:scale-[1.03]"
          />
        ) : (
          <NoPhoto story={story} label={dict['showcase.noPhoto']} large />
        )}
        {story.photos ? (
          <span className="mx-mono-label absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-(--mx-radius-xs) bg-(--mx-charcoal)/80 px-2 py-1 text-(--mx-ivory)">
            <Images className="size-3.5" aria-hidden="true" />
            {story.photos}
          </span>
        ) : null}
      </div>
      <div className={cn('mt-6 max-w-2xl', solo && 'lg:col-span-5 lg:mt-0')}>
        <Meta story={story} />
        <h3 className="mx-h2 mt-4 text-balance">
          <Link href={story.href} className="after:absolute after:inset-0 hover:underline hover:decoration-(--mx-mark) hover:decoration-1 hover:underline-offset-[0.18em]">
            {story.title}
          </Link>
        </h3>
        {story.summary ? <p className="mx-body-lg mt-4 line-clamp-3">{story.summary}</p> : null}
        <p className="mt-5 inline-flex items-center gap-2 text-[0.9375rem] font-semibold text-(--mx-accent)">
          {story.linkLabel}
          <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </p>
      </div>
    </article>
  );
}

function Secondary({ story, dict, compact }: { story: Story; dict: Dictionary; compact?: boolean }) {
  return (
    <article className={cn('group relative grid gap-4', compact ? 'grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start sm:gap-5' : 'grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start sm:gap-5 lg:grid-cols-1')}>
      <div className={cn('relative overflow-hidden rounded-(--mx-radius-sm) bg-(--mx-stone)', compact ? 'aspect-[4/3]' : 'aspect-[4/3] lg:aspect-[16/10]')}>
        {story.imageKey && isImageKey(story.imageKey) ? (
          <CmsImage
            storageKey={story.imageKey}
            alt=""
            sizes={compact ? '(min-width: 1024px) 16vw, 40vw' : '(min-width: 1024px) 34vw, 40vw'}
            className="transition-transform duration-700 ease-(--mx-ease-out) motion-safe:group-hover:scale-[1.04]"
          />
        ) : (
          <NoPhoto story={story} label={dict['showcase.noPhoto']} />
        )}
      </div>
      <div className="min-w-0">
        <Meta story={story} />
        <h3 className={cn('mt-2.5 text-balance', compact ? 'mx-h4' : 'mx-h3')}>
          <Link href={story.href} className="after:absolute after:inset-0 hover:underline hover:decoration-(--mx-mark) hover:decoration-1 hover:underline-offset-[0.18em]">
            {story.title}
          </Link>
        </h3>
        {story.summary && !compact ? <p className="mt-2 line-clamp-2 text-[0.9375rem] leading-relaxed text-(--mx-fg-2) max-sm:hidden">{story.summary}</p> : null}
        {story.photos ? <p className="mx-meta mt-2">{story.photos}</p> : null}
      </div>
    </article>
  );
}

/**
 * "Latest events & activities": an editorial front page fed by the CMS. The
 * lead story is the editor's featured event (or the latest one); the others
 * are recent events, then photo albums not attached to an event.
 */
export function HomeShowcase({ locale, dict, showcase, index }: { locale: LocaleCode; dict: Dictionary; showcase: ActivityShowcase; index?: string }) {
  const now = new Date();
  const p = `/${locale}`;
  const items: Item[] = [
    ...(showcase.featured ? [{ kind: 'event' as const, ...showcase.featured }] : []),
    ...showcase.recent,
  ];
  const stories = items.map((item) => toStory(item, locale, dict, now));
  const [lead, ...rest] = stories;
  const side = rest.slice(0, 2);
  const more = rest.slice(2, 4);

  return (
    <section id="latest" aria-labelledby="home-showcase-title" className="mx-surface-ivory mx-section scroll-mt-(--mx-header-h)">
      <div className="mx-container">
        <SectionHeading
          id="home-showcase-title"
          index={index}
          eyebrow={dict['showcase.eyebrow']}
          title={dict['showcase.title']}
          accent={dict['showcase.titleAccent']}
          align="split"
          intro={<p>{dict['showcase.intro']}</p>}
          action={
            <div className="flex flex-wrap gap-3">
              <Link href={`${p}/events`} className="mx-btn mx-btn-ink">
                {dict['showcase.allEvents']}
                <ArrowRight className="mx-btn-icon" aria-hidden="true" />
              </Link>
              <Link href={`${p}/gallery`} className="mx-btn mx-btn-ghost">
                {dict['showcase.gallery']}
              </Link>
            </div>
          }
        />

        {lead ? (
          <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-12 lg:gap-x-12">
            <Reveal className={side.length ? 'lg:col-span-7' : 'lg:col-span-12'}>
              <Lead story={lead} dict={dict} solo={side.length === 0} />
            </Reveal>
            {side.length ? (
              <div className="grid content-start gap-8 lg:col-span-5 lg:border-l lg:border-(--mx-line) lg:pl-12">
                {side.map((story) => (
                  <Reveal key={story.key}>
                    <Secondary story={story} dict={dict} />
                  </Reveal>
                ))}
              </div>
            ) : null}
            {more.length ? (
              <div className="grid gap-8 border-t border-(--mx-line) pt-10 sm:grid-cols-2 lg:col-span-12">
                {more.map((story) => (
                  <Reveal key={story.key}>
                    <Secondary story={story} dict={dict} compact />
                  </Reveal>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-12 rounded-(--mx-radius-sm) border border-dashed border-(--mx-line-strong) p-8 sm:p-12">
            <p className="mx-h3">{dict['showcase.emptyTitle']}</p>
            <p className="mt-3 max-w-2xl text-(--mx-fg-2)">{dict['showcase.emptyText']}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`${p}/events`} className="mx-btn mx-btn-ink">
                {dict['showcase.allEvents']}
              </Link>
              <Link href={`${p}/gallery`} className="mx-btn mx-btn-ghost">
                {dict['showcase.gallery']}
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
