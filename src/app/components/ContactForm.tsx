'use client';

import { ArrowUpRight, Check, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  blur,
  ReducedMotionConfig,
  scale,
  spring,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import {
  buildWhatsAppHref,
  contactLimits,
  contactServices,
  defaultContactRecipient,
  formatContactWhatsAppMessage,
  parseContactSubmission,
} from '../../utils/contact';
import AnimatedSelect from './AnimatedSelect';

type ContactFormProps = {
  labels: {
    name: string;
    email: string;
    phone: string;
    service: string;
    serviceOptions: Record<(typeof contactServices)[number], string>;
    message: string;
    submit: string;
  };
  language: 'es' | 'en';
  whatsappPhone: string;
};

type ButtonStatus = 'idle' | 'loading' | 'success' | 'error';

function ContactFormInner({ labels, language, whatsappPhone }: ContactFormProps) {
  const [status, setStatus] = useState('');
  const [statusTone, setStatusTone] = useState<'idle' | 'success' | 'error'>('idle');
  const [buttonStatus, setButtonStatus] = useState<ButtonStatus>('idle');
  const [service, setService] = useState('');
  const [whatsAppHref, setWhatsAppHref] = useState('');
  const [sending, setSending] = useState(false);
  const submitting = useRef(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isEn = language === 'en';
  const reduce = useShouldReduceMotion();
  const press = useTempoTransition(spring.press);
  const resize = useTempoTransition(spring.reflow);
  const swap = useTempoTransition(transition.swap);

  useEffect(() => () => clearTimeout(holdTimer.current), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const submission = parseContactSubmission({ ...values, language });
    if (!submission) {
      setStatusTone('error');
      setButtonStatus('error');
      setStatus(
        isEn
          ? 'Please review the required fields and try again.'
          : 'Por favor, revisa los campos obligatorios e intenta de nuevo.',
      );
      return;
    }

    clearTimeout(holdTimer.current);
    submitting.current = true;
    setSending(true);
    setButtonStatus('loading');
    setStatusTone('idle');
    setStatus(isEn ? 'Sending…' : 'Enviando…');

    const href = buildWhatsAppHref(
      whatsappPhone,
      formatContactWhatsAppMessage(submission, labels.serviceOptions[submission.service]),
    );
    setWhatsAppHref(href);

    const emailRequest = fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(submission),
      keepalive: true,
    });

    // Open synchronously inside the submit gesture so popup blockers allow it.
    window.open(href, '_blank', 'noopener,noreferrer');

    try {
      const response = await emailRequest;
      if (!response.ok) {
        throw new Error('Contact request failed');
      }

      form.reset();
      setService('');
      setStatusTone('success');
      setButtonStatus('success');
      holdTimer.current = setTimeout(() => setButtonStatus('idle'), 1800);
      setStatus(
        isEn
          ? `Your inquiry was sent to ${defaultContactRecipient} and WhatsApp was opened with your formatted message.`
          : `Tu consulta se envió a ${defaultContactRecipient} y se abrió WhatsApp con tu mensaje ordenado.`,
      );
    } catch {
      setStatusTone('error');
      setButtonStatus('error');
      setStatus(
        isEn
          ? 'The email could not be sent right now. Please try again or continue your inquiry via WhatsApp.'
          : 'No se pudo enviar al correo en este momento. Puedes intentar de nuevo o continuar tu consulta por WhatsApp.',
      );
    } finally {
      submitting.current = false;
      setSending(false);
    }
  }

  return (
    <form id="consulta" className="card-surface grid scroll-mt-[calc(var(--site-nav-height)+1rem)] gap-5 p-6 sm:grid-cols-2 sm:p-8" onSubmit={submit}>
      <label className="grid min-w-0 gap-2 text-sm font-semibold text-ink" htmlFor="name">
        {labels.name}
        <input className="form-field font-normal" id="name" name="name" autoComplete="name" required maxLength={contactLimits.name} />
      </label>
      <label className="grid min-w-0 gap-2 text-sm font-semibold text-ink" htmlFor="email">
        {labels.email}
        <input className="form-field font-normal" id="email" name="email" type="email" autoComplete="email" required maxLength={contactLimits.email} />
      </label>
      <label className="grid min-w-0 gap-2 text-sm font-semibold text-ink" htmlFor="phone">
        {labels.phone}
        <input className="form-field font-normal" id="phone" name="phone" type="tel" autoComplete="tel" maxLength={contactLimits.phone} />
      </label>
      <div className="grid min-w-0 gap-2 text-sm font-semibold text-ink">
        <label htmlFor="service">{labels.service}</label>
        <AnimatedSelect
          id="service"
          name="service"
          required
          value={service}
          onValueChange={setService}
          placeholder={isEn ? 'Select an area' : 'Selecciona un área'}
          ariaLabel={labels.service}
          variant="form"
          options={contactServices.map((item) => ({
            value: item,
            label: labels.serviceOptions[item],
          }))}
        />
      </div>
      <label className="grid min-w-0 gap-2 text-sm font-semibold text-ink sm:col-span-2" htmlFor="message">
        {labels.message}
        <textarea className="form-field min-h-32 resize-y font-normal" id="message" name="message" rows={4} required maxLength={contactLimits.message} />
      </label>
      <div className="grid gap-3 sm:col-span-2">
        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            type="submit"
            layout
            disabled={sending}
            aria-live="polite"
            initial={{ transform: 'scale(1)' }}
            whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
            transition={{ ...press, layout: resize }}
            style={{ borderRadius: 8 }}
            className="button-primary cursor-pointer overflow-hidden disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="relative inline-flex items-center">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={buttonStatus}
                  layout="position"
                  initial={{ opacity: 0, filter: blur.icon }}
                  animate={{ opacity: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, filter: blur.icon, transition: swap }}
                  transition={{ ...swap, layout: resize }}
                  className="inline-flex items-center gap-2 whitespace-nowrap"
                >
                  {buttonStatus === 'loading' && <Loader2 aria-hidden="true" size={15} className="motion-safe:animate-spin" />}
                  {buttonStatus === 'success' && <Check aria-hidden="true" size={15} strokeWidth={2} />}
                  {buttonStatus === 'loading'
                    ? (isEn ? 'Sending…' : 'Enviando…')
                    : buttonStatus === 'success'
                      ? (isEn ? 'Sent' : 'Enviado')
                      : buttonStatus === 'error'
                        ? (isEn ? 'Try again' : 'Reintentar')
                        : labels.submit}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.button>
          <AnimatePresence initial={false}>
            {whatsAppHref && (
              <motion.a
                key="whatsapp-fallback"
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, filter: blur.icon, transform: 'scale(1)' }}
                animate={{ opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }}
                exit={{ opacity: 0, filter: blur.icon, transition: swap }}
                whileTap={{ transform: reduce ? 'scale(1)' : `scale(${scale.press})` }}
                transition={{ ...press, opacity: swap, filter: swap }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-4 text-sm font-medium text-gold-dark transition-[color,background-color,border-color] duration-[320ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:border-gold-dark hover:bg-parchment/70 hover:text-ink"
              >
                {isEn ? 'Open message in WhatsApp' : 'Abrir mensaje en WhatsApp'}
                <ArrowUpRight aria-hidden="true" size={15} />
              </motion.a>
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          {status && (
            <motion.p
              key={`${statusTone}-${status}`}
              initial={{ opacity: 0, filter: blur.icon }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: blur.icon, transition: swap }}
              transition={swap}
              className={`text-sm ${statusTone === 'error' ? 'text-red-700' : statusTone === 'success' ? 'text-emerald-800' : 'text-ink-muted'}`}
              role="status"
            >
              {status}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}

export default function ContactForm(props: ContactFormProps) {
  return (
    <ReducedMotionConfig>
      <ContactFormInner {...props} />
    </ReducedMotionConfig>
  );
}
