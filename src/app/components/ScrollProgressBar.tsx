'use client';

import { ScrollProgress, ScrollProgressProvider } from '@animate-ui/react/primitives/scroll-progress';

export default function ScrollProgressBar() {
  return (
    <ScrollProgressProvider global transition={{ stiffness: 150, damping: 32, bounce: 0 }}>
      <ScrollProgress
        mode="scaleX"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gold"
      />
    </ScrollProgressProvider>
  );
}
