'use client';

import { ArrowUpRight } from 'lucide-react';
import {
  Tabs,
  TabsContent,
  TabsContents,
  TabsHighlight,
  TabsHighlightItem,
  TabsList,
  TabsTrigger,
} from '@animate-ui/react/primitives/tabs';
import type news from '../../data/novedades.json';
import type { Language } from '../../utils/i18n';
import ImageWithFallback from './ImageWithFallback';
import { RevealGroup } from './MotionPrimitives';

const tabs = ['eventos', 'noticias', 'youtube', 'publicaciones'] as const;

export default function NewsTabs({
  data,
  lang,
}: {
  data: (typeof news)[Language];
  lang: Language;
}) {
  const english = lang === 'en';

  return (
    <div className="site-container py-10 sm:py-14">
      <Tabs defaultValue="eventos">
        <TabsHighlight className="rounded-lg border-b-2 border-gold-dark bg-parchment">
          <TabsList
            className="mb-7 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
            aria-label={english ? 'News categories' : 'Categorías de novedades'}
          >
            {tabs.map((name) => (
              <TabsHighlightItem key={name} value={name} className="rounded-lg">
                <TabsTrigger
                  value={name}
                  className="relative z-10 min-h-11 w-full cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-ink-muted transition-colors duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:text-ink data-[state=active]:text-ink sm:w-auto sm:px-5"
                >
                  {data.tabs[name]}
                </TabsTrigger>
              </TabsHighlightItem>
            ))}
          </TabsList>
        </TabsHighlight>
        <TabsContents>
          <TabsContent value="eventos">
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
          </TabsContent>
          <TabsContent value="noticias">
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
          </TabsContent>
          <TabsContent value="youtube">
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
          </TabsContent>
          <TabsContent value="publicaciones">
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
          </TabsContent>
        </TabsContents>
      </Tabs>
    </div>
  );
}
