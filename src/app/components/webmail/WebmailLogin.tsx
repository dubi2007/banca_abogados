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
      aria-labelledby="webmail-login-title"
      className="relative flex min-h-dvh flex-1 items-center justify-center overflow-hidden bg-parchment px-4 py-6 sm:px-8 sm:py-10 lg:px-12 lg:py-12"
    >
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-gold-dark via-gold to-gold-dark" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[-8rem] hidden size-[28rem] rounded-full border border-gold/20 lg:block"
      />
      <div className="relative grid w-full max-w-6xl overflow-hidden rounded-2xl border border-line bg-paper shadow-[0_24px_70px_-38px_rgba(24,27,31,0.45)] lg:min-h-[40rem] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink-deep p-10 text-white lg:flex xl:p-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -bottom-24 size-72 rounded-full border border-gold/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -bottom-12 size-48 rounded-full border border-gold/15"
          />
          <div className="relative flex items-center gap-3">
            <Image
              src="/images/intro/logo_fondo_transparente.png"
              alt=""
              width={48}
              height={44}
              unoptimized
              className="h-11 w-12 rounded-md bg-paper p-1 object-contain"
            />
            <div>
              <p className="font-serif text-xl text-white">Faynshteyn</p>
              <p className="mt-0.5 text-[10px] tracking-[0.14em] text-gold uppercase">
                Abogados &amp; Consultores
              </p>
            </div>
          </div>

          <div className="relative max-w-md py-12">
            <p className="text-xs font-semibold tracking-[0.16em] text-gold uppercase">
              {english ? 'Team portal' : 'Portal del equipo'}
            </p>
            <p className="mt-5 max-w-[14ch] text-balance font-serif text-4xl leading-tight text-white xl:text-5xl">
              {english ? 'Corporate email, in one place.' : 'Su correo institucional, en un solo lugar.'}
            </p>
            <p className="mt-5 max-w-sm text-sm leading-7 text-white/75">
              {english
                ? 'Sign in with your firm account to access your inbox.'
                : 'Ingrese con su cuenta del estudio para acceder a su bandeja de entrada.'}
            </p>
            <div aria-hidden="true" className="mt-8 h-px w-14 bg-gold" />
          </div>

          <p className="relative text-[10px] font-medium tracking-[0.14em] text-white/55 uppercase">
            {english ? 'Faynshteyn · Lima, Peru' : 'Faynshteyn · Lima, Perú'}
          </p>
        </aside>

        <div className="flex min-w-0 flex-col justify-center px-6 py-9 sm:px-10 sm:py-12 lg:px-12 xl:px-16">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Image
              src="/images/intro/logo_fondo_transparente.png"
              alt=""
              width={42}
              height={38}
              unoptimized
              className="h-auto w-10 rounded-none"
            />
            <div>
              <p className="font-serif text-lg leading-tight text-ink">Faynshteyn</p>
              <p className="text-xs text-ink-muted">
                Faynshteyn Abogados &amp; Consultores
              </p>
            </div>
          </div>

          <div className="mb-7">
            <p className="text-xs font-semibold tracking-[0.16em] text-gold-dark uppercase">
              {english ? 'Private access' : 'Acceso privado'}
            </p>
            <h1 id="webmail-login-title" className="mt-3 text-balance text-3xl leading-tight sm:text-4xl">
              {english ? 'Sign in to Webmail' : 'Acceda a su correo institucional'}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
              {english
                ? 'Use your corporate credentials to continue.'
                : 'Ingrese sus credenciales corporativas para continuar.'}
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
            className="mt-6 flex flex-col gap-1 border-t border-line pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-5"
          >
            <Link href={`/${lang}/webmail/recuperacion`} className="text-link">
              {english ? 'Forgot your password?' : '¿Olvidó su contraseña?'}
            </Link>
            <Link href={`/${lang}`} className="text-link">
              <ArrowLeft aria-hidden="true" size={16} />
              {english ? 'Back to the website' : 'Volver al sitio'}
            </Link>
          </nav>
        </div>
      </div>
    </section>
  );
}
