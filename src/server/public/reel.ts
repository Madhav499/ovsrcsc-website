import 'server-only';
import { db } from '@/lib/db';
import type { LocaleCode } from '@/lib/constants';
import { isImageKey } from '@/lib/media';
import { repairText } from '@/lib/meridian/text';
import { translatedCaptions } from '@/components/meridian/gallery/archive-data';
import { contentExcerpt, getPublishedTranslation, isFallbackTranslation } from './content';

/** One photograph in the homepage reel, with the activity it belongs to. */
export interface ReelSlide {
  /** Stable key: activity + media. */
  id: string;
  storageKey: string;
  width: number | null;
  height: number | null;
  alt: string;
  /** The photo's own caption from the gallery, if the editor wrote one. */
  caption: string | null;
  /** The activity: an event, or an album with no event. */
  kind: 'event' | 'album';
  title: string;
  summary: string;
  date: Date | null;
  endDate: Date | null;
  category: string | null;
  href: string;
  featured: boolean;
  isFallback: boolean;
}

interface Activity {
  key: string;
  slides: ReelSlide[];
}

type AlbumItem = {
  mediaId: string;
  caption: string | null;
  altText: string | null;
  media: { storageKey: string; width: number | null; height: number | null; altText: string; title: string };
};

const ITEMS = {
  where: { media: { isPublic: true, archivedAt: null, kind: 'IMAGE' as const } },
  select: {
    mediaId: true,
    caption: true,
    altText: true,
    media: { select: { storageKey: true, width: true, height: true, altText: true, title: true } },
  },
  orderBy: { sortOrder: 'asc' as const },
};

/**
 * Photographs for the homepage opening, all from published CMS records:
 * the featured event first, then recent events (cover + album photos), then
 * published albums not attached to an event. Activities are interleaved so
 * the reel shows the variety of the centre's work rather than one album in a
 * row. Drafts, archived records and private or archived media never appear;
 * anything that is not an image file is skipped.
 */
export async function getHomeReel(locale: LocaleCode, max = 12): Promise<ReelSlide[]> {
  const now = new Date();
  const [events, albums] = await Promise.all([
    db.event.findMany({
      where: {
        status: 'PUBLISHED',
        translations: { some: {} },
        OR: [{ featured: true }, { startAt: { lte: now } }],
      },
      include: {
        translations: true,
        album: { select: { id: true, slug: true, status: true, coverKey: true, items: ITEMS } },
      },
      orderBy: [{ featured: 'desc' }, { startAt: 'desc' }],
      take: 8,
    }),
    db.galleryAlbum.findMany({
      where: { status: 'PUBLISHED', translations: { some: {} }, events: { none: { status: 'PUBLISHED' } } },
      include: { translations: true, items: ITEMS },
      orderBy: [{ eventDate: { sort: 'desc', nulls: 'last' } }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
      take: 8,
    }),
  ]);

  const albumIds = [
    ...albums.map((album) => album.id),
    ...events.flatMap((event) => (event.album?.status === 'PUBLISHED' ? [event.album.id] : [])),
  ];
  const captions = await translatedCaptions(albumIds, locale);
  const photo = (albumId: string, item: AlbumItem, fallbackAlt: string) => {
    const translated = captions.get(`${albumId}:${item.mediaId}`);
    return {
      storageKey: item.media.storageKey,
      width: item.media.width,
      height: item.media.height,
      alt: repairText(translated?.alt ?? item.altText ?? item.media.altText) || fallbackAlt,
      caption: repairText(translated?.caption ?? item.caption) || null,
    };
  };

  const activities: Activity[] = [];

  for (const event of events) {
    const translation = getPublishedTranslation(event.translations, locale);
    if (!translation) continue;
    const album = event.album?.status === 'PUBLISHED' ? event.album : null;
    const title = repairText(translation.title);
    const base = {
      kind: 'event' as const,
      title,
      summary: repairText(translation.summary?.trim() || contentExcerpt(translation.description, 180)),
      date: event.startAt,
      endDate: event.endAt,
      category: event.category,
      href: `/${locale}/events/${event.slug}`,
      featured: event.featured,
      isFallback: isFallbackTranslation(translation, locale),
    };
    const photos: Array<ReturnType<typeof photo>> = [];
    if (event.coverKey) photos.push({ storageKey: event.coverKey, width: null, height: null, alt: title, caption: null });
    if (album) for (const item of album.items) photos.push(photo(album.id, item, title));
    activities.push({ key: `event-${event.id}`, slides: toSlides(`event-${event.id}`, photos, base, max) });
  }

  for (const album of albums) {
    const translation = getPublishedTranslation(album.translations, locale);
    if (!translation) continue;
    const title = repairText(translation.title);
    const base = {
      kind: 'album' as const,
      title,
      summary: translation.description ? repairText(contentExcerpt(translation.description, 180)) : '',
      date: album.eventDate,
      endDate: null,
      category: null,
      featured: false,
      isFallback: isFallbackTranslation(translation, locale),
    };
    // Each album photo opens the gallery's viewing room on that very photograph.
    const photos = album.items.map((item) => ({
      ...photo(album.id, item, title),
      href: `/${locale}/gallery/${album.slug}?photo=${item.mediaId}`,
    }));
    const slides = toSlides(`album-${album.id}`, photos, { ...base, href: `/${locale}/gallery/${album.slug}` }, max);
    activities.push({ key: `album-${album.id}`, slides });
  }

  // Interleave: the first photo of every activity, then the second of each, …
  // (with many activities the reel shows variety; with few, more of each).
  // One activity never fills the reel while others are waiting.
  const cap = activities.length > 1 ? Math.max(3, Math.ceil(max / activities.length)) : max;
  const reel: ReelSlide[] = [];
  const seen = new Set<string>();
  for (let round = 0; round < cap && reel.length < max; round += 1) {
    for (const activity of activities) {
      const slide = activity.slides[round];
      if (!slide || seen.has(slide.storageKey)) continue;
      seen.add(slide.storageKey);
      reel.push(slide);
      if (reel.length >= max) break;
    }
  }
  return reel;
}

const usable = (item: { storageKey: string }) => isImageKey(item.storageKey);

function toSlides(
  key: string,
  photos: Array<{ storageKey: string; width: number | null; height: number | null; alt: string; caption: string | null; href?: string }>,
  base: Omit<ReelSlide, 'id' | 'storageKey' | 'width' | 'height' | 'alt' | 'caption'>,
  limit: number,
): ReelSlide[] {
  const unique = photos
    .filter((item, index, all) => usable(item) && all.findIndex((other) => other.storageKey === item.storageKey) === index)
    // Camera photographs (JPEG/WebP) before graphics (PNG slides, posters); otherwise the editor's order.
    .map((item, order) => ({ item, order, graphic: /\.(png|gif)$/i.test(item.storageKey) ? 1 : 0 }))
    .sort((a, b) => a.graphic - b.graphic || a.order - b.order)
    .map(({ item }) => item);
  return unique.slice(0, limit).map(({ href, ...item }) => ({ ...base, ...item, href: href ?? base.href, id: `${key}:${item.storageKey}` }));
}
