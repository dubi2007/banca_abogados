'use client';

import { ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import {
  blur,
  ReducedMotionConfig,
  scale,
  spring,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import type news from '../../data/novedades.json';
import type { Language } from '../../utils/i18n';
import ImageWithFallback from './ImageWithFallback';
import { RevealGroup } from './MotionPrimitives';

const tabs = ['eventos', 'noticias', 'youtube', 'publicaciones'] as const;
type NewsTab = (typeof tabs)[number];

function NewsTabsInner({
  data,
  lang,
}: {
  data: (typeof news)[Language];
  lang: Language;
}) {
  const [tab, setTab] = useState<NewsTab>('eventos');
  const english = lang === 'en';
  const reduce = useShouldReduceMotion();
  const selection = useTempoTransition(spring.selection);
  const press = useTempoTransition(spring.press);
  const swap = useTempoTransition(transition.swap);

  return (
    <div className="site-container py-10 sm:py-14">
      <div className="mb-7 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="group" aria-label={english ? 'News categories' : 'Categorías de novedades'}>
        {tabs.map((name) => {
          const isCurrent = tab === name;
          return (
            <motion.button
              key={name}
              type="button"
              initial={{ transform: 'scale(1)' }}
              whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
              transition={press}
              className="relative min-h-11 cursor-pointer rounded-lg border-b border-line px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-parchment aria-pressed:text-ink sm:px-5"
              aria-pressed={isCurrent}
              aria-controls="news-items"
              onClick={() => setTab(name)}
            >
              {data.tabs[name]}
              {isCurrent && (
                <motion.span
                  layoutId="news-tab-active"
                  transition={selection}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 bottom-0 h-0.5 bg-gold-dark"
                />
              )}
            </motion.button>
          );
        })}
      </div>
      <div id="news-items">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: reduce ? 0 : 12, filter: blur.icon }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: reduce ? 0 : -8, filter: blur.icon, transition: swap }}
            transition={swap}
          >
            {tab === 'eventos' && (
              <div className="grid gap-5 md:grid-cols-2">
                <RevealGroup variant="card" holdDelay={75} inView={false} asChild>
                  {data.eventos.map(({ title, image, date, description }) => (
                    <article className="card-surface overflow-hidden" key={title}>
                      <div className="relative aspect-[16/8] overflow-hidden bg-parchment">
                        <ImageWithFallback
                          src={image}
                          fallbackSrc="/images/headers/novedades.webp"
                          alt=""
                          fill
                          sizes="(min-width: 768px) 50vw, 100vw"
                          className="object-cover"
                        />
                      </div>
                      <div className="p-5 sm:p-7">
                        <p className="mb-2 text-sm font-semibold text-gold-dark">{date}</p>
                        <h2 className="text-2xl leading-snug">{title}</h2>
                        <p className="mt-3 leading-relaxed">{description}</p>
                      </div>
                    </article>
                  ))}
                </RevealGroup>
              </div>
            )}
            {tab === 'noticias' && (
              <div className="grid gap-5 md:grid-cols-2">
                <RevealGroup variant="card" holdDelay={75} inView={false} asChild>
                  {data.noticias.map(({ title, date, description }) => (
                    <article className="card-surface p-5 sm:p-7" key={title}>
                      <p className="mb-2 text-sm font-semibold text-gold-dark">{date}</p>
                      <h2 className="text-2xl leading-snug">{title}</h2>
                      <p className="mt-3 leading-relaxed">{description}</p>
                    </article>
                  ))}
                </RevealGroup>
              </div>
            )}
            {tab === 'youtube' && (
              <div className="grid gap-5 md:grid-cols-2">
                <RevealGroup variant="card" holdDelay={75} inView={false} asChild>
                  {data.youtube.map(({ title, videoId, date }) => (
                    <article className="card-surface p-5 sm:p-7" key={title}>
                      <p className="mb-2 text-sm font-semibold text-gold-dark">{date}</p>
                      <h2 className="text-2xl leading-snug">{title}</h2>
                      {/^[\w-]{11}$/.test(videoId) ? (
                        <a className="text-link mt-2" href={`https://www.youtube.com/watch?v=${videoId}`}>
                          {english ? 'Watch on YouTube' : 'Ver en YouTube'}
                          <ArrowUpRight aria-hidden="true" size={18} />
                        </a>
                      ) : (
                        <p className="mt-3 text-sm">{english ? 'Video unavailable' : 'Video no disponible'}</p>
                      )}
                    </article>
                  ))}
                </RevealGroup>
              </div>
            )}
            {tab === 'publicaciones' && (
              <div className="grid gap-5 md:grid-cols-2">
                <RevealGroup variant="card" holdDelay={75} inView={false} asChild>
                  {data.publicaciones.map(({ title, description }) => (
                    <article className="card-surface p-5 sm:p-7" key={title}>
                      <h2 className="text-2xl leading-snug">{title}</h2>
                      <p className="mt-3 leading-relaxed">{description}</p>
                    </article>
                  ))}
                </RevealGroup>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function NewsTabs(props: { data: (typeof news)[Language]; lang: Language }) {
  return (
    <ReducedMotionConfig>
      <NewsTabsInner {...props} />
    </ReducedMotionConfig>
  );
}
