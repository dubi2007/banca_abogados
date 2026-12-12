import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import about from '../../../data/about.json';
import home from '../../../data/home.json';
import type translations from '../../../data/es.json';
import type { Language } from '../../../utils/i18n';
import PracticeAreaLink from '../../components/PracticeAreaLink';

const featuredOfficePhotos = ['sala-directorio', 'despacho-principal'];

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
    practiceIntro: 'Encuentre el área que corresponde a su consulta.',
    invitation: 'Conversemos sobre su consulta',
    invitationCopy: 'Cuéntenos qué necesita y póngase en contacto con nuestro equipo en Lima.',
  },
  en: {
    heroTitle: 'Legal counsel for businesses',
    heroCopy: 'We advise businesses and international clients on corporate matters, regulation and dispute resolution.',
    contact: 'Request a consultation',
    about: 'Meet the firm',
    practiceIntro: 'Find the practice area that best fits your needs.',
    invitation: 'Let’s discuss your legal needs',
    invitationCopy: 'Tell us what you need and get in touch with our team in Lima.',
  },
} satisfies Record<Language, Record<string, string>>;

export default function HomePage({ lang, t }: Props) {
  const english = lang === 'en';
  const copy = labels[lang];
  const commitment = home.commitment[lang];
  const facilities = about.instalaciones[lang];
  const featuredFacilities = featuredOfficePhotos.flatMap((photo) => {
    const facility = facilities.items.find(({ src }) => src === `/images/estudio/${photo}.webp`);
    return facility ? [facility] : [];
  });

  return (
    <>
      <section id="firma" aria-labelledby="firm-advisory" className="on-dark relative isolate overflow-hidden bg-ink-deep text-white">
        <Image
          src="/images/estudio/sala-directorio.webp"
          alt=""
          fill
          priority
          quality={90}
          sizes="(max-aspect-ratio: 3/4) 75dvh, 100vw"
          className="rounded-none object-cover object-center"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-black/70 md:bg-transparent md:bg-linear-to-r md:from-black/90 md:via-black/70 md:to-black/15" />
        <div className="site-container relative flex min-h-[calc(100dvh-var(--site-nav-height)-1px)] flex-col justify-center py-12 lg:py-16">
          <p className="mb-4 flex items-center gap-3 text-xs font-semibold tracking-[0.13em] text-gold uppercase">
            <span aria-hidden="true" className="h-px w-6 shrink-0 bg-gold" />
            Faynshteyn Abogados &amp; Consultores
          </p>
          <h1 id="firm-advisory" className="max-w-[16ch] font-serif text-balance text-[clamp(2.55rem,5.1vw,4.65rem)] leading-[1.08] text-white">
            {copy.heroTitle}
          </h1>
          <div className="mt-5 max-w-[33rem]">
            <p className="text-base leading-relaxed text-white/95 sm:text-lg">{copy.heroCopy}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link
                href={`/${lang}/contactenos#consulta`}
                className="button-primary border-gold bg-gold text-ink-deep hover:border-white hover:bg-white hover:text-ink-deep focus-visible:outline-white"
              >
                {copy.contact}
                <ArrowRight aria-hidden="true" size={17} strokeWidth={1.6} />
              </Link>
              <Link
                className="inline-flex min-h-11 items-center gap-2.5 border-b border-gold/50 text-sm font-medium text-white hover:text-gold focus-visible:outline-white"
                href={`/${lang}/nosotros`}
              >
                {copy.about}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="home-facilities" className="border-b border-line bg-parchment py-14 sm:py-20">
        <div className="site-container">
          <header className="mb-8 max-w-[38rem]">
            <h2 id="home-facilities" className="section-heading">{facilities.title}</h2>
            <p className="mt-3 text-base leading-relaxed">{facilities.subtitle}</p>
          </header>
          <ul className="grid border-b border-line">
            {featuredFacilities.map(({ src, title, caption }) => (
              <li key={src} className="min-w-0 border-t border-line py-6 sm:py-8">
                <figure className="grid gap-y-4 md:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)] md:items-center md:gap-x-10 lg:gap-x-16">
                  <div className="relative aspect-[3/2] w-full overflow-hidden rounded-xl bg-line lg:aspect-[16/9]">
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="(min-width: 1280px) 660px, (min-width: 768px) 58vw, 100vw"
                      className="rounded-none object-cover object-center"
                    />
                  </div>
                  <figcaption className="pb-1 sm:py-3 md:relative md:before:absolute md:before:inset-y-2 md:before:-left-5 md:before:w-px md:before:-skew-x-12 md:before:bg-gold-dark/35 lg:before:-left-8">
                    <h3 className="font-serif text-2xl leading-snug text-ink lg:text-3xl">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed sm:text-base">{caption}</p>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
          <Link className="text-link mt-4 focus-visible:outline-gold-dark" href={`/${lang}/nosotros#about-facilities`}>
            {english ? 'Explore the firm' : 'Conocer más del estudio'}
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
          </Link>
        </div>
      </section>

      <section aria-labelledby="home-practice-areas" className="site-container py-14 sm:py-20">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <h2 id="home-practice-areas" className="section-heading">{t['home.areas.title']}</h2>
            <p className="mt-2 max-w-2xl leading-relaxed">{copy.practiceIntro}</p>
          </div>
          <Link className="text-link focus-visible:outline-gold-dark" href={`/${lang}/areas`}>
            {t['home.areas.viewAll']}
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
          </Link>
        </div>
        <ul className="grid border-b border-line lg:grid-cols-2 lg:gap-x-12">
          {home.practice_areas[lang].map(({ link, title, desc }) => (
            <li key={link} className="min-w-0 border-t border-line">
              <PracticeAreaLink variant="editorial" href={`/${lang}${link}`} title={title} description={desc} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-commitment" className="border-y border-line bg-parchment py-14 sm:py-16">
        <div className="site-container">
          <h2 id="home-commitment" className="section-heading">{commitment.title}</h2>
          <ul className="mt-7 grid gap-x-10 md:grid-cols-3">
            {commitment.items.map(({ title, desc }, index) => (
              <li key={title} className="border-t border-gold-dark/35 py-5 sm:py-6">
                <p aria-hidden="true" className="mb-2 text-xs font-semibold tracking-[0.12em] text-gold-dark">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="font-serif text-xl leading-snug text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="home-contact" className="site-container py-12 sm:py-16">
        <div className="card-surface flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-l-4 border-l-gold-dark p-6 sm:p-9">
          <div className="min-w-0">
            <h2 id="home-contact" className="section-heading">{copy.invitation}</h2>
            <p className="mt-2 max-w-2xl leading-relaxed">{copy.invitationCopy}</p>
          </div>
          <Link href={`/${lang}/contactenos#consulta`} className="button-primary focus-visible:outline-gold-dark">
            {copy.contact}
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.7} className="shrink-0" />
          </Link>
        </div>
      </section>
    </>
  );
}
