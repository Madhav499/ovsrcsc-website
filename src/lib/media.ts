export function mediaUrl(key: string | null | undefined): string {
  if (!key) return '';
  const base = (process.env.MEDIA_PUBLIC_BASE_URL ?? '/media').replace(/\/$/, '');
  const encoded = key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${base}/${encoded}`;
}

/**
 * Storage key typed or picked in the admin: an optional "/media/" prefix is
 * removed. Returns null when empty and undefined when the value is not a
 * plain storage key (a URL, an absolute path or a traversal).
 */
export function normalizeMediaKey(value: string | null | undefined): string | null | undefined {
  const key = value?.trim().replace(/^\/?media\//, '') ?? '';
  if (!key) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(key) || key.includes('..') || key.startsWith('/') || key.includes('\\')) {
    return undefined;
  }
  return key.slice(0, 500);
}

export function isImageKey(key: string | null | undefined): boolean {
  if (!key) return false;
  return /\.(jpe?g|png|webp|gif)$/i.test(key);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
