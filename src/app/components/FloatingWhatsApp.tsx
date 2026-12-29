'use client';

import { MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';
import {
  ReducedMotionConfig,
  scale,
  spring,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import type { Language } from '../../utils/i18n';

type Props = {
  lang: Language;
  href: string;
};

function FloatingWhatsAppInner({ lang, href }: Props) {
  const reduce = useShouldReduceMotion();
  const entrance = useTempoTransition(spring.entrance);
  const press = useTempoTransition(spring.press);

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={lang === 'en' ? 'Write to us on WhatsApp' : 'Escríbanos por WhatsApp'}
      initial={{ opacity: 0, y: reduce ? 0 : 12, scale: 1 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileTap={{ scale: reduce ? 1 : scale.press }}
      transition={{ ...entrance, delay: 0.35, scale: press }}
      className="whatsapp-float fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full bg-[#087947] px-3.5 text-sm font-semibold text-white shadow-lg transition-[color,background-color,box-shadow] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:bg-[#065c36] hover:shadow-xl focus-visible:ring-2 focus-visible:ring-white sm:px-4"
    >
      <MessageCircle aria-hidden="true" size={22} />
      <span className="hidden sm:inline">WhatsApp</span>
    </motion.a>
  );
}

export default function FloatingWhatsApp(props: Props) {
  return (
    <ReducedMotionConfig remount>
      <FloatingWhatsAppInner {...props} />
    </ReducedMotionConfig>
  );
}
