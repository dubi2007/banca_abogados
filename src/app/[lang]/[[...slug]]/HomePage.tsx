import { ArrowRight, MapPin } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import about from '../../../data/about.json';
import home from '../../../data/home.json';
import type translations from '../../../data/es.json';
import type { Language } from '../../../utils/i18n';
import PracticeAreaLink from '../../components/PracticeAreaLink';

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
    office: 'Sala de directorio del estudio',
    practiceIntro: 'Encuentre el área que corresponde a su consulta.',
    commitments: 'Cómo trabajamos',
    facilitiesIntro: 'Espacios para reuniones y atención confidencial en nuestra oficina de San Isidro.',
    facilitiesLink: 'Conocer el estudio y sus instalaciones',
    invitation: 'Conversemos sobre su consulta',
    invitationCopy: 'Cuéntenos qué necesita y póngase en contacto con nuestro equipo en Lima.',
  },
  en: {
    heroTitle: 'Legal counsel for businesses',
    heroCopy: 'We advise businesses and international clients on corporate matters, regulation and dispute resolution.',
    contact: 'Request a consultation',
    about: 'Meet the firm',
    office: 'The firm’s boardroom',
    practiceIntro: 'Find the practice area that best fits your needs.',
    commitments: 'How we work',
    facilitiesIntro: 'Spaces for meetings and confidential consultations at our San Isidro office.',
    facilitiesLink: 'Explore the firm and its offices',
    invitation: 'Let’s discuss your legal needs',
    invitationCopy: 'Tell us what you need and get in touch with our team in Lima.',
  },
} satisfies Record<Language, Record<string, string>>;

type HomeLabels = (typeof labels)[Language];

function Opening({ lang, copy }: { lang: Language; copy: HomeLabels }) {
  return (
    <section id="firma" aria-labelledby="firm-advisory" className="on-dark bg-ink-deep text-white">
      <div className="site-container grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-8 md:py-12 lg:gap-14 lg:py-16">
        <div className="min-w-0 pt-12 pb-8 sm:pt-14 md:py-8">
          <p className="mb-4 flex items-center gap-3 text-xs font-semibold tracking-[0.13em] text-gold uppercase">
            <span aria-hidden="true" className="h-px w-6 shrink-0 bg-gold" />
            Faynshteyn Abogados &amp; Consultores
          </p>
          <h1 id="firm-advisory" className="max-w-[16ch] text-[clamp(2.15rem,5.2vw,4.7rem)] leading-[1.08] text-balance text-white">
            {copy.heroTitle}
          </h1>
          <p className="mt-5 max-w-[45ch] text-base leading-relaxed text-white/85 lg:text-lg">
            {copy.heroCopy}
          </p>
          <div className="mt-7 flex flex-col items-start gap-2 min-[420px]:flex-row min-[420px]:flex-wrap min-[420px]:items-center min-[420px]:gap-x-5">
            <Link href={`/${lang}/contactenos`} className="button-primary border-gold bg-gold text-ink-deep hover:border-parchment hover:bg-parchment hover:text-ink-deep focus-visible:outline-gold">
              {copy.contact}
              <ArrowRight aria-hidden="true" size={16} strokeWidth={1.7} className="shrink-0" />
            </Link>
            <Link href={`/${lang}/nosotros`} className="inline-flex min-h-11 items-center text-sm font-medium text-white underline decoration-gold/75 underline-offset-4 transition-colors hover:text-gold focus-visible:outline-gold">
              {copy.about}
            </Link>
          </div>
        </div>

        <figure className="pb-8 md:pb-0">
          <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-gold/35 bg-ink md:aspect-[5/4]">
            <Image
              src="/images/estudio/sala-directorio.webp"
              alt={copy.office}
              fill
              priority
              sizes="(min-width: 1280px) 566px, (min-width: 768px) 48vw, 100vw"
              className="rounded-none object-cover object-center"
            />
          </div>
          <figcaption className="mt-3 flex items-center gap-2 text-xs text-white/80">
            <MapPin aria-hidden="true" size={15} strokeWidth={1.5} className="shrink-0 text-gold" />
            San Isidro, Lima
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function Facilities({ lang, copy }: { lang: Language; copy: HomeLabels }) {
  const facilities = about.instalaciones[lang];
  // The full gallery remains on the firm's page; avoid duplicating the hero photograph.
  const spotlight = facilities.items.filter(({ src }) => !src.endsWith('/sala-directorio.webp')).slice(0, 3);

  return (
    <section aria-labelledby="home-facilities" className="border-y border-line bg-parchment py-12 sm:py-16">
      <div className="site-container">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <h2 id="home-facilities" className="section-heading">{facilities.title}</h2>
            <p className="mt-2 max-w-2xl leading-relaxed">{copy.facilitiesIntro}</p>
          </div>
          <Link className="text-link" href={`/${lang}/nosotros`}>
            {copy.facilitiesLink}
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
          </Link>
        </div>
        <ul className="grid gap-5 md:grid-cols-3">
          {spotlight.map(({ src, title, caption }) => (
            <li key={src}>
              <figure className="card-surface flex h-full flex-col overflow-hidden">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-line">
                  <Image
                    src={src}
                    alt={title}
                    fill
                    sizes="(min-width: 1280px) 380px, (min-width: 768px) 32vw, 100vw"
                    className="object-cover object-center"
                  />
                </div>
                <figcaption className="border-t border-line p-4 sm:p-5">
                  <h3 className="text-xl leading-snug">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed">{caption}</p>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function HomePage({ lang, t }: Props) {
  const copy = labels[lang];

  return (
    <>
      <Opening lang={lang} copy={copy} />

      <section aria-labelledby="home-practice-areas" className="site-container py-12 sm:py-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <h2 id="home-practice-areas" className="section-heading">{t['home.areas.title']}</h2>
            <p className="mt-2 max-w-2xl leading-relaxed">{copy.practiceIntro}</p>
          </div>
          <Link className="text-link" href={`/${lang}/areas`}>
            {t['home.areas.viewAll']}
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {home.practice_areas[lang].map(({ link, title, desc, icon }) => (
            <li key={link} className="min-w-0">
              <PracticeAreaLink href={`/${lang}${link}`} title={title} description={desc} icon={icon} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-commitment" className="site-container pb-12 sm:pb-16">
        <div className="grid gap-6 border-t border-line pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] lg:gap-12">
          <h2 id="home-commitment" className="section-heading">{copy.commitments}</h2>
          <ul className="grid gap-6 md:grid-cols-3">
            {home.commitment[lang].items.map(({ title, desc }, index) => (
              <li key={title} className="min-w-0 border-t border-gold-dark pt-4">
                <p aria-hidden="true" className="mb-2 text-xs font-semibold tracking-[0.12em] text-gold-dark">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="text-xl leading-snug">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Facilities lang={lang} copy={copy} />

      <section aria-labelledby="home-contact" className="site-container py-12 sm:py-16">
        <div className="card-surface flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-l-4 border-l-gold-dark p-6 sm:p-9">
          <div className="min-w-0">
            <h2 id="home-contact" className="section-heading">{copy.invitation}</h2>
            <p className="mt-2 max-w-2xl leading-relaxed">{copy.invitationCopy}</p>
          </div>
          <Link href={`/${lang}/contactenos`} className="button-primary">
            {copy.contact}
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.7} className="shrink-0" />
          </Link>
        </div>
      </section>
    </>
  );
}
