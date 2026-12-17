'use client';

import { Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import type { LocaleCode } from '@/lib/constants';
import { NUMBER_TAG } from '@/components/meridian/story/format';
import { ExperimentSlip, type SlipData } from './experiment-slip';

export interface DiscoveryLabels {
  search: string;
  placeholder: string;
  subjects: string;
  all: string;
  benchOnly: string;
  results: string;
  result: string;
  noResults: string;
  noResultsHint: string;
  clear: string;
  bench: string;
}

export interface DiscoveryItem extends SlipData {
  /** Lower-case text searched by the filter (title, summary, subject). */
  haystack: string;
}

interface Props {
  locale: LocaleCode;
  items: DiscoveryItem[];
  subjects: Array<{ slug: string; name: string; count: number; countLabel: string }>;
  labels: DiscoveryLabels;
  initial: { q: string; subject: string; bench: boolean };
}

const normalise = (value: string) => value.toLocaleLowerCase().normalize('NFKC').trim();

/**
 * Search and subject filter over the published experiments. Filtering runs on
 * the client (the list is small and already rendered); the state is mirrored in
 * the address bar so a filtered view can be shared and survives a reload.
 */
export function LabDiscovery({ locale, items, subjects, labels, initial }: Props) {
  const id = useId();
  const [query, setQuery] = useState(initial.q);
  const [subject, setSubject] = useState(subjects.some((item) => item.slug === initial.subject) ? initial.subject : '');
  const [benchOnly, setBenchOnly] = useState(initial.bench);

  const results = useMemo(() => {
    const words = normalise(query).split(/\s+/).filter(Boolean);
    return items.filter(
      (item) =>
        (!subject || item.subjectSlug === subject) &&
        (!benchOnly || item.hasBench) &&
        words.every((word) => item.haystack.includes(word)),
    );
  }, [items, query, subject, benchOnly]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const set = (key: string, value: string) => (value ? params.set(key, value) : params.delete(key));
    set('q', query.trim());
    set('subject', subject);
    set('bench', benchOnly ? '1' : '');
    const next = `${window.location.pathname}${params.size ? `?${params}` : ''}${window.location.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, '', next);
    }
  }, [query, subject, benchOnly]);

  const filtered = Boolean(query.trim() || subject || benchOnly);
  const countText = results.length === 1 ? labels.result : labels.results.replace('{count}', new Intl.NumberFormat(NUMBER_TAG[locale]).format(results.length));

  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-end lg:gap-10">
        <div>
          <label htmlFor={`${id}-q`} className="lab-label block">
            {labels.search}
          </label>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-(--lab-fg-3)" aria-hidden="true" />
            <input
              id={`${id}-q`}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.placeholder}
              className="lab-input"
              autoComplete="off"
              enterKeyHint="search"
            />
          </div>
        </div>
        <div role="group" aria-label={labels.subjects}>
          <p className="lab-label" aria-hidden="true">
            {labels.subjects}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="lab-chip" aria-pressed={subject === ''} onClick={() => setSubject('')}>
              {labels.all}
            </button>
            {subjects.map((item) => (
              <button
                key={item.slug}
                type="button"
                data-subject={item.slug}
                className="lab-chip"
                aria-pressed={subject === item.slug}
                onClick={() => setSubject(subject === item.slug ? '' : item.slug)}
              >
                {item.name}
                <span className="lab-chip-count">{item.countLabel}</span>
              </button>
            ))}
            <button type="button" className="lab-chip" aria-pressed={benchOnly} onClick={() => setBenchOnly((value) => !value)}>
              {labels.benchOnly}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-(--lab-line) pt-5">
        <p className="lab-label" role="status" aria-live="polite">
          {countText}
        </p>
        {filtered ? (
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-1.5 text-[0.875rem] font-semibold text-(--lab-fg-2) hover:text-(--lab-fg)"
            onClick={() => {
              setQuery('');
              setSubject('');
              setBenchOnly(false);
            }}
          >
            <X className="size-4" aria-hidden="true" />
            {labels.clear}
          </button>
        ) : null}
      </div>

      {results.length ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((item) => (
            <li key={item.slug}>
              <ExperimentSlip data={item} href={`/${locale}/experiments/${item.slug}`} benchLabel={labels.bench} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="lab-panel mt-6 p-8 text-center">
          <p className="font-(family-name:--mx-font-display) text-[1.5rem] text-(--lab-fg)">{labels.noResults}</p>
          <p className="mx-auto mt-2 max-w-md text-(--lab-fg-2)">{labels.noResultsHint}</p>
          <button
            type="button"
            className="mx-btn mx-btn-primary mt-6"
            onClick={() => {
              setQuery('');
              setSubject('');
              setBenchOnly(false);
            }}
          >
            {labels.clear}
          </button>
        </div>
      )}
    </div>
  );
}
