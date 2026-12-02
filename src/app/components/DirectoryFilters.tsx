'use client';

import { ArrowUpRight, Search, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type directory from '../../data/directorio.json';
import type { Language } from '../../utils/i18n';

const emptyFilters = { category: 'todos', area: 'todos', location: 'todos', name: '' };

function normalizeName(name: string) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function initialsFor(name: string) {
  const words = name.trim().split(/\s+/);
  return words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2);
}

export default function DirectoryFilters({ data, lang }: { data: typeof directory; lang: Language }) {
  const [filters, setFilters] = useState(emptyFilters);
  const english = lang === 'en';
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
  const field = 'min-h-11 min-w-0 w-full rounded-md border border-line bg-paper px-3 py-2 text-base font-normal text-ink';
  const clearLabel = english ? 'Clear filters' : 'Limpiar filtros';

  return (
    <section aria-labelledby="directory-team" className="site-container py-12 sm:py-16">
      <div data-area-animate="section" className="mb-6">
        <h2 id="directory-team" className="section-heading scroll-mt-[calc(var(--site-nav-height)+1rem)]">{english ? 'Team directory' : 'Directorio de profesionales'}</h2>
      </div>
      <div data-area-animate="section" className="rounded-xl border border-line bg-parchment p-4 sm:p-6">
        <div role="search" aria-label={english ? 'Directory filters' : 'Filtros del directorio'} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <label className="grid min-w-0 gap-2 text-sm font-semibold text-ink">
            {english ? 'Name' : 'Nombre'}
            <span className="relative">
              <Search size={17} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gold-dark" />
              <input
                type="search"
                aria-controls="directory-results"
                className={field + ' pl-9'}
                placeholder={english ? 'Find by name' : 'Buscar por nombre'}
                value={filters.name}
                onChange={(event) => setFilters((previous) => ({ ...previous, name: event.target.value }))}
              />
            </span>
          </label>
          {selects.map(({ key, label, options }) => (
            <div key={key} className="grid min-w-0 gap-2">
              <label htmlFor={'directory-filter-' + key} className="text-sm font-semibold text-ink">{label}</label>
              <select
                id={'directory-filter-' + key}
                aria-controls="directory-results"
                className={field}
                value={filters[key]}
                onChange={(event) => setFilters((previous) => ({ ...previous, [key]: event.target.value }))}
              >
                {options.map((option) => <option value={option.id} key={option.id}>{option[lang]}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-6">
        <p role="status" aria-atomic="true" className="text-sm text-ink-muted">{members.length} {count}</p>
        {active && (
          <button type="button" onClick={() => setFilters(emptyFilters)} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-gold-dark hover:text-ink hover:underline">
            <X aria-hidden="true" size={16} strokeWidth={1.5} />
            {clearLabel}
          </button>
        )}
      </div>

      {members.length === 0 ? (
        <p id="directory-results" data-area-animate="section" className="border-l-2 border-gold bg-parchment p-5 text-ink">
          {english ? 'No matching profiles. Try a different name or clear the filters.' : 'No encontramos perfiles. Pruebe con otro nombre o limpie los filtros.'}
        </p>
      ) : (
        <ul id="directory-results" className="grid border-b border-line lg:grid-cols-2 lg:gap-x-10 xl:gap-x-14">
          {members.map((member, index) => {
            const area = data.filters.areas.find(({ id }) => id === member.area)?.[lang];
            const location = data.filters.locations.find(({ id }) => id === member.location)?.[lang];
            return (
              <li key={member.id} data-area-animate="result" data-area-slot={index % 4} className="min-w-0 border-t border-line">
                <Link
                  href={'/' + lang + '/directorio/' + member.id}
                  className="group grid h-full grid-cols-[minmax(4.5rem,6rem)_minmax(0,1fr)] items-center gap-4 py-5 sm:grid-cols-[minmax(6rem,8.5rem)_minmax(0,1fr)] sm:gap-6 sm:py-7 xl:grid-cols-[minmax(7rem,9.5rem)_minmax(0,1fr)]"
                >
                  <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-parchment ring-1 ring-line/80">
                    {member.image ? (
                      <Image src={member.image} alt="" fill sizes="(min-width: 1280px) 152px, (min-width: 640px) 136px, 96px" className="rounded-none object-cover object-top motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.025]" />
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
                    <span className="mt-3 inline-flex items-center gap-2 border-b border-transparent pb-0.5 text-sm font-medium text-ink group-hover:border-gold-dark group-focus-visible:border-gold-dark sm:mt-4">
                      {english ? 'View profile' : 'Ver perfil'}
                      <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.5} className="shrink-0 text-gold-dark" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
