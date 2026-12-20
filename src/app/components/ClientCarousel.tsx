'use client';

import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './ClientCarousel.module.css';
import Image from 'next/image';
import partnersData from '../../data/partners.json';

const { partners } = partnersData;

export default function ClientCarousel({ english }: { english: boolean }) {
  const track = useRef<HTMLDivElement>(null);

  const [isPaused, setIsPaused] = useState(true);
  const userControlledMotion = useRef(false);
  const touchX = useRef(0);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      if (!userControlledMotion.current) setIsPaused(preference.matches);
    };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  function move(direction: number) {
    const animation = track.current?.getAnimations()[0];
    if (!animation) return;
    const duration = Number(animation.effect?.getTiming().duration);
    const step = duration / partners.length;
    animation.currentTime = (Number(animation.currentTime) + direction * step + duration) % duration;
  }

  return (
    <section aria-labelledby="clients" className="border-y border-line bg-parchment py-12 sm:py-16">
      <div className="site-container">
        <h2 id="clients" className="section-heading">{english ? 'Our clients' : 'Nuestros clientes'}</h2>
        <div className={`${styles.viewport} mt-8`}
          onTouchStart={event => { touchX.current = event.touches[0].clientX; }}
          onTouchEnd={event => {
            const distance = touchX.current - event.changedTouches[0].clientX;
            if (Math.abs(distance) > 40) move(Math.sign(distance));
          }}>
          <div ref={track} className={styles.track} data-paused={isPaused}>
            {[false, true].map(duplicate => (
              <ul key={String(duplicate)} aria-hidden={duplicate} aria-labelledby="clients" className="flex shrink-0">
                {partners.map(({ name, logo, showName }) => (
                  <li key={name} className="flex h-28 flex-col gap-2 border-r border-line items-center justify-center px-6 text-3xl font-semibold text-ink">
                    <Image src={logo} alt={showName ? "" : name} width={180} height={72} className={`h-16 w-44 object-contain ${logo.endsWith("aspis.png") ? "brightness-50" : ""}`} />
                    {showName && <span className="text-sm">{name}</span>}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <div className="mt-5 flex items-center justify-center gap-2">
          <button
            type="button"
            aria-label={english ? 'Previous clients' : 'Clientes anteriores'}
            onClick={() => move(-1)}
            className="grid size-11 cursor-pointer place-items-center border border-line bg-paper text-ink hover:border-gold-dark hover:text-gold-dark"
          >
            <ChevronLeft aria-hidden="true" size={18} />
          </button>
          <button
            type="button"
            aria-label={isPaused
              ? (english ? 'Resume client carousel' : 'Reanudar carrusel de clientes')
              : (english ? 'Pause client carousel' : 'Pausar carrusel de clientes')}
            onClick={() => {
              userControlledMotion.current = true;
              setIsPaused((paused) => !paused);
            }}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 border border-line bg-paper px-3 text-xs font-medium text-ink hover:border-gold-dark hover:text-gold-dark"
          >
            {isPaused
              ? <Play aria-hidden="true" size={15} />
              : <Pause aria-hidden="true" size={15} />}
            <span>
              {isPaused
                ? (english ? 'Resume' : 'Reanudar')
                : (english ? 'Pause' : 'Pausar')}
            </span>
          </button>
          <button
            type="button"
            aria-label={english ? 'Next clients' : 'Clientes siguientes'}
            onClick={() => move(1)}
            className="grid size-11 cursor-pointer place-items-center border border-line bg-paper text-ink hover:border-gold-dark hover:text-gold-dark"
          >
            <ChevronRight aria-hidden="true" size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
