'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './PracticeMotion.module.css';

export default function PracticeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = root.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    const observed = new WeakSet<Element>();
    let watching = false;
    const enter = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-area-entered', '');
        enter.unobserve(entry.target);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -12px 0px' });

    function scan() {
      container?.querySelectorAll('[data-area-animate]').forEach((node) => {
        if (observed.has(node)) return;
        observed.add(node);
        enter.observe(node);
      });
    }

    const changes = new MutationObserver(scan);
    const introChanges = new MutationObserver(ready);

    function ready() {
      const intro = document.getElementById('firm-intro');
      if (!container || watching || (intro?.hasAttribute('open') && getComputedStyle(intro).visibility !== 'hidden')) return;
      watching = true;
      introChanges.disconnect();
      changes.observe(container, { childList: true, subtree: true });
      scan();
    }

    ready();
    if (!watching) {
      introChanges.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    }
    const fallback = window.setTimeout(ready, 2800);
    return () => {
      window.clearTimeout(fallback);
      introChanges.disconnect();
      changes.disconnect();
      enter.disconnect();
    };
  }, []);

  return <div ref={root} className={styles.scope}>{children}</div>;
}
