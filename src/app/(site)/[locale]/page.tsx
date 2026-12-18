import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { localeAlternates } from '@/lib/meridian/site';
import { getSiteSettings } from '@/server/services/settings';
import { getFeaturedProgrammes } from '@/server/services/pages';
import {
  getActiveNotices,
  getActivityShowcase,
  getPublishedBlogPosts,
  getUpcomingEvents,
} from '@/server/public/queries';
import { getPublishedExperiments, isExperimentPublished } from '@/server/public/experiments';
import { getHomeReel } from '@/server/public/reel';
import { HomeOpening } from '@/components/meridian/sections/home/home-opening';
import { HomeShowcase } from '@/components/meridian/sections/home/home-showcase';
import { HomeIntro } from '@/components/meridian/sections/home/home-intro';
import { HomeGlance } from '@/components/meridian/sections/home/home-glance';
import { HomeExperiences } from '@/components/meridian/sections/home/home-experiences';
import { HomeEvents } from '@/components/meridian/sections/home/home-events';
import { HomeInsights } from '@/components/meridian/sections/home/home-insights';
import { HomeNotices } from '@/components/meridian/sections/home/home-notices';
import { HomeVisit } from '@/components/meridian/sections/home/home-visit';
import { HomeLabs } from '@/components/meridian/sections/home/home-labs';
import { HomeLabTeaser } from '@/components/meridian/sections/home/home-lab-teaser';
import { ScrollProgress } from '@/components/meridian/story/scroll-progress';
import { JournalThread } from '@/components/meridian/journal/journal-thread';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return {
    description: dict['meta.homeDescription'],
    alternates: localeAlternates(locale, ''),
  };
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: LocaleCode = rawLocale;
  const dict = getDictionary(locale);

  const [settings, notices, upcoming, showcase, reel, programmes, posts, experiments, hasPendulum] = await Promise.all([
    getSiteSettings(),
    getActiveNotices(locale, 4),
    getUpcomingEvents(locale, 4),
    getActivityShowcase(locale, 4),
    getHomeReel(locale, 12),
    getFeaturedProgrammes(locale),
    getPublishedBlogPosts(locale, 4),
    getPublishedExperiments(locale, 3),
    isExperimentPublished('simple-pendulum'),
  ]);

  // Editorial numbering runs in reading order; sections without content are skipped.
  let count = 0;
  const next = () => String((count += 1)).padStart(2, '0');

  /*
   * Institution first: the opening pairs who the centre is with a reel of real
   * activity photographs (no separate full-screen hero). Then its purpose and
   * history, laboratories, the Science Lab, programmes, what is coming up,
   * previous activities, and how to visit.
   */
  return (
    <>
      <ScrollProgress />
      <HomeOpening locale={locale} dict={dict} slides={reel} />
      {/*
        Its own hydration boundary: on a slow connection React can hydrate the
        header and opening while the rest of the page's data is still
        streaming, instead of failing and re-rendering the whole page.
      */}
      <Suspense fallback={null}>
      <JournalThread>
        <HomeIntro locale={locale} dict={dict} index={next()} />
        <HomeGlance locale={locale} dict={dict} index={next()} />
        <HomeLabs locale={locale} dict={dict} index={next()} pendulumHref={hasPendulum ? `/${locale}/experiments/simple-pendulum` : null} />
        {experiments.length ? <HomeLabTeaser locale={locale} dict={dict} experiments={experiments} index={next()} /> : null}
        <HomeExperiences locale={locale} dict={dict} programmes={programmes} index={next()} />
        {upcoming.length ? (
          <HomeEvents
            locale={locale}
            dict={dict}
            events={upcoming}
            externalCalendar={settings.external.upcomingEvents}
            index={next()}
          />
        ) : null}
        <HomeShowcase locale={locale} dict={dict} showcase={showcase} index={next()} />
        {posts.length ? <HomeInsights locale={locale} dict={dict} posts={posts} index={next()} /> : null}
        <HomeNotices locale={locale} dict={dict} notices={notices} index={next()} />
        <HomeVisit locale={locale} dict={dict} settings={settings} index={next()} />
      </JournalThread>
      </Suspense>
    </>
  );
}
