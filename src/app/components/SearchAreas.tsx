'use client';

import { Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { SlidingNumber } from '@animate-ui/react/primitives/texts/sliding-number';
import {
  ReducedMotionConfig,
  scale,
  spring,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import type { AreaItem } from '../../types';
import type { Language } from '../../utils/i18n';
import { Reveal, ScrollRevealItem } from './MotionPrimitives';
import PracticeAreaLink from './PracticeAreaLink';

type Props = {
  items: Pick<AreaItem, 'id' | 'title' | 'description'>[];
  lang: Language;
  placeholder: string;
};

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function SearchAreasInner({ items, lang, placeholder }: Props) {
  const [query, setQuery] = useState('');
  const [urlInitialized, setUrlInitialized] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const english = lang === 'en';
  const label = english ? 'Search practice areas' : 'Buscar áreas de práctica';
  const reduce = useShouldReduceMotion();
  const reflow = useTempoTransition(spring.reflow);
  const fade = useTempoTransition(transition.fade);
  const press = useTempoTransition(spring.press);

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
      <Reveal variant="text" delay={60}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line pb-5">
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
              <AnimatePresence initial={false}>
                {query && (
                  <motion.button
                    key="clear-search"
                    type="button"
                    aria-label={english ? 'Clear search' : 'Limpiar búsqueda'}
                    initial={{ opacity: 0, transform: reduce ? 'scale(1)' : 'scale(0.8)' }}
                    animate={{ opacity: 1, transform: 'scale(1)' }}
                    exit={{ opacity: 0, transform: reduce ? 'scale(1)' : 'scale(0.8)', transition: fade }}
                    whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
                    transition={{ ...press, opacity: fade }}
                    className="absolute inset-y-0 right-0 grid min-w-11 cursor-pointer place-items-center text-ink-muted transition-colors hover:text-ink focus-visible:outline-offset-[-4px]"
                    onClick={() => {
                      setQuery('');
                      field.current?.focus();
                    }}
                  >
                    <X aria-hidden="true" size={18} />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>
          <p role="status" aria-atomic="true" className="inline-flex items-baseline gap-1.5 pb-1 text-sm tabular-nums">
            <SlidingNumber number={results.length} initiallyStable className="tabular-nums" />
            <span>{resultLabel}</span>
          </p>
        </div>
      </Reveal>
      {results.length === 0 ? (
        <motion.p
          key="no-practice-results"
          id="practice-results"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={fade}
          className="border-l-2 border-gold bg-parchment p-5 text-ink"
        >
          {english ? 'No areas match your search. Try “corporate”, “labour” or “tax”.' : 'No encontramos coincidencias. Pruebe con «corporativo», «laboral» o «tributario».'}
        </motion.p>
      ) : (
        <ul id="practice-results" className="grid border-b border-line md:grid-cols-2 md:gap-x-10">
          <AnimatePresence mode="popLayout" initial={false}>
            {results.map(({ id, title, description }, index) => (
              <motion.li
                key={id}
                layout
                initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.96, transition: fade }}
                transition={{ ...reflow, opacity: fade }}
                className="min-w-0 border-t border-line"
              >
                <ScrollRevealItem delay={(index % 2) * 0.08}>
                  <PracticeAreaLink
                    href={'/' + lang + '/areas/' + id}
                    title={title}
                    description={description}
                    heading="h3"
                    variant="editorial"
                  />
                </ScrollRevealItem>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

export default function SearchAreas(props: Props) {
  return (
    <ReducedMotionConfig>
      <SearchAreasInner {...props} />
    </ReducedMotionConfig>
  );
}
