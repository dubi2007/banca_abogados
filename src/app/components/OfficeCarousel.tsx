'use client';

import Image from 'next/image';
import { motion } from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  ReducedMotionConfig,
  scale,
  spring,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import offices from '../../data/sedes.json';
import type { Language } from '../../utils/i18n';
import { Reveal } from './MotionPrimitives';
import styles from './OfficeCarousel.module.css';

function OfficeCarouselInner({ lang }: { lang: Language }) {
  const en = lang === 'en';
  const items = offices[lang].items;
  const [active, setActive] = useState(0);
  const start = useRef(0);
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);
  const selection = useTempoTransition(spring.selection);
  const move = (step: number) => setActive(i => (i + step + items.length) % items.length);

  return (
    <section id="office-locations" aria-labelledby="office-title" className="scroll-mt-24 border-t border-line bg-paper py-14 text-center sm:py-20">
      <Reveal variant="text" asChild>
        <h2 id="office-title" className="mb-10 font-sans text-xl font-medium text-ink-muted uppercase">
          {en ? 'Our ' : 'Nuestras '}<strong className="text-gold-dark">{en ? 'offices' : 'sedes'}</strong>
        </h2>
      </Reveal>
      <Reveal variant="card" delay={90}>
        <div className={styles.carousel}>
          <motion.button
            type="button"
            className={styles.arrow}
            initial={{ transform: 'scale(1)' }}
            whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
            transition={press}
            onClick={() => move(-1)}
            aria-label={en ? 'Previous office' : 'Sede anterior'}
          >
            <ChevronLeft aria-hidden="true" />
          </motion.button>
          <div className={styles.deck}
            onTouchStart={e => { start.current = e.touches[0].clientX; }}
            onTouchEnd={e => {
              const distance = start.current - e.changedTouches[0].clientX;
              if (Math.abs(distance) > 50) move(Math.sign(distance));
            }}>
            {items.map(({ city, country, address, image }, index) => (
              <div key={city} className={styles.card} data-active={index === active}>
                <Image src={image} alt="" fill sizes="(max-width: 640px) 68vw, 340px" className="object-cover" />
                {index === active ? (
                  <a className={styles.map} href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(address)}>
                    <span className="flex items-center justify-end gap-2 text-xs font-semibold uppercase">
                      {en ? 'Get directions' : 'Ubicar sede'} <ArrowUpRight size={18} aria-hidden="true" />
                    </span>
                    <span>
                      <span className="text-xs font-semibold tracking-widest text-gold uppercase">{country}</span>
                      <strong className="my-1 block text-2xl uppercase">{city}</strong>
                      <span className="block text-sm leading-relaxed"><MapPin aria-hidden="true" size={15} className="mr-1 inline" />{address}</span>
                    </span>
                  </a>
                ) : (
                  <button className={styles.back} type="button" onClick={() => setActive(index)}>{city}</button>
                )}
              </div>
            ))}
          </div>
          <motion.button
            type="button"
            className={styles.arrow}
            initial={{ transform: 'scale(1)' }}
            whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
            transition={press}
            onClick={() => move(1)}
            aria-label={en ? 'Next office' : 'Siguiente sede'}
          >
            <ChevronRight aria-hidden="true" />
          </motion.button>
        </div>
      </Reveal>
      <p aria-live="polite" className="sr-only">{items[active].city}, {items[active].country}</p>
      <div className="mt-8 flex justify-center gap-5">
        {items.map(({ city }, index) => {
          const isCurrent = active === index;
          return (
            <button
              key={city}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => setActive(index)}
              className="relative min-h-11 cursor-pointer text-sm text-ink-muted transition-colors duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:text-ink aria-pressed:font-semibold aria-pressed:text-gold-dark"
            >
              {city}
              {isCurrent && (
                <motion.span
                  layoutId="office-city-active"
                  transition={selection}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-gold"
                />
              )}
            </button>
          );
        })}
      </div>
      <details className="mx-auto mt-4 max-w-xl px-5 text-xs leading-6 text-ink-muted">
        <summary className="cursor-pointer">{en ? 'Photo credits' : 'Créditos fotográficos'}</summary>
        <p><a className="underline" href="https://commons.wikimedia.org/wiki/File:Centro_financiero_en_el_Per%C3%BA_3.jpg">Lima · Ciudades</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>
        <p><a className="underline" href="https://commons.wikimedia.org/wiki/File:Delray_Beach,_Florida_aerial_view.jpg">Delray Beach · Quintin Soloviev</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
        <p>{en ? 'Cropped and converted to WebP.' : 'Imágenes recortadas y convertidas a WebP.'}</p>
      </details>
    </section>
  );
}

export default function OfficeCarousel(props: { lang: Language }) {
  return (
    <ReducedMotionConfig>
      <OfficeCarouselInner {...props} />
    </ReducedMotionConfig>
  );
}
