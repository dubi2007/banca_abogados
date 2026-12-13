'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './ClientCarousel.module.css';
import Image from 'next/image';
import { partners } from '../../data/partners.json';

export default function ClientCarousel({ english }: { english: boolean }) {
  const track = useRef<HTMLDivElement>(null);

  const [playing, setPlaying] = useState<boolean>();
  const touchX = useRef(0);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPlaying(!preference.matches);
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
          <div ref={track} className={styles.track} data-paused={playing === undefined ? undefined : !playing}>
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
      </div>
    </section>
  );
}
