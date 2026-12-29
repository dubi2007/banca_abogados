import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import areas from '../../../data/areas.json';
import type { Language } from '../../../utils/i18n';
import ImageWithFallback from '../../components/ImageWithFallback';
import RelatedPracticeCarousel from '../../components/RelatedPracticeCarousel';
import SearchAreas from '../../components/SearchAreas';
import { HeroBackdrop, PressAnchor, PressLink, Reveal } from '../../components/MotionPrimitives';
import { CountingNumber } from '@animate-ui/react/primitives/texts/counting-number';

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
      <div key="directory">
        <header className="on-dark relative isolate overflow-hidden border-b border-line bg-ink-deep text-white">
          <HeroBackdrop>
            <Image src={areasCover} alt="" fill priority sizes="100vw" className="object-cover object-[62%_center] md:object-center" />
          </HeroBackdrop>
          <div aria-hidden="true" className={photoGradient} />
          <div className={fullHero + ' py-10 sm:py-14 lg:py-16'}>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
              <div className="min-w-0 max-w-3xl">
                <Reveal variant="text" delay={50} inView={false} asChild>
                  <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-gold uppercase">
                    <span aria-hidden="true" className="w-10 border-t border-gold" />
                    {english ? 'Legal advisory' : 'Asesoría jurídica'}
                  </p>
                </Reveal>
                <h1 className="mt-4 max-w-[15ch] text-balance text-[clamp(2.65rem,6.5vw,5.7rem)] leading-[1.02] text-white">
                  {data.title}
                </h1>
                <Reveal variant="text" delay={130} inView={false} asChild>
                  <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-white/95 sm:text-lg">{subtitle}</p>
                </Reveal>
                <Reveal variant="text" delay={210} inView={false} asChild>
                  <div className="mt-6">
                    <PressAnchor
                      shine
                      href="#practice-directory"
                      className="group inline-flex min-h-11 items-center gap-3 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-ink-deep transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-white focus-visible:outline-white"
                    >
                      {english ? 'Explore practice areas' : 'Explorar especialidades'}
                      <ArrowDown
                        aria-hidden="true"
                        size={17}
                        strokeWidth={1.5}
                        className="transition-transform duration-200 ease-out group-hover:translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                      />
                    </PressAnchor>
                  </div>
                </Reveal>
              </div>
              <Reveal variant="card" delay={250} inView={false} asChild>
                <p className="hidden items-baseline gap-3 border-l border-gold/60 bg-black/40 py-2 pr-3 pl-4 text-white lg:flex">
                  <CountingNumber number={items.length} inView className="font-serif text-3xl tabular-nums text-gold" />
                  <span className="text-sm">{english ? 'practice areas' : 'especialidades'}</span>
                </p>
              </Reveal>
            </div>
          </div>
        </header>
        <section aria-labelledby="practice-directory" className="site-container py-12 sm:py-16">
          <Reveal variant="text" asChild>
            <div className="mb-6 max-w-2xl">
              <h2 id="practice-directory" className="section-heading scroll-mt-[calc(var(--site-nav-height)+1rem)]">{english ? 'Browse our practices' : 'Explore nuestras especialidades'}</h2>
            </div>
          </Reveal>
          <SearchAreas items={items} lang={lang} placeholder={data.searchPlaceholder} />
        </section>
      </div>
    );
  }

  const area = data.items.find((item) => item.id === id);
  if (!area) notFound();

  const relatedIds = new Set(relatedGroups.filter((group) => group.includes(id)).flat());
  const related = data.items.filter((item) => item.id !== id && relatedIds.has(item.id)).slice(0, 5);

  return (
    <div key={id}>
      <header className="on-dark relative isolate overflow-hidden border-b border-line bg-ink-deep text-white">
        <HeroBackdrop>
          <ImageWithFallback
            src={area.heroImage || areasCover}
            fallbackSrc={areasCover}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </HeroBackdrop>
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/95 via-black/70 to-black/25" />
        <div className={fullHero + ' pb-12 pt-4 sm:pb-16 sm:pt-6 lg:pb-20 lg:pt-7'}>
          <Reveal variant="text" delay={40} inView={false} asChild>
            <nav aria-label={english ? 'Practice area navigation' : 'Navegación de áreas de práctica'} className="mb-auto">
              <PressLink
                href={directory}
                className="group inline-flex min-h-11 items-center gap-2 rounded-md bg-black/75 px-3 text-sm font-medium text-white transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-black hover:text-gold"
              >
                <ArrowLeft
                  aria-hidden="true"
                  size={16}
                  strokeWidth={1.5}
                  className="shrink-0 transition-transform duration-200 ease-out group-hover:-translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                />
                {english ? 'All practice areas' : 'Todas las áreas de práctica'}
              </PressLink>
            </nav>
          </Reveal>
          <div className="pt-12">
            <div className="w-14 border-t border-gold" aria-hidden="true" />
            <h1 className="mt-5 max-w-[20ch] text-balance text-[clamp(2.35rem,5.3vw,4.45rem)] leading-[1.08] text-white [overflow-wrap:anywhere]">{area.title}</h1>
            <Reveal variant="text" delay={130} inView={false} asChild>
              <section aria-labelledby="practice-description" className="mt-6 grid items-end gap-5 border-t border-white/35 pt-5 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12 lg:mt-8 lg:pt-6">
                <div>
                  <h2 id="practice-description" className="text-xl leading-snug text-white sm:text-2xl">{english ? 'About this practice' : 'Sobre esta especialidad'}</h2>
                  <p className="mt-2 max-w-2xl text-base leading-relaxed text-white/95 sm:text-lg">{area.description}</p>
                </div>
                <PressLink
                  shine
                  href={contact}
                  className="group inline-flex min-h-11 w-fit items-center gap-2.5 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-ink-deep transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-white focus-visible:outline-white md:justify-self-end"
                >
                  {english ? 'Request a consultation' : 'Agendar una consulta'}
                  <ArrowRight
                    aria-hidden="true"
                    size={16}
                    strokeWidth={1.5}
                    className="shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  />
                </PressLink>
              </section>
            </Reveal>
          </div>
        </div>
      </header>
      {related.length > 0 && (
        <RelatedPracticeCarousel
          lang={lang}
          items={related.map(({ id, title, description }) => ({ id, title, description }))}
        />
      )}
    </div>
  );
}
