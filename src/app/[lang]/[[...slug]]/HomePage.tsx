import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import about from '../../../data/about.json';
import home from '../../../data/home.json';
import type translations from '../../../data/es.json';
import type { Language } from '../../../utils/i18n';

const featuredOfficePhotos = ['sala-directorio', 'despacho-principal'];

type Props = {
  lang: Language;
  t: typeof translations;
};

export default function HomePage({ lang, t }: Props) {
  const english = lang === 'en';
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
          <h1 id="firm-advisory" className="max-w-[15ch] font-serif text-[clamp(2.55rem,5.1vw,4.65rem)] leading-[1.08] text-white">
            {english ? 'Business legal advisory' : 'Asesoría legal empresarial'}
          </h1>
          <div className="mt-5 max-w-[33rem]">
            <p className="text-base leading-relaxed text-white/95 sm:text-lg">
              {english
                ? 'We advise companies and international clients on corporate matters, regulation and dispute resolution.'
                : 'Asesoramos a empresas y clientes internacionales en asuntos corporativos, regulatorios y de resolución de controversias.'}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link
                href={`/${lang}/contactenos#consulta`}
                className="inline-flex min-h-11 max-w-full items-center gap-2.5 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-ink-deep transition-colors hover:bg-white focus-visible:outline-white"
              >
                {english ? 'Request a consultation' : 'Agendar una consulta'}
                <ArrowRight aria-hidden="true" size={17} strokeWidth={1.6} />
              </Link>
              <Link className="inline-flex min-h-11 items-center gap-2.5 border-b border-gold/50 text-sm font-medium text-white hover:text-gold" href={`/${lang}/nosotros`}>
                {english ? 'About the firm' : 'Conozca el estudio'}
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
          <Link className="text-link mt-4" href={`/${lang}/nosotros#about-facilities`}>
            {english ? 'Explore the firm' : 'Conocer más del estudio'}
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
          </Link>
        </div>
      </section>

      <section aria-labelledby="home-practice-areas" className="site-container py-14 sm:py-20">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <h2 id="home-practice-areas" className="section-heading">{t['home.areas.title']}</h2>
          <Link className="text-link" href={`/${lang}/areas`}>
            {t['home.areas.viewAll']}
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
          </Link>
        </div>
        <ul className="grid border-b border-line lg:grid-cols-2 lg:gap-x-12">
          {home.practice_areas[lang].map(({ link, title, desc }) => (
            <li key={link} className="min-w-0 border-t border-line">
              <Link href={`/${lang}${link}`} className="group grid h-full grid-cols-[minmax(0,1fr)_auto] items-start gap-4 py-5 transition-colors hover:text-ink sm:gap-6">
                <div>
                  <h3 className="font-serif text-xl leading-snug text-ink group-hover:underline group-hover:decoration-gold-dark group-hover:underline-offset-4 sm:text-2xl">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed">{desc}</p>
                </div>
                <ArrowRight aria-hidden="true" size={18} strokeWidth={1.5} className="mt-1 text-gold-dark" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-commitment" className="border-y border-line bg-parchment py-14 sm:py-16">
        <div className="site-container">
          <h2 id="home-commitment" className="section-heading">{commitment.title}</h2>
          <ul className="mt-7 grid gap-x-10 md:grid-cols-3">
            {commitment.items.map(({ title, desc }) => (
              <li key={title} className="border-t border-gold-dark/35 py-5 sm:py-6">
                <h3 className="font-serif text-xl leading-snug text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
