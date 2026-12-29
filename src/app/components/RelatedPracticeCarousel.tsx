'use client';

import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ReducedMotionConfig,
  scale,
  spring,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import type { Language } from '../../utils/i18n';
import { Reveal } from './MotionPrimitives';
import PracticeAreaLink from './PracticeAreaLink';

type Props = {
  lang: Language;
  items: { id: string; title: string; description: string }[];
};

function RelatedPracticeCarouselInner({ lang, items }: Props) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [hasNext, setHasNext] = useState(false);
  const [inView, setInView] = useState(false);
  const [autoRequested, setAutoRequested] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [pointerOver, setPointerOver] = useState(false);
  const [keyboardWithin, setKeyboardWithin] = useState(false);
  const english = lang === 'en';
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setHasPrevious(track.scrollLeft > 6);
    setHasNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 6);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    const visibility = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.3), { threshold: 0.3 });
    visibility.observe(track);
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReduceMotion(motionQuery.matches);
    updateMotion();
    motionQuery.addEventListener('change', updateMotion);
    return () => {
      observer.disconnect();
      visibility.disconnect();
      motionQuery.removeEventListener('change', updateMotion);
    };
  }, [items.length, measure]);

  const move = useCallback((direction: -1 | 1) => {
    const track = trackRef.current;
    const slide = track?.firstElementChild;
    if (!track || !slide) return;
    const step = slide.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    track.scrollBy({ left: direction * step, behavior });
  }, []);

  const canRotate = items.length > 1 && (hasPrevious || hasNext) && !reduceMotion;

  useEffect(() => {
    if (!canRotate || !autoRequested || !inView || pointerOver || keyboardWithin) return;
    const timer = window.setInterval(() => {
      const track = trackRef.current;
      if (!track || document.hidden) return;
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 6) {
        track.scrollTo({ left: 0, behavior: 'instant' });
      } else {
        move(1);
      }
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoRequested, canRotate, inView, keyboardWithin, move, pointerOver]);

  const control = 'inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-line text-ink transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark hover:bg-parchment/70 hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-line disabled:hover:bg-transparent disabled:hover:text-ink';

  return (
    <section
      aria-labelledby="related-practice-heading"
      className="site-container py-12 sm:py-16"
      onMouseEnter={() => setPointerOver(true)}
      onMouseLeave={() => setPointerOver(false)}
      onFocusCapture={(event) => setKeyboardWithin(!event.target.closest('[data-carousel-toggle]'))}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardWithin(false);
      }}
    >
      <Reveal variant="text">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h2 id="related-practice-heading" className="section-heading">{english ? 'Related practice areas' : 'Áreas de práctica relacionadas'}</h2>
          {items.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {canRotate && (
                <motion.button
                  type="button"
                  data-carousel-toggle=""
                  aria-controls="related-practice-track"
                  initial={{ transform: 'scale(1)' }}
                  whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
                  transition={press}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-ink transition-colors duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:text-gold-dark"
                  onClick={() => setAutoRequested((value) => !value)}
                >
                  {autoRequested ? <Pause aria-hidden="true" size={16} /> : <Play aria-hidden="true" size={16} />}
                  {autoRequested ? (english ? 'Pause' : 'Pausar') : (english ? 'Play' : 'Reproducir')}
                </motion.button>
              )}
              <motion.button
                type="button"
                className={control}
                aria-label={english ? 'Previous related area' : 'Área relacionada anterior'}
                aria-controls="related-practice-track"
                disabled={!hasPrevious}
                initial={{ transform: 'scale(1)' }}
                whileTap={{ transform: reduce || !hasPrevious ? 'scale(1)' : `scale(${scale.press})` }}
                transition={press}
                onClick={() => { setAutoRequested(false); move(-1); }}
              >
                <ArrowLeft aria-hidden="true" size={19} strokeWidth={1.5} />
              </motion.button>
              <motion.button
                type="button"
                className={control}
                aria-label={english ? 'Next related area' : 'Siguiente área relacionada'}
                aria-controls="related-practice-track"
                disabled={!hasNext}
                initial={{ transform: 'scale(1)' }}
                whileTap={{ transform: reduce || !hasNext ? 'scale(1)' : `scale(${scale.press})` }}
                transition={press}
                onClick={() => { setAutoRequested(false); move(1); }}
              >
                <ArrowRight aria-hidden="true" size={19} strokeWidth={1.5} />
              </motion.button>
            </div>
          )}
        </div>
      </Reveal>
      <Reveal variant="card" delay={90}>
        <ul id="related-practice-track" ref={trackRef} onScroll={measure} onTouchStart={() => setAutoRequested(false)} className="flex snap-x snap-mandatory scroll-px-1 gap-6 overflow-x-auto overscroll-x-contain p-1 pb-4 [scrollbar-width:thin]">
          {items.map(({ id, title, description }) => (
            <li key={id} className={'min-w-0 shrink-0 basis-[86%] snap-start border-t border-line pr-2 ' + (items.length === 2 ? 'sm:basis-2/3' : 'sm:basis-[calc((100%_-_1.5rem)/2)]')}>
              <PracticeAreaLink href={'/' + lang + '/areas/' + id} title={title} description={description} variant="editorial" />
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

export default function RelatedPracticeCarousel(props: Props) {
  return (
    <ReducedMotionConfig>
      <RelatedPracticeCarouselInner {...props} />
    </ReducedMotionConfig>
  );
}
