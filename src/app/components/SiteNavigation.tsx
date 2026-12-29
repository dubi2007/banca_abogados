'use client';

import { ArrowRight, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
import { Highlight, HighlightItem } from '@animate-ui/react/primitives/effects/highlight';
import {
  blur,
  ReducedMotionConfig,
  scale,
  spring,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import type { Language } from '../../utils/i18n';
import { PressLink } from './MotionPrimitives';

type SiteNavigationProps = {
  lang: Language;
  links: { path: string; label: string }[];
};

function SiteNavigationInner({ lang, links }: SiteNavigationProps) {
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const reduce = useShouldReduceMotion();
  const selection = useTempoTransition(spring.selection);
  const press = useTempoTransition(spring.press);
  const menuTransition = useTempoTransition(transition.menu);

  return (
    <div
      className="site-container flex min-h-[var(--site-nav-height)] items-center justify-between gap-1.5 sm:gap-3 xl:gap-5"
      onBlur={(event) => {
        if (expanded && !event.currentTarget.contains(event.relatedTarget)) {
          setExpanded(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && expanded) {
          setExpanded(false);
          toggle.current?.focus();
        }
      }}
    >
      <Link
        href={`/${lang}/`}
        className="flex min-h-11 shrink-0 items-center gap-2 hover:text-gold-dark sm:gap-3"
        onClick={() => setExpanded(false)}
      >
        <Image
          src="/images/intro/logo_fondo_transparente.png"
          alt=""
          width={48}
          height={42}
          unoptimized
          className="h-auto w-9 sm:w-12"
        />
        <span>
          <span className="block font-serif text-sm leading-tight tracking-[0.07em] sm:text-lg">FAYNSHTEYN</span>
          <span className="mt-1 hidden text-[0.53rem] font-medium tracking-widest text-ink-muted uppercase min-[375px]:block">
            {lang === 'en' ? 'Lawyers & Consultants' : 'Abogados & Consultores'}
          </span>
        </span>
      </Link>

      <motion.button
        ref={toggle}
        className="order-last grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg border border-line transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark hover:bg-parchment/70 hover:text-gold-dark lg:hidden"
        type="button"
        initial={{ transform: 'scale(1)' }}
        whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
        transition={press}
        aria-label={lang === 'en' ? 'Menu' : 'Menú'}
        aria-expanded={expanded}
        aria-controls="main-navigation-mobile"
        onClick={() => setExpanded((open) => !open)}
      >
        {expanded ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
      </motion.button>

      {/* Desktop navigation remains mounted with gliding active indicator */}
      <nav
        id="main-navigation"
        aria-label={lang === 'en' ? 'Main navigation' : 'Navegación principal'}
        className="hidden lg:ml-auto lg:block"
      >
        <Highlight hover click={false} controlledItems className="rounded-md bg-parchment">
          <ul className="flex items-center gap-0.5 xl:gap-1">
            {links.map(({ path, label }) => {
              const href = `/${lang}/${path}`;
              const current = pathname === href ? 'page' : pathname.startsWith(`${href}/`) ? 'location' : undefined;
              const isContact = path === 'contactenos';

              return (
                <li key={path}>
                  {isContact ? (
                    <PressLink
                      shine
                      href={href}
                      aria-current={current}
                      className="ml-2 inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-lg bg-ink px-3 text-sm font-medium text-white transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-gold-dark xl:px-4"
                    >
                      {label}
                      <ArrowRight aria-hidden="true" size={15} strokeWidth={1.5} />
                    </PressLink>
                  ) : (
                    <HighlightItem value={path} asChild>
                      <Link
                        href={href}
                        aria-current={current}
                        className="relative z-10 flex min-h-11 items-center whitespace-nowrap rounded-md px-2 text-sm font-medium text-ink transition-colors duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:text-gold-dark [&[aria-current]]:text-gold-dark xl:px-2.5"
                      >
                        {label}
                        {current && (
                          <motion.span
                            layoutId="site-nav-active"
                            transition={selection}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-2 bottom-1 h-0.5 bg-gold-dark xl:inset-x-2.5"
                          />
                        )}
                      </Link>
                    </HighlightItem>
                  )}
                </li>
              );
            })}
          </ul>
        </Highlight>
      </nav>

      {/* Mobile navigation animated menu */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.nav
            key="mobile-nav"
            id="main-navigation-mobile"
            aria-label={lang === 'en' ? 'Main navigation' : 'Navegación principal'}
            initial={{ opacity: 0, y: reduce ? 0 : -6, filter: blur.icon }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: reduce ? 0 : -6, filter: blur.icon, transition: menuTransition }}
            transition={menuTransition}
            data-lenis-prevent
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--site-nav-height)-1px)] overflow-y-auto overscroll-contain border-y border-line bg-paper lg:hidden"
          >
            <ul className="px-5 pt-1 pb-4 sm:px-8">
              {links.map(({ path, label }) => {
                const href = `/${lang}/${path}`;
                const current = pathname === href ? 'page' : pathname.startsWith(`${href}/`) ? 'location' : undefined;
                const isContact = path === 'contactenos';

                return (
                  <li key={path}>
                    {isContact ? (
                      <PressLink
                        shine
                        href={href}
                        aria-current={current}
                        className="mt-3 inline-flex min-h-11 items-center gap-3 rounded-lg bg-ink px-4 text-sm font-medium text-white transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-gold-dark"
                        onClick={() => setExpanded(false)}
                      >
                        {label}
                        <ArrowRight aria-hidden="true" size={15} strokeWidth={1.5} />
                      </PressLink>
                    ) : (
                      <Link
                        href={href}
                        aria-current={current}
                        className="flex min-h-11 items-center border-b border-line text-sm font-medium text-ink transition-colors duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:text-gold-dark [&[aria-current]]:text-gold-dark [&[aria-current]]:underline [&[aria-current]]:underline-offset-[0.4em]"
                        onClick={() => setExpanded(false)}
                      >
                        {label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>

      <div
        role="group"
        className="ml-auto flex shrink-0 items-center text-xs font-semibold lg:ml-0 lg:border-l lg:border-line lg:pl-2 xl:pl-4"
        aria-label={lang === 'en' ? 'Language' : 'Idioma'}
      >
        {(['es', 'en'] as const).map((option) => {
          const isCurrent = option === lang;
          return (
            <Link
              key={option}
              href={pathname.replace(/^\/(?:es|en)(?=\/|$)/, `/${option}`)}
              hrefLang={option}
              lang={option}
              aria-label={option === 'es' ? 'Español' : 'English'}
              aria-current={isCurrent ? 'true' : undefined}
              className="relative grid min-h-11 min-w-7 place-items-center text-ink-muted transition-colors duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:text-gold-dark aria-current:text-gold-dark"
              onClick={() => setExpanded(false)}
            >
              {option.toUpperCase()}
              {isCurrent && (
                <motion.span
                  layoutId="site-lang-active"
                  transition={selection}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1 bottom-2.5 h-0.5 bg-gold-dark"
                />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function SiteNavigation(props: SiteNavigationProps) {
  return (
    <ReducedMotionConfig>
      <SiteNavigationInner {...props} />
    </ReducedMotionConfig>
  );
}
