'use client';

import { ArrowUpRight, ChevronDown, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SlidingNumber } from '@animate-ui/react/primitives/texts/sliding-number';
import {
  ReducedMotionConfig,
  scale,
  spring,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import type directory from '../../data/directorio.json';
import type { Language } from '../../utils/i18n';
import { HeroBackdrop, PressLink, Reveal, ScrollRevealItem } from './MotionPrimitives';

const emptyFilters = { category: 'todos', area: 'todos', location: 'todos', name: '' };

function getFilterValue(params: URLSearchParams, key: string, options: { id: string }[]) {
  const value = params.get(key);
  return value && options.some((option) => option.id === value) ? value : 'todos';
}

function normalizeName(name: string) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function initialsFor(name: string) {
  const words = name.trim().split(/\s+/);
  return words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2);
}

function DirectoryFiltersInner({ data, lang, preview = false }: { data: typeof directory; lang: Language; preview?: boolean }) {
  const [filters, setFilters] = useState(emptyFilters);
  const [urlInitialized, setUrlInitialized] = useState(false);
  const english = lang === 'en';
  const reduce = useShouldReduceMotion();
  const reflow = useTempoTransition(spring.reflow);
  const fade = useTempoTransition(transition.fade);
  const press = useTempoTransition(spring.press);

  const selects = [
    { key: 'category', label: english ? 'Category' : 'Categoría', options: data.filters.categories },
    { key: 'area', label: english ? 'Practice area' : 'Área de práctica', options: data.filters.areas },
    { key: 'location', label: english ? 'Location' : 'Sede', options: data.filters.locations },
  ] as const;
  const terms = normalizeName(filters.name).trim().split(/\s+/);
  const active = filters.name !== '' || selects.some(({ key }) => filters[key] !== 'todos');
  const members = data.members.filter((member) =>
    selects.every(({ key }) => filters[key] === 'todos' || member[key] === filters[key]) &&
    terms.every((term) => normalizeName(member.name).includes(term)),
  );
  const count = english
    ? (members.length === 1 ? 'profile' : 'profiles')
    : (members.length === 1 ? 'perfil' : 'perfiles');
  const Title = preview ? 'h2' : 'h1';
  const field = 'min-h-11 min-w-0 w-full rounded-lg border px-3 py-2 text-base font-normal hover:border-gold ' +
    (preview ? 'border-line bg-paper text-ink shadow-sm' : 'border-white/65 bg-black/35 text-white focus-visible:outline-gold');
  const clearLabel = english ? 'Clear filters' : 'Limpiar filtros';

  useEffect(() => {
    const syncFilters = () => {
      const params = new URLSearchParams(window.location.search);
      setFilters({
        category: getFilterValue(params, 'directoryCategory', data.filters.categories),
        area: getFilterValue(params, 'directoryArea', data.filters.areas),
        location: getFilterValue(params, 'directoryLocation', data.filters.locations),
        name: params.get('directoryName') ?? '',
      });
      setUrlInitialized(true);
    };
    syncFilters();
    window.addEventListener('popstate', syncFilters);
    return () => window.removeEventListener('popstate', syncFilters);
  }, [data.filters.categories, data.filters.areas, data.filters.locations]);

  useEffect(() => {
    if (!urlInitialized) return;
    const url = new URL(window.location.href);
    const params = url.searchParams;
    const queryValues = [
      ['directoryCategory', filters.category],
      ['directoryArea', filters.area],
      ['directoryLocation', filters.location],
      ['directoryName', filters.name.trim() ? filters.name : ''],
    ] as const;
    for (const [key, value] of queryValues) {
      if (value && value !== 'todos') params.set(key, value);
      else params.delete(key);
    }
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [filters, urlInitialized]);

  return (
    <section aria-labelledby="directory-team" className={preview ? 'site-container py-12 sm:py-16' : 'pb-16'}>
      <header className={preview ? 'text-center' : 'on-dark relative isolate flex min-h-[calc(100svh-var(--site-nav-height))] flex-col justify-center overflow-hidden bg-ink-deep px-5 py-16 text-center text-white sm:py-20'}>
        {!preview && (
          <>
            <HeroBackdrop className="absolute inset-0 -z-20">
              <Image src="/images/estudio/sala-conferencias.webp" fill priority alt="" sizes="100vw"
                className="rounded-none object-cover object-[center_54%]" />
            </HeroBackdrop>
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-black/85 via-black/60 to-black/75" />
            <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-10 border-l border-gold" />
          </>
        )}
        <Title id="directory-team" className={`scroll-mt-[calc(var(--site-nav-height)+1rem)] font-sans text-3xl font-extrabold tracking-tight uppercase sm:text-4xl ${preview ? 'text-ink' : 'text-white'}`}>
          <span className={`block text-base font-semibold tracking-widest ${preview ? 'text-gold-dark' : 'text-gold'}`}>{english ? 'Our' : 'Nuestro'} </span>
          {english ? 'Directory' : 'Directorio'}
        </Title>
        <Reveal variant="text" delay={preview ? 40 : 90} inView={preview}>
          <p className={preview ? 'mt-3 text-ink-muted' : 'mt-2 text-sm text-white sm:text-base'}>
            {english ? 'Find a professional by name, practice area or office.' : 'Encuentre a un profesional por nombre, área de práctica o sede.'}
          </p>
          <div role="search" aria-label={english ? 'Directory filters' : 'Filtros del directorio'}
            className={`mx-auto grid w-full gap-2 sm:grid-cols-3 ${preview ? 'mt-8 max-w-2xl' : 'mt-6 max-w-xl'}`}>
            {selects.map(({ key, label, options }) => (
              <div key={key} className="relative grid min-w-0">
                <label htmlFor={'directory-filter-' + key} className="sr-only">{label}</label>
                <select
                  data-directory-select={preview ? 'preview' : 'full'}
                  id={'directory-filter-' + key}
                  aria-controls="directory-results"
                  className={field + ' cursor-pointer appearance-none pr-9 text-center ' + (preview ? 'h-13' : 'h-12')}
                  value={filters[key]}
                  onChange={(event) => setFilters((previous) => ({ ...previous, [key]: event.target.value }))}
                >
                  {options.map((option) => <option className="bg-paper text-ink" value={option.id} key={option.id}>{option.id === 'todos' ? label : option[lang]}</option>)}
                </select>
                <ChevronDown aria-hidden="true" size={17} className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 ${preview ? 'text-gold-dark' : 'text-gold'}`} />
              </div>
            ))}
            <label className="relative sm:col-span-3">
              <span className="sr-only">{english ? 'Name' : 'Nombre'}</span>
              <Search size={18} strokeWidth={1.5} aria-hidden="true"
                className={`pointer-events-none absolute top-1/2 right-5 -translate-y-1/2 ${preview ? 'text-gold-dark' : 'text-gold'}`} />
              <input
                type="search"
                aria-controls="directory-results"
                className={field + ' pr-12 pl-5 ' + (preview ? 'h-16 shadow-md placeholder:text-ink-muted' : 'h-14 placeholder:text-white/90')}
                placeholder={english ? 'Looking for someone in particular?' : '¿Busca a alguien en especial?'}
                value={filters.name}
                onChange={(event) => setFilters((previous) => ({ ...previous, name: event.target.value }))}
              />
            </label>
          </div>
        </Reveal>
      </header>

      <div hidden={preview && !active} className={preview ? undefined : 'site-container'}>
        <div className={active ? 'my-4 flex min-h-11 flex-wrap items-center justify-between gap-x-6' : 'sr-only'}>
          <p role="status" aria-atomic="true" className="inline-flex items-baseline gap-1.5 text-sm tabular-nums text-ink-muted">
            <SlidingNumber number={members.length} initiallyStable className="tabular-nums" />
            <span>{count}</span>
          </p>
          {active && (
            <motion.button
              type="button"
              initial={{ transform: 'scale(1)' }}
              whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
              transition={press}
              onClick={() => setFilters(emptyFilters)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-gold-dark transition-colors hover:text-ink hover:underline"
            >
              <X aria-hidden="true" size={16} strokeWidth={1.5} />
              {clearLabel}
            </motion.button>
          )}
        </div>

        {members.length === 0 ? (
          <motion.p
            key="no-directory-results"
            id="directory-results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={fade}
            className="border-l-2 border-gold bg-parchment p-5 text-ink"
          >
            {english ? 'No matching profiles. Try a different name or clear the filters.' : 'No encontramos perfiles. Pruebe con otro nombre o limpie los filtros.'}
          </motion.p>
        ) : (
          <ul id="directory-results" className={preview ? 'grid border-b border-line lg:grid-cols-2 lg:gap-x-10 xl:gap-x-14' :
            'mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6'}>
            <AnimatePresence mode="popLayout" initial={false}>
              {members.map((member, index) => {
                if (!preview) {
                  return (
                    <motion.li
                      key={member.id}
                      layout
                      initial={{ opacity: 0, scale: reduce ? 1 : 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: reduce ? 1 : 0.95, transition: fade }}
                      transition={{ ...reflow, opacity: fade }}
                      className="min-w-0"
                    >
                      <ScrollRevealItem delay={(index % 3) * 0.07}>
                        <motion.div
                          initial={{ transform: 'scale(1)' }}
                          whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.choice})` }}
                          transition={press}
                        >
                          <Link href={`/${lang}/directorio/${member.id}`}
                            className="group relative flex aspect-[2/3] min-h-64 items-end overflow-hidden rounded-md bg-neutral-300 transition-[box-shadow,translate] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-gold-dark motion-reduce:transition-shadow motion-reduce:hover:translate-y-0">
                            {member.image ? (
                              <Image src={member.image} alt="" fill sizes="(min-width: 1280px) 182px, (min-width: 640px) 32vw, 47vw"
                                className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105 group-focus-visible:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100" />
                            ) : (
                              <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-parchment to-line pb-20 font-serif text-5xl text-gold-dark">
                                {initialsFor(member.name)}
                              </span>
                            )}
                            <div className="relative w-full bg-linear-to-t from-black via-black/80 to-transparent px-2 pt-16 pb-5 text-center">
                              <h2 className="font-sans text-sm leading-tight font-extrabold text-balance text-white uppercase group-hover:text-gold group-focus-visible:text-gold [overflow-wrap:anywhere]">{member.name}</h2>
                              <p className="mt-1 text-[0.6875rem] leading-tight font-medium text-balance text-white uppercase">{member.role[lang]}</p>
                            </div>
                          </Link>
                        </motion.div>
                      </ScrollRevealItem>
                    </motion.li>
                  );
                }
                const area = data.filters.areas.find(({ id }) => id === member.area)?.[lang];
                const location = data.filters.locations.find(({ id }) => id === member.location)?.[lang];
                return (
                  <motion.li
                    key={member.id}
                    layout
                    initial={{ opacity: 0, scale: reduce ? 1 : 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: reduce ? 1 : 0.95, transition: fade }}
                    transition={{ ...reflow, opacity: fade }}
                    className="min-w-0 border-t border-line"
                  >
                    <ScrollRevealItem delay={(index % 2) * 0.07} className="h-full">
                      <Link
                        href={'/' + lang + '/directorio/' + member.id}
                        className="group grid h-full grid-cols-[minmax(4.5rem,6rem)_minmax(0,1fr)] items-center gap-4 py-5 sm:grid-cols-[minmax(6rem,8.5rem)_minmax(0,1fr)] sm:gap-6 sm:py-7 xl:grid-cols-[minmax(7rem,9.5rem)_minmax(0,1fr)]"
                      >
                        <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-parchment ring-1 ring-line/80">
                          {member.image ? (
                            <Image src={member.image} alt="" fill sizes="(min-width: 1280px) 152px, (min-width: 640px) 136px, 96px" className="rounded-none object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                          ) : (
                            <div aria-hidden="true" className="absolute inset-0 grid place-content-center justify-items-center gap-2 bg-linear-to-br from-paper to-parchment">
                              <span className="font-serif text-[clamp(1.7rem,3.2vw,2.8rem)] leading-none text-gold-dark">{initialsFor(member.name)}</span>
                              <span className="w-5 border-t border-gold-dark/40" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-lg leading-[1.18] text-ink capitalize [overflow-wrap:anywhere] sm:text-[1.65rem]">{member.name.toLocaleLowerCase(lang)}</h3>
                          <p className="mt-2 text-xs font-semibold leading-relaxed tracking-[0.035em] text-gold-dark uppercase sm:text-sm">{member.role[lang]}</p>
                          {(area || location) && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{[area, location].filter(Boolean).join(' · ')}</p>}
                          <span className="mt-3 inline-flex items-center gap-2 border-b border-transparent pb-0.5 text-sm font-medium text-ink transition-colors group-hover:border-gold-dark group-focus-visible:border-gold-dark sm:mt-4">
                            {english ? 'View profile' : 'Ver perfil'}
                            <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.5} className="shrink-0 text-gold-dark transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-0" />
                          </span>
                        </div>
                      </Link>
                    </ScrollRevealItem>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
      {preview && (
        <Reveal variant="text" delay={80} className="mt-10 text-center">
          <PressLink href={`/${lang}/directorio#directory-team`} className="text-link group text-sm uppercase">
            {english ? 'View full directory' : 'Ver directorio completo'}
            <ArrowUpRight
              aria-hidden="true"
              size={16}
              className="transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-0"
            />
          </PressLink>
        </Reveal>
      )}
    </section>
  );
}

export default function DirectoryFilters(props: { data: typeof directory; lang: Language; preview?: boolean }) {
  return (
    <ReducedMotionConfig>
      <DirectoryFiltersInner {...props} />
    </ReducedMotionConfig>
  );
}
