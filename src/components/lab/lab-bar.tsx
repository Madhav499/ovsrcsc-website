import Link from 'next/link';
import { ArrowLeft, FlaskConical } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface Crumb {
  label: string;
  href?: string;
}

/**
 * The lab's own navigation strip: where you are inside the Science Lab, and
 * a permanent way back to the main website.
 */
export function LabBar({ locale, dict, crumbs = [] }: { locale: LocaleCode; dict: Dictionary; crumbs?: Crumb[] }) {
  const all: Crumb[] = [{ label: dict['lab.name'], href: `/${locale}/experiments` }, ...crumbs];
  return (
    <div className="lab-bar relative z-10">
      <div className="mx-container flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2">
        <nav aria-label={dict['lab.breadcrumb']} className="min-w-0 flex-1">
          <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem]">
            {all.map((crumb, index) => {
              const last = index === all.length - 1;
              // On phones the current page is named by its heading; the trail keeps to one line.
              const hideOnPhone = last && index > 0;
              return (
                <li key={`${crumb.label}-${index}`} className={cn('flex min-w-0 items-center gap-2', hideOnPhone && 'max-sm:hidden')}>
                  {index === 0 ? <FlaskConical className="size-4 shrink-0 text-(--lab-signal)" aria-hidden="true" /> : null}
                  {crumb.href && !last ? (
                    <Link href={crumb.href} className="inline-flex min-h-11 items-center font-semibold text-(--lab-fg-2) hover:text-(--lab-fg)">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span aria-current={last ? 'page' : undefined} className="inline-flex min-h-11 min-w-0 items-center truncate font-semibold text-(--lab-fg)">
                      {crumb.label}
                    </span>
                  )}
                  {!last ? (
                    <span aria-hidden="true" className={cn('text-(--lab-fg-3)', index === all.length - 2 && index > 0 && 'max-sm:hidden')}>
                      /
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </nav>
        <Link href={`/${locale}`} className="inline-flex min-h-11 items-center gap-2 text-[0.8125rem] font-semibold text-(--lab-fg-2) hover:text-(--lab-fg)">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {dict['lab.backToSite']}
        </Link>
      </div>
    </div>
  );
}
