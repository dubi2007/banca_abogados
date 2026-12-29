import Image from 'next/image';
import type { ReactNode } from 'react';
import ImageWithFallback from './ImageWithFallback';
import { Reveal } from './MotionPrimitives';

type Props = {
  title: string;
  subtitle?: string;
  image?: string;
  fallbackImage?: string;
  children?: ReactNode;
};

export default function PageHero({ title, subtitle, image, fallbackImage, children }: Props) {
  if (image) {
    const imageProps = {
      alt: '',
      fill: true,
      priority: true,
      sizes: '100vw',
      className: 'rounded-none object-cover object-center',
    };

    return (
      <header className="on-dark relative isolate overflow-hidden border-b border-line bg-ink-deep text-white">
        <div className="absolute inset-0" aria-hidden="true">
          {fallbackImage ? (
            <ImageWithFallback src={image} fallbackSrc={fallbackImage} {...imageProps} />
          ) : (
            <Image src={image} {...imageProps} />
          )}
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black/95 via-black/70 to-black/30 md:bg-linear-to-r md:from-black/92 md:via-black/72 md:to-black/25"
        />
        <div className="site-container relative flex min-h-[calc(100svh-var(--site-nav-height))] flex-col justify-end py-10 sm:py-14 lg:py-16">
          <div className="min-w-0 max-w-2xl">
            <div aria-hidden="true" className="w-12 border-t border-gold" />
            <h1 className="mt-4 text-[clamp(2.5rem,5.8vw,4.75rem)] leading-[1.06] text-balance text-white [overflow-wrap:anywhere]">
              {title}
            </h1>
            {subtitle && (
              <Reveal variant="text" delay={80} inView={false} asChild>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-white/95 sm:text-lg">
                  {subtitle}
                </p>
              </Reveal>
            )}
            {children && (
              <Reveal variant="text" delay={150} inView={false} asChild>
                <div className="mt-6 flex flex-wrap items-center gap-5">{children}</div>
              </Reveal>
            )}
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="border-b border-line bg-parchment">
      <div className="site-container flex min-h-[calc(100svh-var(--site-nav-height))] flex-col justify-center py-10 sm:py-14 lg:py-16">
        <div className="max-w-[43rem] border-t border-gold pt-5 md:pt-7">
          <h1 className="text-[clamp(2.05rem,4.4vw,3.85rem)] leading-[1.1] text-balance [overflow-wrap:anywhere]">
            {title}
          </h1>
          {subtitle && (
            <Reveal variant="text" delay={80} inView={false} asChild>
              <p className="mt-4 max-w-xl text-base leading-relaxed sm:text-lg">{subtitle}</p>
            </Reveal>
          )}
          {children && (
            <Reveal variant="text" delay={150} inView={false} asChild>
              <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6">{children}</div>
            </Reveal>
          )}
        </div>
      </div>
    </header>
  );
}
