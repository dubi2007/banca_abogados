'use client';

import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AreaItem } from '../../types';
import type { Language } from '../../utils/i18n';
import PracticeAreaLink from './PracticeAreaLink';

type Props = {
  items: Pick<AreaItem, 'id' | 'title' | 'description'>[];
  lang: Language;
  placeholder: string;
};

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export default function SearchAreas({ items, lang, placeholder }: Props) {
  const [query, setQuery] = useState('');
  const [urlInitialized, setUrlInitialized] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const english = lang === 'en';
  const label = english ? 'Search practice areas' : 'Buscar áreas de práctica';

  useEffect(() => {
    const syncQuery = () => {
      setQuery(new URLSearchParams(window.location.search).get('practiceAreaSearch') ?? '');
      setUrlInitialized(true);
    };
    syncQuery();
    window.addEventListener('popstate', syncQuery);
    return () => window.removeEventListener('popstate', syncQuery);
  }, []);

  useEffect(() => {
    if (!urlInitialized) return;
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set('practiceAreaSearch', query);
    else url.searchParams.delete('practiceAreaSearch');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [query, urlInitialized]);

  const terms = normalize(query.trim()).split(/\s+/);
  const results = items.filter(({ title, description }) => {
    const content = normalize(`${title} ${description}`);
    return terms.every((term) => content.includes(term));
  });
  const resultLabel = english
    ? (results.length === 1 ? 'practice area' : 'practice areas')
    : (results.length === 1 ? 'área de práctica' : 'áreas de práctica');

  return (
    <div>
      <div data-area-animate="section" className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line pb-5">
        <div role="search" aria-label={label} className="min-w-0 w-full sm:max-w-lg">
          <label htmlFor="practice-search" className="mb-2 block text-sm font-semibold text-ink">{label}</label>
          <div className="relative">
            <Search aria-hidden="true" size={18} strokeWidth={1.5} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-gold-dark" />
            <input
              ref={field}
              id="practice-search"
              type="search"
              aria-controls="practice-results"
              className="min-h-12 w-full rounded-md border border-line bg-parchment py-3 pr-12 pl-11 text-base text-ink placeholder:text-ink-muted [&::-webkit-search-cancel-button]:appearance-none"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={placeholder}
            />
            {query && (
              <button
                type="button"
                aria-label={english ? 'Clear search' : 'Limpiar búsqueda'}
                className="absolute inset-y-0 right-0 grid min-w-11 cursor-pointer place-items-center text-ink-muted hover:text-ink focus-visible:outline-offset-[-4px]"
                onClick={() => {
                  setQuery('');
                  field.current?.focus();
                }}
              >
                <X aria-hidden="true" size={18} />
              </button>
            )}
          </div>
        </div>
        <p role="status" aria-atomic="true" className="pb-1 text-sm">{results.length} {resultLabel}</p>
      </div>
      {results.length === 0 ? (
        <p id="practice-results" data-area-animate="section" className="border-l-2 border-gold bg-parchment p-5 text-ink">
          {english ? 'No areas match your search. Try “corporate”, “labour” or “tax”.' : 'No encontramos coincidencias. Pruebe con «corporativo», «laboral» o «tributario».'}
        </p>
      ) : (
        <ul id="practice-results" className="grid border-b border-line md:grid-cols-2 md:gap-x-10">
          {results.map(({ id, title, description }, index) => (
            <li key={id} data-area-animate="result" data-area-slot={index % 4} className="min-w-0 border-t border-line">
              <PracticeAreaLink
                href={'/' + lang + '/areas/' + id}
                title={title}
                description={description}
                heading="h3"
                variant="editorial"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
