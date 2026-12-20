'use client';

import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type { Language } from '../../../utils/i18n';

type Props = {
  lang: Language;
  onAuthenticated: (data: { email: string; needsRecoveryEmail: boolean }) => void;
};

export default function WebmailLogin({ lang, onAuthenticated }: Props) {
  const english = lang === 'en';

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await fetch('/api/webmail/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput,
          password: passwordInput,
        }),
      });
      if (!res.ok) {
        setLoginError(
          english
            ? 'Could not sign in. Check your email and password.'
            : 'No se pudo iniciar sesión. Verifique su correo y contraseña.',
        );
        return;
      }
      const data = await res.json();
      setPasswordInput('');
      onAuthenticated({ email: data.email, needsRecoveryEmail: data.needsRecoveryEmail === true });
    } catch {
      setLoginError(
        english
          ? 'Network error connecting to the mail server.'
          : 'Error de red al conectar con el servidor de correo.',
      );
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="webmail-page-title"
      className="flex min-h-dvh flex-1 flex-col bg-parchment"
    >
      <header className="border-b border-line bg-paper">
        <div className="site-container flex items-center justify-between gap-5 py-3.5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Image
              src="/images/intro/logo_fondo_transparente.png"
              alt=""
              width={42}
              height={38}
              unoptimized
              className="h-auto w-10 rounded-none"
            />
            <div className="min-w-0">
              <p translate="no" className="font-serif text-lg leading-tight text-ink">Faynshteyn</p>
              <p className="mt-0.5 text-[10px] tracking-[0.12em] text-ink-muted uppercase">
                Abogados &amp; Consultores
              </p>
            </div>
          </div>
          <Link href={`/${lang}`} className="text-link shrink-0">
            <ArrowLeft aria-hidden="true" size={16} />
            {english ? 'Back to site' : 'Volver al sitio'}
          </Link>
        </div>
      </header>

      <div className="site-container grid flex-1 items-center gap-8 py-9 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)] lg:gap-16">
        <div className="max-w-xl border-t border-gold pt-5 sm:pt-6">
          <p className="text-xs font-semibold tracking-[0.14em] text-gold-dark uppercase">
            {english ? 'Corporate email' : 'Correo corporativo'}
          </p>
          <h1
            id="webmail-page-title"
            className="mt-4 text-balance font-serif text-[clamp(2rem,4vw,3.25rem)] leading-[1.1] text-ink"
          >
            {english ? 'Webmail access' : 'Acceso al correo institucional'}
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted">
            {english
              ? 'Sign in with the corporate credentials provided by the firm.'
              : 'Ingrese con las credenciales corporativas asignadas por el estudio.'}
          </p>
        </div>

        <div className="card-surface w-full border-t-2 border-t-gold p-5 shadow-sm sm:p-8 lg:justify-self-end">
          <div className="mb-6">
            <p className="text-xs font-semibold tracking-[0.12em] text-gold-dark uppercase">
              {english ? 'Team account' : 'Cuenta del equipo'}
            </p>
            <h2 className="mt-2 text-2xl leading-tight text-ink">
              {english ? 'Sign in' : 'Iniciar sesión'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {english
                ? 'Enter your corporate email and password.'
                : 'Ingrese su correo corporativo y contraseña.'}
            </p>
          </div>

          {loginError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-lg border border-red-800/30 bg-red-950/5 p-4 text-sm leading-relaxed text-red-900"
            >
              <AlertCircle aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-red-800" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="wm-email"
                className="block text-xs font-semibold tracking-wider text-ink uppercase"
              >
                {english ? 'Corporate email' : 'Correo corporativo'}
              </label>
              <div className="relative mt-2">
                <input
                  id="wm-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  spellCheck={false}
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={english ? 'name@faynshteynjuridico.com…' : 'nombre@faynshteynjuridico.com…'}
                  className="w-full rounded-lg border border-line bg-parchment/40 px-4 py-3.5 pr-11 text-base text-ink placeholder:text-ink-muted/75 focus:border-gold-dark focus:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-dark"
                />
                <Mail
                  size={17}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="wm-password"
                className="block text-xs font-semibold tracking-wider text-ink uppercase"
              >
                {english ? 'Password' : 'Contraseña'}
              </label>
              <div className="relative mt-2">
                <input
                  id="wm-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full rounded-lg border border-line bg-parchment/40 px-4 py-3.5 pr-14 text-base text-ink focus:border-gold-dark focus:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-dark"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={english
                    ? (showPassword ? 'Hide password' : 'Show password')
                    : (showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña')}
                  className="absolute inset-y-1 right-1 grid min-w-11 cursor-pointer place-items-center rounded-md text-ink-muted hover:bg-parchment hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gold-dark"
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="button-primary mt-2 w-full cursor-pointer justify-center rounded-lg py-3.5 text-sm disabled:cursor-wait disabled:opacity-60"
            >
              {loginLoading ? (
                <>
                  <Loader2 aria-hidden="true" size={17} className="motion-safe:animate-spin" />
                  <span>{english ? 'Signing in…' : 'Iniciando sesión…'}</span>
                </>
              ) : (
                <>
                  <Lock aria-hidden="true" size={16} />
                  <span>{english ? 'Open inbox' : 'Ingresar a la bandeja'}</span>
                </>
              )}
            </button>
          </form>

          <nav
            aria-label={english ? 'Webmail help and navigation' : 'Ayuda y navegación del correo'}
            className="mt-5 border-t border-line pt-3"
          >
            <Link href={`/${lang}/webmail/recuperacion`} className="text-link">
              {english ? 'Forgot your password?' : '¿Olvidó su contraseña?'}
            </Link>
          </nav>
        </div>
      </div>

      <footer className="border-t border-line bg-paper">
        <div className="site-container py-3 text-xs text-ink-muted">
          Faynshteyn Abogados &amp; Consultores
        </div>
      </footer>
    </section>
  );
}
