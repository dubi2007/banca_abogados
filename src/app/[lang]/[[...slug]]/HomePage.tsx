import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import ClientCarousel from '../../components/ClientCarousel';
import OfficeCarousel from '../../components/OfficeCarousel';
import DirectoryFilters from '../../components/DirectoryFilters';
import directory from '../../../data/directorio.json';
import home from '../../../data/home.json';
import type translations from '../../../data/es.json';
import type { Language } from '../../../utils/i18n';
import PracticeAreaLink from '../../components/PracticeAreaLink';
import { HeroBackdrop, PressLink, Reveal, RevealGroup } from '../../components/MotionPrimitives';

type Props = {
  lang: Language;
  t: typeof translations;
};

const labels = {
  es: {
    heroTitle: 'Asesoría legal para empresas',
    heroCopy: 'Asesoramos a empresas y clientes internacionales en asuntos corporativos, regulatorios y de resolución de controversias.',
    contact: 'Solicitar una consulta',
    about: 'Conozca el estudio',
    invitation: 'Conversemos sobre su consulta',
    invitationCopy: 'Cuéntenos qué necesita y póngase en contacto con nuestro equipo en Lima.',
  },
  en: {
    heroTitle: 'Legal counsel for businesses',
    heroCopy: 'We advise businesses and international clients on corporate matters, regulation and dispute resolution.',
    contact: 'Request a consultation',
    about: 'Meet the firm',
    invitation: 'Let’s discuss your legal needs',
    invitationCopy: 'Tell us what you need and get in touch with our team in Lima.',
  },
} satisfies Record<Language, Record<string, string>>;

export default function HomePage({ lang, t }: Props) {
  const english = lang === 'en';
  const copy = labels[lang];
  const commitment = home.commitment[lang];
  return (
    <>
      <section id="firma" aria-labelledby="firm-advisory" className="on-dark relative isolate overflow-hidden bg-ink-deep text-white">
        <HeroBackdrop>
          <Image
            src="/images/headers/areas.webp"
            alt=""
            fill
            priority
            fetchPriority="high"
            quality={90}
            sizes="(max-aspect-ratio: 3/4) 75dvh, 100vw"
            className="rounded-none object-cover object-center"
          />
        </HeroBackdrop>
        <div aria-hidden="true" className="absolute inset-0 bg-black/70 md:bg-transparent md:bg-linear-to-r md:from-black/90 md:via-black/70 md:to-black/15" />
        <div className="site-container relative flex min-h-[calc(100dvh-var(--site-nav-height)-1px)] flex-col justify-center py-12 lg:py-16">
          <Reveal variant="text" delay={40} inView={false} asChild>
            <p className="mb-4 flex items-center gap-3 text-xs font-semibold tracking-[0.13em] text-gold uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-gold" />
              Faynshteyn Abogados &amp; Consultores
            </p>
          </Reveal>
          <h1 id="firm-advisory" className="max-w-[16ch] font-serif text-balance text-[clamp(2.55rem,5.1vw,4.65rem)] leading-[1.08] text-white">
            {copy.heroTitle}
          </h1>
          <div className="mt-5 max-w-[33rem]">
            <Reveal variant="text" delay={90} inView={false} asChild>
              <p className="text-base leading-relaxed text-white/95 sm:text-lg">{copy.heroCopy}</p>
            </Reveal>
            <Reveal variant="text" delay={160} inView={false} asChild>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
                <PressLink
                  href={`/${lang}/contactenos#consulta`}
                  className="button-primary group border-gold bg-gold text-ink-deep hover:border-white hover:bg-white hover:text-ink-deep focus-visible:outline-white"
                >
                  {copy.contact}
                  <ArrowRight
                    aria-hidden="true"
                    size={17}
                    strokeWidth={1.6}
                    className="transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  />
                </PressLink>
                <PressLink
                  className="inline-flex min-h-11 items-center gap-2.5 border-b border-gold/50 text-sm font-medium text-white transition-colors hover:border-gold hover:text-gold focus-visible:outline-white"
                  href={`/${lang}/nosotros`}
                >
                  {copy.about}
                </PressLink>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section aria-labelledby="home-practice-areas" className="site-container py-14 sm:py-20">
        <Reveal variant="text" asChild>
          <h2 id="home-practice-areas" className="mb-10 text-center font-sans text-xl font-medium uppercase text-ink-muted">
            {english ? 'Our ' : 'Nuestras '}
            <strong className="text-gold-dark">{english ? 'practice areas' : 'áreas'}</strong>
          </h2>
        </Reveal>
        <ul className="mx-auto grid max-w-5xl gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <RevealGroup variant="card" holdDelay={70} asChild>
            {home.practice_areas[lang].map(({ link, title, desc, icon }) => (
              <li key={link} className="min-w-0">
                <PracticeAreaLink variant="featured" icon={icon} href={`/${lang}${link}`} title={title} description={desc} />
              </li>
            ))}
          </RevealGroup>
        </ul>
        <Reveal variant="text" delay={80} className="mt-8 text-center">
          <PressLink className="text-link group focus-visible:outline-gold-dark" href={`/${lang}/areas`}>
            {t['home.areas.viewAll']}
            <ArrowRight
              aria-hidden="true"
              size={16}
              strokeWidth={1.5}
              className="transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
            />
          </PressLink>
        </Reveal>
      </section>

      <section aria-labelledby="home-faq" className="border-y border-line bg-parchment py-14 sm:py-20">
        <div className="site-container grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <Reveal variant="text" asChild>
            <h2 id="home-faq" className="section-heading">{english ? 'Frequently asked questions' : 'Preguntas frecuentes'}</h2>
          </Reveal>
          <div className="divide-y divide-line border-y border-line">
            <RevealGroup variant="card" holdDelay={75} asChild>
              {home.faqs[lang].items.map(({ q, a }) => (
                <details key={q} className="faq-disclosure group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 font-serif text-xl text-ink focus-visible:outline-gold-dark [&::-webkit-details-marker]:hidden">
                    {q}
                    <span aria-hidden="true" className="relative grid size-11 shrink-0 place-items-center rounded-full border border-gold-dark text-ink transition-colors duration-[350ms] ease-[cubic-bezier(0.215,0.61,0.355,1)] group-open:bg-gold/20">
                      <span className="absolute h-px w-4 bg-current" />
                      <span className="absolute h-4 w-px bg-current transition-[transform,opacity] duration-[350ms] ease-[cubic-bezier(0.215,0.61,0.355,1)] group-open:rotate-90 group-open:opacity-0 motion-reduce:transition-none" />
                    </span>
                  </summary>
                  <p className="max-w-prose pb-6 leading-relaxed text-ink-muted">{a}</p>
                </details>
              ))}
            </RevealGroup>
          </div>
        </div>
      </section>

      <DirectoryFilters data={directory} lang={lang} preview />

      <section aria-labelledby="home-commitment" className="border-t border-line py-14 sm:py-16">
        <div className="site-container">
          <Reveal variant="text" asChild>
            <h2 id="home-commitment" className="section-heading">{commitment.title}</h2>
          </Reveal>
          <ul className="mt-7 grid gap-x-10 md:grid-cols-3">
            <RevealGroup variant="card" holdDelay={85} asChild>
              {commitment.items.map(({ title, desc }, index) => (
                <li key={title} className="border-t border-gold-dark/35 py-5 sm:py-6">
                  <p aria-hidden="true" className="mb-2 text-xs font-semibold tracking-[0.12em] text-gold-dark">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <h3 className="font-serif text-xl leading-snug text-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed">{desc}</p>
                </li>
              ))}
            </RevealGroup>
          </ul>
        </div>
      </section>

      <OfficeCarousel lang={lang} />
      <ClientCarousel english={english} />

      <section aria-labelledby="home-contact" className="site-container py-12 sm:py-16">
        <Reveal variant="card" asChild>
          <div className="card-surface flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-l-4 border-l-gold-dark p-6 sm:p-9">
            <div className="min-w-0">
              <h2 id="home-contact" className="section-heading">{copy.invitation}</h2>
              <p className="mt-2 max-w-2xl leading-relaxed">{copy.invitationCopy}</p>
            </div>
            <PressLink href={`/${lang}/contactenos#consulta`} className="button-primary group focus-visible:outline-gold-dark">
              {copy.contact}
              <ArrowRight
                aria-hidden="true"
                size={16}
                strokeWidth={1.7}
                className="shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              />
            </PressLink>
          </div>
        </Reveal>
      </section>
    </>
  );
}
