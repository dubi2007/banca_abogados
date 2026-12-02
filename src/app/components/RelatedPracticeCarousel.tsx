'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../../utils/i18n';
import PracticeAreaLink from './PracticeAreaLink';

type Props = {
  lang: Language;
  items: { id: string; title: string; description: string }[];
};

export default function RelatedPracticeCarousel({ lang, items }: Props) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [hasNext, setHasNext] = useState(false);
  const english = lang === 'en';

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
    return () => observer.disconnect();
  }, [items.length, measure]);

  function move(direction: -1 | 1) {
    const track = trackRef.current;
    const slide = track?.firstElementChild;
    if (!track || !slide) return;
    const step = slide.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    track.scrollBy({ left: direction * step, behavior });
  }

  const control = 'inline-grid size-11 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:border-gold-dark hover:text-gold-dark disabled:opacity-35 disabled:hover:border-line disabled:hover:text-ink';

  return (
    <section aria-labelledby="related-practice-heading" className="site-container py-12 sm:py-16">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h2 id="related-practice-heading" className="section-heading">{english ? 'Related practice areas' : 'Áreas de práctica relacionadas'}</h2>
        {items.length > 1 && (
          <div className="flex gap-2">
            <button type="button" className={control} aria-label={english ? 'Previous related area' : 'Área relacionada anterior'} aria-controls="related-practice-track" disabled={!hasPrevious} onClick={() => move(-1)}>
              <ArrowLeft aria-hidden="true" size={19} strokeWidth={1.5} />
            </button>
            <button type="button" className={control} aria-label={english ? 'Next related area' : 'Siguiente área relacionada'} aria-controls="related-practice-track" disabled={!hasNext} onClick={() => move(1)}>
              <ArrowRight aria-hidden="true" size={19} strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>
      <ul id="related-practice-track" ref={trackRef} onScroll={measure} className="flex snap-x snap-mandatory scroll-px-1 gap-6 overflow-x-auto overscroll-x-contain p-1 pb-4 [scrollbar-width:thin]">
        {items.map(({ id, title, description }) => (
          <li key={id} className="min-w-0 shrink-0 basis-[86%] snap-start border-t border-line pr-2 sm:basis-[calc((100%_-_1.5rem)/2)]">
            <PracticeAreaLink href={'/' + lang + '/areas/' + id} title={title} description={description} variant="editorial" />
          </li>
        ))}
      </ul>
    </section>
  );
}
