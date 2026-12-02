import { ArrowLeft, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import areas from '../../../data/areas.json';
import type { Language } from '../../../utils/i18n';
import ImageWithFallback from '../../components/ImageWithFallback';
import PracticeAreaLink from '../../components/PracticeAreaLink';
import SearchAreas from '../../components/SearchAreas';

const areasCover = '/images/headers/areas.webp';

const relatedGroups = [
  ['derecho-corporativo', 'fusiones-adquisiciones', 'reestructuracion', 'compliance', 'penal', 'competencia', 'derecho-tributario'],
  ['litigios', 'arbitraje-internacional', 'recuperaciones', 'reestructuracion', 'seguros-reaseguros'],
  ['financiamiento-proyectos', 'mercado-capitales', 'fintech', 'digital-investments', 'seguros-reaseguros'],
  ['negocios-digitales', 'innovacion-emprendimiento', 'propiedad-intelectual', 'publicidad-consumo', 'telecomunicaciones', 'fintech', 'digital-investments', 'moda-retail'],
  ['infraestructura-app', 'financiamiento-proyectos', 'procesos-seleccion', 'derecho-administrativo', 'regulacion-municipal', 'inmobiliaria', 'saneamiento-predial'],
  ['ambiental', 'agraria-forestal', 'mineria', 'electricidad', 'petroleo-gas', 'pesquera', 'saneamiento-predial'],
  ['transporte', 'aeronautico', 'maritima-portuaria', 'comercio-exterior', 'turismo-hoteleria'],
  ['laboral', 'previsional', 'compliance'],
  ['educacion', 'life-sciences', 'derecho-administrativo', 'regulacion-municipal', 'publicidad-consumo'],
];

type Props = {
  lang: Language;
  id?: string;
  subtitle: string;
};

export default function PracticeAreas({ lang, id, subtitle }: Props) {
  const data = areas[lang];
  const english = lang === 'en';
  const directory = '/' + lang + '/areas';
  const contact = '/' + lang + '/contactenos#consulta';

  if (!id) {
    const items = data.items.map(({ id, title, description }) => ({ id, title, description }));

    return (
      <>
        <header className="on-dark relative isolate overflow-hidden border-b border-line bg-ink-deep text-white">
          <Image src={areasCover} alt="" fill priority sizes="100vw" className="object-cover object-center" />
          <div aria-hidden="true" className="absolute inset-0 bg-black/75 sm:bg-transparent sm:bg-linear-to-r sm:from-black/90 sm:via-black/75 sm:to-black/20" />
          <div className="site-container relative flex min-h-[17rem] flex-col justify-center py-12 sm:min-h-[24rem] sm:py-16">
            <div className="w-14 border-t border-gold" aria-hidden="true" />
            <h1 className="mt-5 max-w-[15ch] text-balance text-[clamp(2.35rem,5.3vw,4.45rem)] leading-[1.08] text-white">
              {data.title}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/95 sm:text-lg">{subtitle}</p>
          </div>
        </header>
        <section aria-labelledby="practice-directory" className="site-container py-12 sm:py-16">
          <div className="mb-6 max-w-2xl">
            <h2 id="practice-directory" className="section-heading">{english ? 'Browse our practices' : 'Explore nuestras especialidades'}</h2>
          </div>
          <SearchAreas items={items} lang={lang} placeholder={data.searchPlaceholder} />
        </section>
      </>
    );
  }

  const area = data.items.find((item) => item.id === id);
  if (!area) notFound();

  const relatedIds = new Set(relatedGroups.filter((group) => group.includes(id)).flat());
  const related = data.items.filter((item) => item.id !== id && relatedIds.has(item.id)).slice(0, 3);

  return (
    <>
      <header className="border-b border-line bg-parchment">
        <div className="site-container">
          <nav aria-label={english ? 'Practice area navigation' : 'Navegación de áreas de práctica'} className="pt-3">
            <Link href={directory} className="text-link">
              <ArrowLeft aria-hidden="true" size={17} strokeWidth={1.5} />
              {english ? 'All practice areas' : 'Todas las áreas de práctica'}
            </Link>
          </nav>
          <div className="grid items-center gap-8 pb-11 pt-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 lg:pb-16 lg:pt-9">
            <div className="border-t border-gold pt-5">
              <h1 className="text-balance text-[clamp(2.1rem,4.3vw,4rem)] leading-[1.1] [overflow-wrap:anywhere]">{area.title}</h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed sm:text-lg">{area.description}</p>
              <Link href={contact} className="mt-6 inline-flex min-h-11 items-center gap-2.5 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-ink-deep transition-colors hover:bg-ink hover:text-white">
                {english ? 'Request a consultation' : 'Agendar una consulta'}
                <ArrowRight aria-hidden="true" size={17} strokeWidth={1.5} />
              </Link>
            </div>
            <div className="relative aspect-[3/2] overflow-hidden rounded-xl bg-line md:aspect-[4/3] lg:aspect-[16/11]">
              <ImageWithFallback
                src={area.heroImage || areasCover}
                fallbackSrc={areasCover}
                alt=""
                fill
                priority
                sizes="(min-width: 1280px) 620px, (min-width: 768px) 48vw, 100vw"
                className="object-cover object-center"
              />
            </div>
          </div>
        </div>
      </header>
      {related.length > 0 && (
        <section aria-labelledby="other-practice-areas" className="site-container py-12 sm:py-16">
          <h2 id="other-practice-areas" className="section-heading">{english ? 'Related practice areas' : 'Áreas de práctica relacionadas'}</h2>
          <ul className="mt-6 grid border-b border-line sm:grid-cols-2 sm:gap-x-8 xl:grid-cols-3">
            {related.map(({ id, title, description }) => (
              <li key={id} className="min-w-0 border-t border-line">
                <PracticeAreaLink title={title} description={description} href={directory + '/' + id} variant="editorial" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
