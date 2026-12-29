import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import type { AreaItem } from '../../types';
import styles from './PracticeAreaLink.module.css';
import ServiceIcon from './ServiceIcon';

type Props = Pick<AreaItem, 'title' | 'description'> & {
  href: string;
  icon?: string;
  heading?: 'h2' | 'h3';
  variant?: 'card' | 'editorial' | 'featured';
};

export default function PracticeAreaLink({ title, description, href, icon, heading: Heading = 'h3', variant = 'card' }: Props) {
  if (variant === 'featured') {
    return (
      <Link href={href} className={styles.featured}>
        <div className={styles.front}>
          {icon && <ServiceIcon name={icon} />}
          <Heading>{title}</Heading>
        </div>
        <div className={styles.description}>
          <p>{description}</p>
        </div>
      </Link>
    );
  }

  if (variant === 'editorial') {
    return (
      <Link
        href={href}
        className="group relative -mx-3 grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 rounded-lg px-3 py-5 transition-[background-color,color] duration-200 before:pointer-events-none before:absolute before:top-0 before:left-3 before:h-0.5 before:w-0 before:bg-gold-dark before:transition-[width] before:duration-300 before:ease-out hover:bg-parchment/70 hover:before:w-16 motion-reduce:before:transition-none sm:py-6"
      >
        <Heading className="text-xl leading-snug text-pretty text-ink transition-[color,translate] duration-200 ease-out [overflow-wrap:anywhere] group-hover:translate-x-1 group-hover:underline group-hover:decoration-gold-dark group-hover:underline-offset-4 motion-reduce:group-hover:translate-x-0 sm:text-2xl">{title}</Heading>
        <ArrowUpRight aria-hidden="true" focusable="false" size={17} strokeWidth={1.5} className="mt-1.5 text-gold-dark transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-0" />
        <p className="col-span-2 max-w-prose text-sm leading-relaxed text-ink-muted sm:text-base">{description}</p>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className="card-surface group grid h-full auto-rows-min grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 p-5 transition-[color,border-color,box-shadow,translate] duration-200 ease-out hover:-translate-y-0.5 hover:border-gold-dark hover:shadow-md focus-visible:border-gold-dark motion-reduce:transition-colors motion-reduce:hover:translate-y-0 sm:p-6"
    >
      <div className="flex min-w-0 items-start gap-3">
        {icon && <ServiceIcon name={icon} />}
        <Heading className="text-xl leading-snug text-pretty transition-colors [overflow-wrap:anywhere] group-hover:text-gold-dark sm:text-[1.45rem]">
          {title}
        </Heading>
      </div>
      <ArrowUpRight aria-hidden="true" focusable="false" size={16} strokeWidth={1.5} className="mt-1.5 text-ink-muted transition-[color,transform] duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-gold-dark motion-reduce:transition-colors motion-reduce:group-hover:translate-0" />
      <p className={`col-span-2 max-w-prose text-sm leading-relaxed ${icon ? 'pl-8' : ''}`}>{description}</p>
    </Link>
  );
}
