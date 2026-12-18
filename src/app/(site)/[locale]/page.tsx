import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { localeAlternates } from '@/lib/meridian/site';
import { getSiteSettings } from '@/server/services/settings';
import { getFeaturedProgrammes } from '@/server/services/pages';
import {
  getActiveNotices,
  getActivityShowcase,
  getGalleryHighlights,
  getPublishedBlogPosts,
  getUpcomingEvents,
} from '@/server/public/queries';
import { getPublishedExperiments, isExperimentPublished } from '@/server/public/experiments';
import { HomeHero } from '@/components/meridian/sections/home/home-hero';
import { HomeShowcase } from '@/components/meridian/sections/home/home-showcase';
import { HomeIntro } from '@/components/meridian/sections/home/home-intro';
import { HomeGlance } from '@/components/meridian/sections/home/home-glance';
import { HomeExperiences } from '@/components/meridian/sections/home/home-experiences';
import { HomeEvents } from '@/components/meridian/sections/home/home-events';
import { HomeDiscovery } from '@/components/meridian/sections/home/home-discovery';
import { HomeInsights } from '@/components/meridian/sections/home/home-insights';
import { HomeGallery } from '@/components/meridian/sections/home/home-gallery';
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

  const [settings, notices, upcoming, showcase, gallery, programmes, posts, experiments, hasPendulum] = await Promise.all([
    getSiteSettings(),
    getActiveNotices(locale, 4),
    getUpcomingEvents(locale, 4),
    getActivityShowcase(locale, 4),
    getGalleryHighlights(7),
    getFeaturedProgrammes(locale),
    getPublishedBlogPosts(locale, 4),
    getPublishedExperiments(locale, 3),
    isExperimentPublished('simple-pendulum'),
  ]);

  // Editorial numbering runs in reading order; sections without content are skipped.
  let count = 0;
  const next = () => String((count += 1)).padStart(2, '0');

  /*
   * Visitor-first order: what the centre is → what has just happened there →
   * who it is and what it offers (facilities, the Science Lab, programmes) →
   * what is coming up → the archive → how to visit. The pendulum and noon-Sun
   * experiments now live in the Science Lab (/experiments).
   */
  return (
    <>
      <ScrollProgress />
      <HomeHero locale={locale} dict={dict} nextEvent={upcoming[0] ?? null} latestNotice={notices[0] ?? null} />
      <JournalThread>
        <HomeShowcase locale={locale} dict={dict} showcase={showcase} index={next()} />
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
        <HomeDiscovery locale={locale} dict={dict} index={next()} />
        {posts.length ? <HomeInsights locale={locale} dict={dict} posts={posts} index={next()} /> : null}
        {gallery.length ? <HomeGallery locale={locale} dict={dict} items={gallery} index={next()} /> : null}
        <HomeNotices locale={locale} dict={dict} notices={notices} index={next()} />
        <HomeVisit locale={locale} dict={dict} settings={settings} index={next()} />
      </JournalThread>
    </>
  );
}
