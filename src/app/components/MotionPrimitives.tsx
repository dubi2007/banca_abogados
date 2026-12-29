'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, type HTMLMotionProps } from 'motion/react';
import { Effect, Effects, type EffectProps } from '@animate-ui/react/primitives/effects/effect';
import {
  ReducedMotionConfig,
  scale,
  spring,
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
  inViewMargin = '-24px',
  asChild = false,
  className,
}: RevealProps) {
  const blurAmount = variant === 'card' ? 4 : 2;
  const shared = {
    delay,
    inView,
    inViewOnce,
    inViewMargin,
    fade: true,
    slide: { direction: 'up' as const, offset: 16 },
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
  holdDelay = 80,
  inView = true,
  inViewOnce = true,
  inViewMargin = '-24px',
  asChild = false,
  className,
}: RevealGroupProps) {
  const blurAmount = variant === 'card' ? 4 : 2;
  const shared = {
    delay,
    holdDelay,
    inView,
    inViewOnce,
    inViewMargin,
    fade: true,
    slide: { direction: 'up' as const, offset: 16 },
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

type PressLinkProps = React.ComponentProps<typeof MotionLink>;

function PressLinkInner(props: PressLinkProps) {
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);

  return (
    <MotionLink
      initial={{ transform: 'scale(1)' }}
      whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
      transition={press}
      {...props}
    />
  );
}

export function PressLink(props: PressLinkProps) {
  return (
    <ReducedMotionConfig>
      <PressLinkInner {...props} />
    </ReducedMotionConfig>
  );
}

type PressAnchorProps = HTMLMotionProps<'a'>;

function PressAnchorInner(props: PressAnchorProps) {
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);

  return (
    <motion.a
      initial={{ transform: 'scale(1)' }}
      whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
      transition={press}
      {...props}
    />
  );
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
