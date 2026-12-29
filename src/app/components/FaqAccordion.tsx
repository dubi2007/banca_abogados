'use client';

import * as Accordion from '@animate-ui/react/primitives/radix-ui/accordion';
import { RevealGroup } from './MotionPrimitives';

type FaqItem = {
  q: string;
  a: string;
};

export default function FaqAccordion({ items }: { items: FaqItem[] }) {
  return (
    <Accordion.Root type="multiple" className="divide-y divide-line border-y border-line">
      <RevealGroup variant="card" holdDelay={75} asChild>
        {items.map(({ q, a }) => (
          <Accordion.Item key={q} value={q}>
            <Accordion.Header>
              <Accordion.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-5 py-5 text-left font-serif text-xl text-ink transition-colors duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:text-gold-dark focus-visible:outline-gold-dark">
                <span>{q}</span>
                <span
                  aria-hidden="true"
                  className="relative grid size-11 shrink-0 place-items-center rounded-full border border-gold-dark text-ink transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] group-hover:bg-gold/15 group-data-[state=open]:bg-gold/20"
                >
                  <span className="absolute h-px w-4 bg-current" />
                  <span className="absolute h-4 w-px bg-current transition-[transform,opacity] duration-[350ms] ease-[cubic-bezier(0.215,0.61,0.355,1)] group-data-[state=open]:rotate-90 group-data-[state=open]:opacity-0 motion-reduce:transition-none" />
                </span>
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>
              <p className="max-w-prose pb-6 leading-relaxed text-ink-muted">{a}</p>
            </Accordion.Content>
          </Accordion.Item>
        ))}
      </RevealGroup>
    </Accordion.Root>
  );
}
