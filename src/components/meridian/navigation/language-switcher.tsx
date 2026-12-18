'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LOCALES, LOCALE_LABELS, type LocaleCode } from '@/lib/constants';
import { switchLocalePath } from '@/i18n';
import { cn } from '@/lib/utils';

const SHORT_LABELS: Record<LocaleCode, string> = { en: 'EN', gu: 'ગુ', hi: 'हि' };

interface LanguageSwitcherProps {
  currentLocale: LocaleCode;
  label: string;
  /** 'short' shows EN · ગુ · हि; 'full' shows the native language names. */
  display?: 'short' | 'full';
  className?: string;
}

/**
 * Switches to the equivalent route in another language, keeping the query
 * string. The links render identically on the server and the client (no
 * useSearchParams, so no Suspense boundary that can stream in late and break
 * hydration on a slow connection); the query is added when the link is used.
 */
export function LanguageSwitcher({
  currentLocale,
  label,
  display = 'short',
  className,
}: LanguageSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div role="group" aria-label={label} className={cn('mx-lang', className)}>
      {LOCALES.map((locale) => {
        const href = switchLocalePath(pathname, locale);
        const active = locale === currentLocale;
        return (
          <Link
            key={locale}
            href={href}
            hrefLang={LOCALE_LABELS[locale].htmlLang}
            lang={LOCALE_LABELS[locale].htmlLang}
            aria-current={active ? 'true' : undefined}
            // The accessible name begins with the visible abbreviation (WCAG 2.5.3), e.g. "EN · English".
            aria-label={display === 'full' ? undefined : `${SHORT_LABELS[locale]} · ${LOCALE_LABELS[locale].native}`}
            title={LOCALE_LABELS[locale].native}
            scroll={false}
            onClick={(event) => {
              const query = window.location.search;
              if (!query || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
              event.preventDefault();
              router.push(`${href}${query}`, { scroll: false });
            }}
          >
            {display === 'full' ? LOCALE_LABELS[locale].native : SHORT_LABELS[locale]}
          </Link>
        );
      })}
    </div>
  );
}
