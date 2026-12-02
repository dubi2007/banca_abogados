import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import areas from '../../../data/areas.json';
import type { Language } from '../../../utils/i18n';
import ImageWithFallback from '../../components/ImageWithFallback';
import RelatedPracticeCarousel from '../../components/RelatedPracticeCarousel';
import SearchAreas from '../../components/SearchAreas';

const areasCover = '/images/headers/areas.webp';
const fullHero = 'site-container relative flex min-h-[calc(100svh-var(--site-nav-height))] flex-col justify-end';
const photoGradient = 'absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-black/50 sm:bg-linear-to-r sm:from-black/85 sm:via-black/55 sm:to-black/15';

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
          <div aria-hidden="true" className={photoGradient} />
          <div className={fullHero + ' py-12 sm:py-16 lg:py-20'}>
            <div className="w-14 border-t border-gold" aria-hidden="true" />
            <h1 className="mt-5 max-w-[15ch] text-balance text-[clamp(2.35rem,5.3vw,4.45rem)] leading-[1.08] text-white">
              {data.title}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/95 sm:text-lg">{subtitle}</p>
            <a href="#practice-directory" className="mt-4 inline-flex min-h-11 w-fit items-center gap-2.5 border-b border-gold text-sm font-semibold text-white hover:text-gold">
              {english ? 'Explore the practice areas' : 'Explorar las especialidades'}
              <ArrowDown aria-hidden="true" size={16} strokeWidth={1.5} />
            </a>
          </div>
        </header>
        <section aria-labelledby="practice-directory" className="site-container py-12 sm:py-16">
          <div className="mb-6 max-w-2xl">
            <h2 id="practice-directory" className="section-heading scroll-mt-[calc(var(--site-nav-height)+1rem)]">{english ? 'Browse our practices' : 'Explore nuestras especialidades'}</h2>
          </div>
          <SearchAreas items={items} lang={lang} placeholder={data.searchPlaceholder} />
        </section>
      </>
    );
  }

  const area = data.items.find((item) => item.id === id);
  if (!area) notFound();

  const relatedIds = new Set(relatedGroups.filter((group) => group.includes(id)).flat());
  const related = data.items.filter((item) => item.id !== id && relatedIds.has(item.id)).slice(0, 5);

  return (
    <>
      <header className="on-dark relative isolate overflow-hidden border-b border-line bg-ink-deep text-white">
        <ImageWithFallback
          src={area.heroImage || areasCover}
          fallbackSrc={areasCover}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/95 via-black/70 to-black/25" />
        <div className={fullHero + ' pb-12 pt-4 sm:pb-16 sm:pt-6 lg:pb-20 lg:pt-7'}>
          <nav aria-label={english ? 'Practice area navigation' : 'Navegación de áreas de práctica'} className="mb-auto">
            <Link href={directory} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-black/75 px-3 text-sm font-medium text-white hover:bg-black hover:text-gold">
              <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
              {english ? 'All practice areas' : 'Todas las áreas de práctica'}
            </Link>
          </nav>
          <div className="pt-12">
            <div className="w-14 border-t border-gold" aria-hidden="true" />
            <h1 className="mt-5 max-w-[20ch] text-balance text-[clamp(2.35rem,5.3vw,4.45rem)] leading-[1.08] text-white [overflow-wrap:anywhere]">{area.title}</h1>
            <section aria-labelledby="practice-description" className="mt-6 grid items-end gap-5 border-t border-white/35 pt-5 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12 lg:mt-8 lg:pt-6">
              <div>
                <h2 id="practice-description" className="text-xl leading-snug text-white sm:text-2xl">{english ? 'About this practice' : 'Sobre esta especialidad'}</h2>
                <p className="mt-2 max-w-2xl text-base leading-relaxed text-white/95 sm:text-lg">{area.description}</p>
              </div>
              <Link href={contact} className="inline-flex min-h-11 w-fit items-center gap-2.5 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-ink-deep transition-colors hover:bg-white focus-visible:outline-white md:justify-self-end">
                {english ? 'Request a consultation' : 'Agendar una consulta'}
                <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
              </Link>
            </section>
          </div>
        </div>
      </header>
      {related.length > 0 && (
        <RelatedPracticeCarousel
          lang={lang}
          items={related.map(({ id, title, description }) => ({ id, title, description }))}
        />
      )}
    </>
  );
}
