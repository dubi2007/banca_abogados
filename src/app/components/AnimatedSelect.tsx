'use client';

import * as Select from '@animate-ui/react/primitives/radix-ui/select';
import { Check, ChevronDown } from 'lucide-react';

export type SelectOption = {
  value: string;
  label: string;
};

type AnimatedSelectProps = {
  id?: string;
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  ariaControls?: string;
  required?: boolean;
  variant?: 'hero' | 'preview' | 'form';
  className?: string;
};

const triggerClasses = {
  hero:
    'group inline-flex h-12 min-h-11 min-w-0 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-white/65 bg-black/35 px-3.5 text-sm font-normal text-white transition-[color,background-color,border-color,box-shadow] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold hover:bg-black/55 focus-visible:outline-gold sm:text-base',
  preview:
    'group inline-flex h-13 min-h-11 min-w-0 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-line bg-paper px-3.5 text-sm font-normal text-ink shadow-sm transition-[color,background-color,border-color,box-shadow] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark hover:bg-parchment/50 sm:text-base',
  form:
    'group form-field inline-flex min-h-12 cursor-pointer items-center justify-between gap-2 text-left font-normal transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark data-[placeholder]:text-ink-muted',
} satisfies Record<NonNullable<AnimatedSelectProps['variant']>, string>;

const iconColorClasses = {
  hero: 'text-gold',
  preview: 'text-gold-dark',
  form: 'text-ink-muted',
} satisfies Record<NonNullable<AnimatedSelectProps['variant']>, string>;

export default function AnimatedSelect({
  id,
  name,
  value,
  onValueChange,
  options,
  placeholder,
  ariaLabel,
  ariaControls,
  required,
  variant = 'hero',
  className,
}: AnimatedSelectProps) {
  const safeOptions = options.filter((opt) => opt.value !== '');

  return (
    <Select.Root
      name={name}
      required={required}
      value={value}
      onValueChange={onValueChange}
    >
      <Select.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-controls={ariaControls}
        className={[triggerClasses[variant], className].filter(Boolean).join(' ')}
      >
        <span className={variant === 'form' ? 'min-w-0 flex-1 truncate text-left' : 'min-w-0 flex-1 truncate text-center'}>
          <Select.Value placeholder={placeholder} />
        </span>
        <Select.Icon asChild>
          <ChevronDown
            aria-hidden="true"
            size={17}
            className={`shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.215,0.61,0.355,1)] group-data-[state=open]:rotate-180 motion-reduce:transition-none ${iconColorClasses[variant]}`}
          />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          align="start"
          className="z-50 min-w-[var(--radix-select-trigger-width)] max-w-[min(calc(100vw-2rem),24rem)] overflow-hidden rounded-lg border border-line bg-paper p-1.5 text-ink shadow-xl"
        >
          <Select.Viewport data-lenis-prevent className="max-h-72 overflow-y-auto overscroll-contain p-0.5">
            {safeOptions.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                className="relative flex min-h-11 w-full cursor-pointer select-none items-center rounded-md py-2 pr-3 pl-9 text-left text-sm font-medium text-ink outline-none data-[highlighted]:bg-parchment data-[highlighted]:text-ink data-[state=checked]:bg-gold/15 data-[state=checked]:font-semibold data-[state=checked]:text-gold-dark data-[state=checked]:data-[highlighted]:bg-gold/25 data-[state=checked]:data-[highlighted]:text-gold-dark"
              >
                <span className="pointer-events-none relative z-10 -ml-6 mr-2 flex size-4 shrink-0 items-center justify-center text-gold-dark">
                  <Select.ItemIndicator>
                    <Check aria-hidden="true" size={15} strokeWidth={2.2} />
                  </Select.ItemIndicator>
                </span>
                <Select.ItemText>{option.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
