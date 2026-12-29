'use client';

import Lenis from 'lenis';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

function isScrollLocked() {
  if (document.body.hasAttribute('data-scroll-locked')) return true;
  const intro = document.querySelector('#firm-intro[open]');
  return intro !== null && getComputedStyle(intro).visibility !== 'hidden';
}

export default function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis: Lenis | null = null;
    let observer: MutationObserver | null = null;

    const getHeaderOffset = () => {
      const header = document.querySelector('header');
      return -((header?.getBoundingClientRect().height ?? 80) + 16);
    };

    const syncIntroLock = () => {
      if (!lenis) return;
      if (isScrollLocked()) lenis.stop();
      else lenis.start();
    };

    const onClick = (event: MouseEvent) => {
      if (!lenis || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const targetEl = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(targetEl instanceof HTMLAnchorElement)) return;
      if (targetEl.target && targetEl.target !== '_self') return;

      const resolved = new URL(targetEl.href, window.location.href);
      if (resolved.origin !== window.location.origin || resolved.pathname !== window.location.pathname || !resolved.hash) {
        return;
      }

      const id = decodeURIComponent(resolved.hash.slice(1));
      if (!id) return;
      const destination = document.getElementById(id);
      if (!destination) return;

      event.preventDefault();
      lenis.scrollTo(destination, {
        offset: getHeaderOffset(),
        duration: 1.5,
      });
      if (window.location.hash !== resolved.hash) {
        window.history.pushState(null, '', resolved.hash);
      }
    };

    const mount = () => {
      if (preference.matches || lenis) return;
      lenis = new Lenis({
        duration: 1.45,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.78,
        touchMultiplier: 1.0,
        autoRaf: true,
      });
      lenisRef.current = lenis;
      syncIntroLock();

      observer = new MutationObserver(syncIntroLock);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['open', 'data-scroll-locked'],
      });
      document.addEventListener('click', onClick);
    };

    const unmount = () => {
      document.removeEventListener('click', onClick);
      observer?.disconnect();
      observer = null;
      lenis?.destroy();
      lenis = null;
      lenisRef.current = null;
    };

    const onPreferenceChange = () => {
      if (preference.matches) unmount();
      else mount();
    };

    mount();
    preference.addEventListener('change', onPreferenceChange);

    return () => {
      preference.removeEventListener('change', onPreferenceChange);
      unmount();
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    lenis.resize();

    const rawHash = window.location.hash;
    if (!rawHash) return;

    const frame = window.requestAnimationFrame(() => {
      const id = decodeURIComponent(rawHash.slice(1));
      const destination = id ? document.getElementById(id) : null;
      if (!destination || !lenisRef.current) return;
      const header = document.querySelector('header');
      const offset = -((header?.getBoundingClientRect().height ?? 80) + 16);
      lenisRef.current.scrollTo(destination, { offset, duration: 1.5 });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
