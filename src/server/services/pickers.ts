import 'server-only';
import { db } from '@/lib/db';
import { isImageKey } from '@/lib/media';
import { assertPermission, type Actor } from '@/server/auth/actor';
import type { Permission } from '@/lib/permissions';

export interface PickerOption {
  value: string;
  label: string;
}

/**
 * Library images for cover pickers (newest first). Only the key and title are
 * exposed; any editor allowed to manage the calling module may choose them.
 */
export async function listImageOptions(actor: Actor, permission: Permission, limit = 160): Promise<PickerOption[]> {
  assertPermission(actor, permission);
  const media = await db.mediaAsset.findMany({
    where: { kind: 'IMAGE', archivedAt: null },
    select: { storageKey: true, title: true },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
  return media
    .filter((item) => isImageKey(item.storageKey))
    .map((item) => ({ value: item.storageKey, label: item.title || item.storageKey }));
}

/** Gallery albums an event can be linked to (title, status and photo count shown to the editor). */
export async function listAlbumOptions(actor: Actor): Promise<PickerOption[]> {
  assertPermission(actor, 'event.view');
  const albums = await db.galleryAlbum.findMany({
    where: { status: { not: 'ARCHIVED' } },
    select: {
      id: true,
      slug: true,
      status: true,
      translations: { where: { locale: 'EN' }, select: { title: true } },
      _count: { select: { items: true } },
    },
    orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
    take: 200,
  });
  return albums.map((album) => ({
    value: album.id,
    label: `${album.translations[0]?.title ?? album.slug} · ${album._count.items} photos${album.status === 'PUBLISHED' ? '' : ` · ${album.status.toLowerCase()}`}`,
  }));
}
