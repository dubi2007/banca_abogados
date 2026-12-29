'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform, type HTMLMotionProps } from 'motion/react';
import { Effect, Effects, type EffectProps } from '@animate-ui/react/primitives/effects/effect';
import { Shine } from '@animate-ui/react/primitives/effects/shine';
import {
  blur,
  ReducedMotionConfig,
  scale,
  spring,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';

const MotionLink = motion.create(Link);

type RevealVariant = 'text' | 'card';

type RevealProps = {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  inView?: boolean;
  inViewOnce?: boolean;
  inViewMargin?: EffectProps['inViewMargin'];
  asChild?: boolean;
  className?: string;
};

export function Reveal({
  children,
  variant = 'text',
  delay = 0,
  inView = true,
  inViewOnce = true,
  inViewMargin = '-20px',
  asChild = false,
  className,
}: RevealProps) {
  const revealTransition = useTempoTransition(spring.dialog);
  const blurAmount = variant === 'card' ? 6 : 4;
  const slideOffset = variant === 'card' ? 28 : 20;
  const shared = {
    delay,
    inView,
    inViewOnce,
    inViewMargin,
    transition: revealTransition,
    fade: true,
    slide: { direction: 'up' as const, offset: slideOffset },
    blur: { initialBlur: blurAmount, blur: 0 },
    className,
  };

  if (asChild && React.isValidElement(children)) {
    return (
      <Effect {...shared} asChild>
        {children}
      </Effect>
    );
  }

  return <Effect {...shared}>{children}</Effect>;
}

type RevealGroupProps = {
  children: React.ReactElement | React.ReactElement[];
  variant?: RevealVariant;
  delay?: number;
  holdDelay?: number;
  inView?: boolean;
  inViewOnce?: boolean;
  inViewMargin?: EffectProps['inViewMargin'];
  asChild?: boolean;
  className?: string;
};

export function RevealGroup({
  children,
  variant = 'card',
  delay = 0,
  holdDelay = 95,
  inView = true,
  inViewOnce = true,
  inViewMargin = '-20px',
  asChild = false,
  className,
}: RevealGroupProps) {
  const revealTransition = useTempoTransition(spring.dialog);
  const blurAmount = variant === 'card' ? 6 : 4;
  const slideOffset = variant === 'card' ? 28 : 20;
  const shared = {
    delay,
    holdDelay,
    inView,
    inViewOnce,
    inViewMargin,
    transition: revealTransition,
    fade: true,
    slide: { direction: 'up' as const, offset: slideOffset },
    blur: { initialBlur: blurAmount, blur: 0 },
    className,
  };

  if (asChild) {
    return (
      <Effects {...shared} asChild>
        {children}
      </Effects>
    );
  }

  return <Effects {...shared}>{children}</Effects>;
}

type HeroBackdropProps = {
  children: React.ReactNode;
  className?: string;
};

function HeroBackdropInner({ children, className = 'absolute inset-0' }: HeroBackdropProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduce = useShouldReduceMotion();
  const settleTransition = useTempoTransition(spring.dialog);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);

  return (
    <div ref={ref} aria-hidden="true" className={`pointer-events-none overflow-hidden ${className}`}>
      <motion.div
        className="absolute -inset-y-[8%] inset-x-0"
        initial={{ scale: reduce ? 1 : 1.06 }}
        animate={{ scale: 1 }}
        transition={settleTransition}
        style={{ y: reduce ? 0 : y }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function HeroBackdrop(props: HeroBackdropProps) {
  return (
    <ReducedMotionConfig>
      <HeroBackdropInner {...props} />
    </ReducedMotionConfig>
  );
}

type ScrollRevealItemProps = {
  children: React.ReactNode;
  delay?: number;
  className?: string;
};

function ScrollRevealItemInner({ children, delay = 0, className }: ScrollRevealItemProps) {
  const reduce = useShouldReduceMotion();
  const revealTransition = useTempoTransition(spring.dialog);
  const fadeTransition = useTempoTransition(transition.reveal);

  return (
    <motion.div
      initial={{ opacity: 0, y: reduce ? 0 : 22, filter: blur.surface }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        ...revealTransition,
        opacity: { ...fadeTransition, delay },
        filter: { ...fadeTransition, delay },
        delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollRevealItem(props: ScrollRevealItemProps) {
  return (
    <ReducedMotionConfig>
      <ScrollRevealItemInner {...props} />
    </ReducedMotionConfig>
  );
}

type PressLinkProps = React.ComponentProps<typeof MotionLink> & {
  shine?: boolean;
};

function PressLinkInner({ shine = false, ...props }: PressLinkProps) {
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);
  const link = (
    <MotionLink
      initial={{ transform: 'scale(1)' }}
      whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
      transition={press}
      {...props}
    />
  );

  if (shine) {
    return (
      <Shine enableOnHover duration={750} opacity={0.28} color="rgba(255,255,255,0.85)" asChild>
        {link}
      </Shine>
    );
  }

  return link;
}

export function PressLink(props: PressLinkProps) {
  return (
    <ReducedMotionConfig>
      <PressLinkInner {...props} />
    </ReducedMotionConfig>
  );
}

type PressAnchorProps = HTMLMotionProps<'a'> & {
  shine?: boolean;
};

function PressAnchorInner({ shine = false, ...props }: PressAnchorProps) {
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);
  const anchor = (
    <motion.a
      initial={{ transform: 'scale(1)' }}
      whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
      transition={press}
      {...props}
    />
  );

  if (shine) {
    return (
      <Shine enableOnHover duration={750} opacity={0.28} color="rgba(255,255,255,0.85)" asChild>
        {anchor}
      </Shine>
    );
  }

  return anchor;
}

export function PressAnchor(props: PressAnchorProps) {
  return (
    <ReducedMotionConfig>
      <PressAnchorInner {...props} />
    </ReducedMotionConfig>
  );
}

type PressCardProps = HTMLMotionProps<'div'>;

function PressCardInner(props: PressCardProps) {
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);

  return (
    <motion.div
      initial={{ transform: 'scale(1)' }}
      whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.choice})` }}
      transition={press}
      {...props}
    />
  );
}

export function PressCard(props: PressCardProps) {
  return (
    <ReducedMotionConfig>
      <PressCardInner {...props} />
    </ReducedMotionConfig>
  );
}
