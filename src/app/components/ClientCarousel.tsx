'use client';

import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  ReducedMotionConfig,
  scale,
  spring,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import styles from './ClientCarousel.module.css';
import Image from 'next/image';
import partnersData from '../../data/partners.json';
import { Reveal } from './MotionPrimitives';

const { partners } = partnersData;

function ClientCarouselInner({ english }: { english: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  const [isPaused, setIsPaused] = useState(true);
  const [inView, setInView] = useState(true);
  const userControlledMotion = useRef(false);
  const touchX = useRef(0);
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      if (!userControlledMotion.current) setIsPaused(preference.matches);
    };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  function move(direction: number) {
    const animation = track.current?.getAnimations()[0];
    if (!animation) return;
    const duration = Number(animation.effect?.getTiming().duration);
    const step = duration / partners.length;
    animation.currentTime = (Number(animation.currentTime) + direction * step + duration) % duration;
  }

  return (
    <section ref={sectionRef} aria-labelledby="clients" className="border-y border-line bg-parchment py-12 sm:py-16">
      <div className="site-container">
        <Reveal variant="text" asChild>
          <h2 id="clients" className="section-heading">{english ? 'Our clients' : 'Nuestros clientes'}</h2>
        </Reveal>
        <Reveal variant="card" delay={80}>
          <div
            className={`${styles.viewport} mt-8`}
            onTouchStart={(event) => { touchX.current = event.touches[0].clientX; }}
            onTouchEnd={(event) => {
              const distance = touchX.current - event.changedTouches[0].clientX;
              if (Math.abs(distance) > 40) move(Math.sign(distance));
            }}
          >
            <div ref={track} className={styles.track} data-paused={isPaused || !inView}>
              {[false, true].map((duplicate) => (
                <ul key={String(duplicate)} aria-hidden={duplicate} aria-labelledby="clients" className="flex shrink-0">
                  {partners.map(({ name, logo, showName }) => (
                    <li key={name} className="flex h-28 flex-col items-center justify-center gap-2 border-r border-line px-6 text-3xl font-semibold text-ink">
                      <Image src={logo} alt={showName ? '' : name} width={180} height={72} className={`h-16 w-44 object-contain ${logo.endsWith('aspis.png') ? 'brightness-50' : ''}`} />
                      {showName && <span className="text-sm">{name}</span>}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </Reveal>
        <div className="mt-5 flex items-center justify-center gap-2">
          <motion.button
            type="button"
            initial={{ transform: 'scale(1)' }}
            whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
            transition={press}
            aria-label={english ? 'Previous clients' : 'Clientes anteriores'}
            onClick={() => move(-1)}
            className="grid size-11 cursor-pointer place-items-center border border-line bg-paper text-ink transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark hover:bg-parchment/70 hover:text-gold-dark"
          >
            <ChevronLeft aria-hidden="true" size={18} />
          </motion.button>
          <motion.button
            type="button"
            initial={{ transform: 'scale(1)' }}
            whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
            transition={press}
            aria-label={isPaused
              ? (english ? 'Resume client carousel' : 'Reanudar carrusel de clientes')
              : (english ? 'Pause client carousel' : 'Pausar carrusel de clientes')}
            onClick={() => {
              userControlledMotion.current = true;
              setIsPaused((paused) => !paused);
            }}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 border border-line bg-paper px-3 text-xs font-medium text-ink transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark hover:bg-parchment/70 hover:text-gold-dark"
          >
            {isPaused
              ? <Play aria-hidden="true" size={15} />
              : <Pause aria-hidden="true" size={15} />}
            <span>
              {isPaused
                ? (english ? 'Resume' : 'Reanudar')
                : (english ? 'Pause' : 'Pausar')}
            </span>
          </motion.button>
          <motion.button
            type="button"
            initial={{ transform: 'scale(1)' }}
            whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
            transition={press}
            aria-label={english ? 'Next clients' : 'Clientes siguientes'}
            onClick={() => move(1)}
            className="grid size-11 cursor-pointer place-items-center border border-line bg-paper text-ink transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark hover:bg-parchment/70 hover:text-gold-dark"
          >
            <ChevronRight aria-hidden="true" size={18} />
          </motion.button>
        </div>
      </div>
    </section>
  );
}

export default function ClientCarousel(props: { english: boolean }) {
  return (
    <ReducedMotionConfig>
      <ClientCarouselInner {...props} />
    </ReducedMotionConfig>
  );
}
