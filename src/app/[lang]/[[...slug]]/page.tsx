import { newsEnabled } from './features';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import areas from '../../../data/areas.json';
import directory from '../../../data/directorio.json';
import about from '../../../data/about.json';
import news from '../../../data/novedades.json';
import contact from '../../../data/contact.json';
import products from '../../../data/productos.json';
import sedes from '../../../data/sedes.json';
import es from '../../../data/es.json';
import en from '../../../data/en.json';
import { buildWhatsAppHref } from '../../../utils/contact';
import aboutStyles from './AboutPage.module.css';
import OfficeCarousel from '../../components/OfficeCarousel';
import DirectoryFilters from '../../components/DirectoryFilters';
import NewsTabs from '../../components/NewsTabs';
import ContactForm from '../../components/ContactForm';
import PageHero from '../../components/PageHero';
import { HeroBackdrop, PressAnchor, PressLink, Reveal, RevealGroup } from '../../components/MotionPrimitives';
import ServiceIcon from '../../components/ServiceIcon';
import type { Language } from '../../../utils/i18n';
import HomePage from './HomePage';
import PracticeAreas from './PracticeAreas';
import { getPublicRouteParams } from './routes';
import { SITE_ORIGIN } from '../../seo';

type Props = { params: Promise<{ lang: string; slug?: string[] }> };

export function generateStaticParams() {
  return getPublicRouteParams();
}

function summarizeMetaDescription(text: string): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= 160) return normalized;

  const shortened = normalized.slice(0, 159);
  const wordBoundary = shortened.lastIndexOf(' ');
  return `${shortened.slice(0, wordBoundary > 0 ? wordBoundary : shortened.length).replace(/[,:;.]$/, '')}…`;
}

function getRouteMetadata(language: Language, slug: string[]) {
  const [section, id] = slug;

  if (!section) {
    return language === 'en'
      ? {
          title: 'Legal Counsel for Businesses in Peru',
          description: 'We advise businesses and international clients on corporate matters, regulation and dispute resolution.',
        }
      : {
          title: 'Asesoría legal para empresas en Perú',
          description: 'Asesoramos a empresas y clientes internacionales en asuntos corporativos, regulatorios y de resolución de controversias.',
        };
  }

  if (section === 'areas') {
    if (!id) {
      return {
        title: areas[language].title,
        description: areas[language].subtitle,
      };
    }

    const area = areas[language].items.find((item) => item.id === id);
    return area
      ? { title: area.title, description: area.description }
      : null;
  }

  if (section === 'nosotros') {
    return {
      title: language === 'en' ? 'About the Firm' : 'Nosotros',
      description: summarizeMetaDescription(about.historia[language]),
    };
  }

  if (section === 'sedes') {
    return {
      title: sedes[language].title,
      description: sedes[language].subtitle,
    };
  }

  if (section === 'directorio') {
    if (!id) {
      return language === 'en'
        ? {
            title: 'Lawyers and Consultants',
            description: 'Meet the lawyers and consultants at Faynshteyn Abogados & Consultores.',
          }
        : {
            title: 'Abogados y consultores',
            description: 'Conozca al equipo de abogados y consultores de Faynshteyn Abogados & Consultores.',
          };
    }

    const member = directory.members.find((item) => item.id === id);
    if (!member) return null;

    const area = directory.filters.areas.find((item) => item.id === member.area)?.[language];
    const location = directory.filters.locations.find((item) => item.id === member.location)?.[language];
    const experience = summarizeMetaDescription(member.experience[language]);

    return {
      title: member.name,
      description: summarizeMetaDescription(
        [member.role[language], area, location, experience].filter(Boolean).join(' · '),
      ),
    };
  }

  if (section === 'productos-legales') {
    return {
      title: products[language].title,
      description: products[language].subtitle,
    };
  }

  if (section === 'contactenos') {
    return {
      title: contact[language].title,
      description: contact[language].subtitle,
    };
  }

  if (newsEnabled && section === 'novedades') {
    return {
      title: news[language].title,
      description: language === 'en'
        ? 'News, events and publications from Faynshteyn Abogados & Consultores.'
        : 'Noticias, eventos y publicaciones de Faynshteyn Abogados & Consultores.',
    };
  }

  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug = [] } = await params;
  if (lang !== 'es' && lang !== 'en') {
    return { robots: { index: false, follow: false } };
  }

  const language = lang as Language;
  const page = getRouteMetadata(language, slug);
  if (!page) return { robots: { index: false, follow: false } };

  const path = `/${language}${slug.length ? `/${slug.map(encodeURIComponent).join('/')}` : ''}`;
  const spanishPath = `/es${slug.length ? `/${slug.map(encodeURIComponent).join('/')}` : ''}`;
  const englishPath = `/en${slug.length ? `/${slug.map(encodeURIComponent).join('/')}` : ''}`;

  return {
    title: page.title,
    description: page.description,
    alternates: {
      canonical: path,
      languages: {
        es: spanishPath,
        en: englishPath,
      },
    },
    openGraph: {
      type: 'website',
      siteName: 'Faynshteyn Abogados & Consultores',
      title: page.title,
      description: page.description,
      url: new URL(path, SITE_ORIGIN).toString(),
      locale: language === 'es' ? 'es_PE' : 'en_US',
      alternateLocale: language === 'es' ? 'en_US' : 'es_PE',
    },
  };
}

export default async function RoutePage({ params }: Props) {
  const { lang: language, slug = [] } = await params;
  if (language !== 'es' && language !== 'en') notFound();

  const t = language === 'en' ? en : es;
  const [section, id] = slug;
  if (slug.length > 2 || (id && section !== 'areas' && section !== 'directorio')) notFound();
  if (!section) return <HomePage lang={language} t={t} />;

  if (section === 'areas') {
    return <PracticeAreas lang={language} id={id} subtitle={t['header.subtitle.areas']} />;
  }

  if (section === 'directorio') {
    if (id) {
      const member = directory.members.find((item) => item.id === id);
      if (!member) notFound();
      return <MemberProfile member={member} language={language} />;
    }

    return <DirectoryFilters data={directory} lang={language} />;
  }

  if (newsEnabled && section === 'novedades') {
    return (
      <>
        <PageHero title={news[language].title} subtitle={t['header.subtitle.news']} image="/images/headers/novedades.webp" />
        <NewsTabs data={news[language]} lang={language} />
      </>
    );
  }

  if (section === 'contactenos') return <ContactPage language={language} t={t} />;
  if (section === 'nosotros') return <AboutPage language={language} t={t} />;
  if (section === 'sedes') return <OfficeList language={language} />;
  if (section === 'productos-legales') return <LegalProducts language={language} contactLabel={t['nav.contact']} />;
  notFound();
}

function MemberProfile({ member, language }: { member: (typeof directory.members)[number]; language: Language }) {
  const english = language === 'en';
  const area = directory.filters.areas.find(({ id }) => id === member.area)?.[language];
  const location = directory.filters.locations.find(({ id }) => id === member.location)?.[language];
  const names = member.name.trim().split(/\s+/);
  const initials = names.length > 1 ? names[0][0] + names[names.length - 1][0] : names[0].slice(0, 2);
  const directoryHref = '/' + language + '/directorio';
  const contactHref = '/' + language + '/contactenos#consulta';

  return (
    <div key={member.id}>
      <header className="flex min-h-[calc(100svh-var(--site-nav-height))] flex-col border-b border-line bg-parchment">
        <div className="site-container flex flex-1 flex-col py-6 sm:py-9">
          <Reveal variant="text" delay={20} inView={false} asChild>
            <PressLink href={directoryHref} className="text-link group w-fit">
              <ArrowLeft
                aria-hidden="true"
                size={17}
                strokeWidth={1.5}
                className="transition-transform duration-200 ease-out group-hover:-translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              />
              {english ? 'Back to the directory' : 'Volver al directorio'}
            </PressLink>
          </Reveal>
          <div className="my-auto grid items-center gap-8 py-8 md:grid-cols-[minmax(0,1fr)_minmax(13rem,20rem)] lg:gap-14 lg:py-12">
            <div className="min-w-0">
              <Reveal variant="text" delay={40} inView={false} asChild>
                <p className="text-xs font-semibold tracking-[0.16em] text-gold-dark uppercase">
                  {member.role[language]}
                </p>
              </Reveal>
              <h1 className="mt-4 max-w-[22ch] text-[clamp(2.4rem,5.2vw,4.35rem)] leading-[1.08] capitalize [overflow-wrap:anywhere]">
                {member.name.toLocaleLowerCase(language)}
              </h1>
              <Reveal variant="text" delay={120} inView={false}>
                {(area || location) && (
                  <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
                    {[area, location].filter(Boolean).join(' · ')}
                  </p>
                )}
                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <PressLink
                    shine
                    className="group inline-flex min-h-11 items-center gap-2.5 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-ink-deep transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-ink hover:text-white"
                    href={contactHref}
                  >
                    {english ? 'Request a consultation' : 'Agendar una consulta'}
                    <ArrowRight
                      aria-hidden="true"
                      size={17}
                      strokeWidth={1.5}
                      className="transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                    />
                  </PressLink>
                  {member.email && (
                    <a className="text-link max-w-full [overflow-wrap:anywhere]" href={'mailto:' + member.email}>{member.email}</a>
                  )}
                </div>
              </Reveal>
            </div>
            <Reveal variant="card" delay={140} inView={false} asChild>
              <div className="relative aspect-[4/5] w-full max-w-[20rem] overflow-hidden rounded-xl border border-line bg-paper">
                {member.image ? (
                  <Image src={member.image} alt="" fill priority sizes="(min-width: 768px) 320px, (min-width: 400px) 320px, 90vw" className="rounded-none object-cover object-top" />
                ) : (
                  <div aria-hidden="true" className="absolute inset-0 grid place-items-center">
                    <span className="grid size-28 place-items-center rounded-full border border-gold-dark/35 font-serif text-4xl text-gold-dark">{initials}</span>
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </header>
      <section aria-labelledby="member-experience" className="site-container py-12 sm:py-16">
        <Reveal variant="text" asChild>
          <div className="max-w-3xl border-t border-line pt-6">
            <h2 id="member-experience" className="section-heading">{english ? 'Professional experience' : 'Experiencia profesional'}</h2>
            <p className="mt-5 text-base leading-relaxed whitespace-pre-line sm:text-lg">{member.experience[language]}</p>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

function ContactPage({ language, t }: { language: Language; t: typeof es }) {
  const data = contact[language];
  const english = language === 'en';
  const { email, phone, socials } = contact.channels;
  const phoneNumber = phone.replace(/\D/g, '');
  const whatsappHref = buildWhatsAppHref(phone, data.whatsappMessage);

  return (
    <div key="contact">
      <header className="on-dark relative isolate overflow-hidden border-b border-line bg-ink-deep text-white">
        <HeroBackdrop>
          <Image
            src="/images/headers/contactenos.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="rounded-none object-cover object-[38%_20%] md:object-[center_20%]"
          />
        </HeroBackdrop>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black/95 via-black/70 to-black/30 md:bg-linear-to-r md:from-black/92 md:via-black/72 md:to-black/25"
        />
        <div className="site-container relative flex min-h-[calc(100svh-var(--site-nav-height))] flex-col justify-end py-10 sm:py-14 lg:py-16">
          <div className="min-w-0 max-w-2xl">
            <Reveal variant="text" delay={40} inView={false} asChild>
              <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-gold uppercase">
                <span aria-hidden="true" className="w-10 border-t border-gold" />
                {english ? 'Confidential advisory' : 'Atención confidencial'}
              </p>
            </Reveal>
            <h1 className="mt-4 text-[clamp(2.65rem,6vw,5rem)] leading-[1.05] text-white">
              {data.title}
            </h1>
            <Reveal variant="text" delay={110} inView={false} asChild>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/95 sm:text-lg">
                {data.subtitle}
              </p>
            </Reveal>
            <Reveal variant="text" delay={180} inView={false} asChild>
              <div className="mt-6 flex flex-wrap items-center gap-5">
                <PressAnchor
                  shine
                  href="#consulta"
                  className="group inline-flex min-h-11 items-center gap-3 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-ink-deep transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-white focus-visible:outline-white"
                >
                  {english ? 'Send an inquiry' : 'Enviar consulta'}
                  <ArrowDown
                    aria-hidden="true"
                    size={16}
                    strokeWidth={1.6}
                    className="transition-transform duration-200 ease-out group-hover:translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                  />
                </PressAnchor>
                <PressAnchor
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-11 items-center gap-2 border-b border-gold/80 px-1 text-sm font-semibold text-white transition-[color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-white hover:text-gold"
                >
                  {english ? 'Direct WhatsApp' : 'WhatsApp directo'}
                  <ArrowUpRight
                    aria-hidden="true"
                    size={16}
                    strokeWidth={1.6}
                    className="transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-0"
                  />
                </PressAnchor>
              </div>
            </Reveal>
          </div>
        </div>
      </header>
      <div className="site-container grid items-start gap-6 py-10 sm:py-14 lg:grid-cols-[1fr_1.5fr] lg:gap-8">
        <RevealGroup variant="card" holdDelay={100} asChild>
          <section className="card-surface p-6 sm:p-8">
            <h2 className="text-2xl leading-tight">{english ? 'Contact information' : 'Información de contacto'}</h2>
            <address className="mt-4 grid gap-4 text-sm not-italic">
              <p>{data.info.address}</p>
              <a className="text-gold-dark underline-offset-4 hover:underline" href={`tel:+${phoneNumber}`}>
                <span className="mr-2 text-xs font-semibold">{t['contact.label.phone']}</span>
                {phone}
              </a>
              <a className="text-gold-dark underline-offset-4 hover:underline [overflow-wrap:anywhere]" href={`mailto:${email}`}>{email}</a>
            </address>
            <PressAnchor
              shine
              className="button-primary group mt-5"
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
              <ArrowUpRight
                aria-hidden="true"
                size={16}
                className="transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-0"
              />
            </PressAnchor>
            <nav aria-labelledby="contact-socials" className="mt-6 border-t border-line pt-5">
              <h3 id="contact-socials" className="font-sans text-sm font-semibold">
                {english ? 'Social media' : 'Redes sociales'}
              </h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {socials.map(({ label, href }) => (
                  <li key={label}>
                    <PressAnchor
                      className="group inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-medium text-gold-dark transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark hover:bg-parchment/70 hover:text-ink"
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {label}
                      <ArrowUpRight
                        aria-hidden="true"
                        size={14}
                        className="transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-0"
                      />
                    </PressAnchor>
                  </li>
                ))}
              </ul>
            </nav>
          </section>
          <ContactForm language={language} labels={data.form} whatsappPhone={phone} />
        </RevealGroup>
      </div>
    </div>
  );
}

function AboutPage({ language, t }: { language: Language; t: typeof es }) {
  const mission = about.mision[language];
  const vision = about.vision[language];

  return (
    <>
      <header className="on-dark relative isolate flex min-h-[calc(100svh-var(--site-nav-height))] flex-col items-center justify-center overflow-hidden bg-ink-deep px-6 pt-12 pb-24 text-center">
        <HeroBackdrop className="absolute inset-0 -z-20">
          <Image src="/images/estudio/sala-directorio.webp" alt="" fill priority sizes="100vw"
            className="rounded-none object-cover object-[center_44%]" />
        </HeroBackdrop>
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-black/75 via-black/55 to-black/80" />
        <Reveal variant="text" delay={40} inView={false} asChild>
          <p className="mb-4 text-xs font-semibold tracking-[0.16em] text-gold uppercase">
            Faynshteyn Abogados &amp; Consultores
          </p>
        </Reveal>
        <h1 className="max-w-2xl font-sans text-[clamp(1.5rem,2.1vw,2.125rem)] leading-snug font-light text-balance text-white">
          {t['header.subtitle.about']}
        </h1>
        <Reveal variant="text" delay={150} inView={false} asChild>
          <PressAnchor href="#quienes-somos"
            className="group absolute bottom-0 flex min-h-14 w-[85%] max-w-md items-center justify-center gap-3 border border-b-0 border-white/70 bg-black/20 text-xs font-semibold tracking-widest text-white uppercase transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-black/50 focus-visible:outline-gold">
            {language === 'en' ? 'Who we are' : 'Quiénes somos'}
            <ArrowDown
              aria-hidden="true"
              size={15}
              className="transition-transform duration-200 ease-out group-hover:translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
            />
          </PressAnchor>
        </Reveal>
      </header>

      <Reveal variant="text" asChild>
        <section aria-labelledby="quienes-somos" className="site-container py-11 text-center">
          <h2 id="quienes-somos" className="scroll-mt-[calc(var(--site-nav-height)+2rem)] font-sans text-lg font-extrabold tracking-wide text-gold-dark uppercase">
            {t['nav.about']}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-[0.9375rem] leading-snug text-pretty text-ink-muted">
            {about.historia[language]}
          </p>
          <div className="mt-5 flex flex-col items-center gap-1">
            <button type="button" disabled aria-describedby="brochure-status"
              className="cursor-not-allowed text-sm font-semibold text-gold-dark uppercase underline underline-offset-4">
              {language === 'en' ? 'Download brochure' : 'Descargar brochure'}
            </button>
            <span id="brochure-status" className="text-xs text-ink-muted">
              {language === 'en' ? 'Coming soon' : 'Próximamente'}
            </span>
          </div>
        </section>
      </Reveal>

      <div className={aboutStyles.band}>
        <div className={aboutStyles.values}>
          <RevealGroup variant="card" holdDelay={90} asChild>
            <section className="md:text-right">
              <h2 className="font-sans text-lg font-extrabold tracking-wide text-gold-dark">{mission.title}</h2>
              <span aria-hidden="true" className="mx-auto mt-1 mb-3 block w-5 border-t border-gold md:mr-0" />
              <p className="text-[0.9375rem] leading-snug text-pretty text-ink-muted">{mission.text}</p>
            </section>
            <div className={aboutStyles.brand}>
              <Image src="/images/intro/logo_fondo_transparente.png" alt="Faynshteyn Abogados & Consultores"
                width={150} height={134} className="h-auto w-24" />
              <span aria-hidden="true" className="font-serif text-lg tracking-wider text-ink uppercase">Faynshteyn</span>
              <span aria-hidden="true" className="text-[0.65rem] tracking-widest text-gold-dark uppercase">Abogados &amp; Consultores</span>
            </div>
            <section className="md:text-left">
              <h2 className="font-sans text-lg font-extrabold tracking-wide text-gold-dark">{vision.title}</h2>
              <span aria-hidden="true" className="mx-auto mt-1 mb-3 block w-5 border-t border-gold md:ml-0" />
              <p className="text-[0.9375rem] leading-snug text-pretty text-ink-muted">{vision.text}</p>
            </section>
          </RevealGroup>
        </div>
      </div>
    </>
  );
}

function OfficeList({ language }: { language: Language }) {
  const data = sedes[language];
  const english = language === 'en';
  const contactHref = '/' + language + '/contactenos#consulta';

  return (
    <div key="offices">
      <header className="on-dark relative isolate overflow-hidden bg-ink-deep text-white">
        <HeroBackdrop>
          <Image src="/images/estudio/sala-conferencias.webp" alt="" fill priority sizes="100vw" className="rounded-none object-cover object-center" />
        </HeroBackdrop>
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/95 via-black/65 to-black/25 md:bg-linear-to-r md:from-black/90 md:via-black/65 md:to-black/25" />
        <div className="site-container relative flex min-h-[calc(100svh-var(--site-nav-height))] flex-col items-start justify-end py-10 sm:py-14 lg:py-16">
          <Reveal variant="text" delay={40} inView={false} asChild>
            <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.17em] text-gold uppercase">
              <span aria-hidden="true" className="w-10 border-t border-gold" />
              {english ? 'Where to find us' : 'Dónde encontrarnos'}
            </p>
          </Reveal>
          <h1 className="mt-4 text-[clamp(2.65rem,6vw,5rem)] leading-[1.05] text-white">{data.title}</h1>
          <Reveal variant="text" delay={110} inView={false} asChild>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/95 sm:text-lg">{data.subtitle}</p>
          </Reveal>
          <Reveal variant="text" delay={180} inView={false} asChild>
            <div className="mt-5">
              <PressAnchor
                href="#office-locations"
                className="group inline-flex min-h-11 items-center gap-2.5 border-b border-gold text-sm font-semibold text-white transition-[color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-white hover:text-gold"
              >
                {english ? 'See locations' : 'Ver ubicaciones'}
                <ArrowDown
                  aria-hidden="true"
                  size={16}
                  strokeWidth={1.5}
                  className="transition-transform duration-200 ease-out group-hover:translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                />
              </PressAnchor>
            </div>
          </Reveal>
        </div>
      </header>

      <OfficeCarousel lang={language} />
      <section aria-labelledby="office-contact" className="site-container py-12 sm:py-16">
        <Reveal variant="text" asChild>
          <div className="mb-8 max-w-2xl">
            <h2 id="office-contact" className="section-heading scroll-mt-[calc(var(--site-nav-height)+1rem)]">{english ? 'Locations and contact details' : 'Ubicaciones y contacto'}</h2>
            <p className="mt-3 text-base leading-relaxed">{english ? 'Contact either office to arrange a visit or consultation.' : 'Comuníquese con la sede de su preferencia para coordinar una visita o consulta.'}</p>
          </div>
        </Reveal>
        <div className="grid gap-8 md:grid-cols-2 xl:gap-14">
          <RevealGroup variant="card" holdDelay={100} asChild>
            {data.items.map(({ city, country, address, phone, email }) => {
              const directions = new URL('https://www.google.com/maps/dir/');
              directions.searchParams.set('api', '1');
              directions.searchParams.set('destination', address);
              return (
                <article key={city} className="flex min-w-0 flex-col border-t border-gold-dark/55 pt-6 pb-2">
                  <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-gold-dark uppercase">
                    <MapPin aria-hidden="true" size={16} strokeWidth={1.6} />
                    {country}
                  </p>
                  <h3 className="mt-3 text-[clamp(1.9rem,4vw,3rem)] leading-tight">{city}</h3>
                  <address className="mt-4 flex flex-1 flex-col gap-4 text-base leading-relaxed not-italic text-ink-muted">
                    <p className="max-w-md text-ink">{address}</p>
                    <div className="grid gap-y-3 border-t border-line pt-4 sm:grid-cols-2 sm:gap-x-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink">{english ? 'Phone' : 'Teléfono'}</p>
                        <a className="text-link mt-0.5" href={'tel:' + phone.replace(/[^+\d]/g, '')}>{phone}</a>
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink">{english ? 'Email' : 'Correo'}</p>
                        <a className="text-link mt-0.5 max-w-full [overflow-wrap:anywhere]" href={'mailto:' + email}>{email}</a>
                      </div>
                    </div>
                  </address>
                  <PressAnchor
                    className="group mt-5 inline-flex min-h-11 w-fit items-center gap-2.5 rounded-md border border-line bg-parchment px-4 py-2 text-sm font-semibold text-ink transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark hover:bg-paper hover:text-gold-dark"
                    href={directions.href}
                  >
                    {english ? 'Get directions' : 'Cómo llegar'}
                    <ArrowUpRight
                      aria-hidden="true"
                      size={17}
                      strokeWidth={1.5}
                      className="transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-0"
                    />
                  </PressAnchor>
                </article>
              );
            })}
          </RevealGroup>
        </div>
      </section>

      <section className="border-y border-line bg-parchment">
        <Reveal variant="text" asChild>
          <div className="site-container flex flex-wrap items-center justify-between gap-5 py-8">
            <h2 className="text-2xl leading-tight">{english ? 'Would you like to arrange a consultation?' : '¿Desea coordinar una consulta?'}</h2>
            <PressLink
              shine
              href={contactHref}
              className="group inline-flex min-h-11 items-center gap-2.5 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-ink-deep transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-ink hover:text-white"
            >
              {english ? 'Contact the firm' : 'Contactar al estudio'}
              <ArrowRight
                aria-hidden="true"
                size={17}
                strokeWidth={1.5}
                className="transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              />
            </PressLink>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

function LegalProducts({ language, contactLabel }: { language: Language; contactLabel: string }) {
  const data = products[language];
  const english = language === 'en';
  const columns = 'md:grid-cols-[minmax(0,1.05fr)_minmax(0,1.5fr)_minmax(0,0.6fr)] md:gap-6 lg:gap-10';

  return (
    <>
      <PageHero title={data.title} subtitle={data.subtitle} image="/images/headers/productos-legales.webp">
        <PressLink
          shine
          className="group inline-flex min-h-11 items-center gap-3 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-ink-deep transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-white focus-visible:outline-white"
          href={`/${language}/contactenos#consulta`}
        >
          {contactLabel}
          <ArrowRight
            aria-hidden="true"
            size={17}
            strokeWidth={1.6}
            className="transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
          />
        </PressLink>
        <PressAnchor
          href="#productos-lista"
          className="group inline-flex min-h-11 items-center gap-2 border-b border-gold/80 px-1 text-sm font-semibold text-white transition-[color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-white hover:text-gold"
        >
          {english ? 'View products' : 'Ver productos'}
          <ArrowDown
            aria-hidden="true"
            size={16}
            strokeWidth={1.6}
            className="transition-transform duration-200 ease-out group-hover:translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
          />
        </PressAnchor>
      </PageHero>
      <div id="productos-lista" className="site-container scroll-mt-[calc(var(--site-nav-height)+1rem)] py-10 sm:py-14">
        <Reveal variant="text" asChild>
          <div aria-hidden="true" className={`hidden px-7 pb-3 text-xs font-medium tracking-wider text-ink-muted uppercase md:grid ${columns}`}>
            <span>{english ? 'Product' : 'Producto'}</span>
            <span>{english ? 'Scope' : 'Alcance'}</span>
            <span className="text-right">{english ? 'Engagement' : 'Contratación'}</span>
          </div>
        </Reveal>
        <ul className="grid gap-3">
          <RevealGroup variant="card" holdDelay={70} asChild>
            {data.items.map(({ title, description, price, priceOnRequest, icon }) => (
              <li className={`card-surface grid items-start gap-2.5 p-5 transition-[border-color,box-shadow] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark/70 hover:shadow-sm md:p-7 ${columns}`} key={title}>
                <div className="flex items-start gap-3">
                  <ServiceIcon name={icon} />
                  <h2 className="text-xl leading-snug sm:text-2xl">{title}</h2>
                </div>
                <p className="pl-8 text-sm leading-relaxed md:pt-1 md:pl-0">{description}</p>
                <div className="pl-8 text-sm md:pt-1 md:pl-0 md:text-right">
                  {priceOnRequest ? (
                    <PressLink
                      href={`/${language}/contactenos`}
                      aria-label={english ? `Contact us about ${title}` : `Consultar por ${title}`}
                      className="group inline-flex min-h-11 items-center gap-1.5 text-gold-dark underline underline-offset-4 transition-colors duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:text-ink md:min-h-6"
                    >
                      {price}
                      <ArrowRight
                        aria-hidden="true"
                        size={15}
                        strokeWidth={1.5}
                        className="transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                      />
                    </PressLink>
                  ) : <p className="font-medium text-ink">{price}</p>}
                </div>
              </li>
            ))}
          </RevealGroup>
        </ul>
      </div>
    </>
  );
}
