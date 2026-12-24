'use client';

import { ArrowLeft, LogOut, Mail, PenSquare, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import type { Language } from '../../../utils/i18n';

type Props = {
  lang: Language;
  mailboxAdmin: boolean;
  sessionEmail: string;
  totalCount: number;
  unseenCount: number;
  loadingMailbox: boolean;
  onCompose: () => void;
  onRefresh: () => void;
  onLogout: () => void;
};

export default function WebmailHeaderBar({
  lang,
  mailboxAdmin,
  sessionEmail,
  totalCount,
  unseenCount,
  loadingMailbox,
  onCompose,
  onRefresh,
  onLogout,
}: Props) {
  const english = lang === 'en';

  return (
    <header className="mb-3 flex shrink-0 flex-col gap-3 border-b border-line bg-paper px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-parchment text-gold-dark">
          <Mail aria-hidden="true" size={19} strokeWidth={1.6} />
        </span>
        <div className="min-w-0">
          <h1 className="font-serif text-lg leading-tight text-ink">
            {english ? 'Corporate email' : 'Correo institucional'}
          </h1>
          <p className="mt-0.5 truncate text-xs text-ink-muted [overflow-wrap:anywhere]">
            {sessionEmail}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            <span className="font-medium tabular-nums text-ink">{unseenCount}</span>{' '}
            {english ? 'unread of' : 'sin leer de'}{' '}
            <span className="tabular-nums">{totalCount}</span>{' '}
            {english ? 'messages' : 'mensajes'}
          </p>
          <Link
            href={`/${lang}/webmail/recuperacion#correo-alternativo`}
            className="mt-1 inline-flex min-h-9 items-center text-xs font-medium text-gold-dark underline-offset-4 hover:underline"
          >
            {english ? 'Recovery email' : 'Correo de recuperación'}
          </Link>
        </div>
      </div>

      <nav
        aria-label={english ? 'Mailbox actions' : 'Acciones del correo'}
        className="flex flex-wrap items-center gap-2"
      >
        {mailboxAdmin && (
          <Link href={`/${lang}/webmail/admin`} prefetch={false} className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-xs font-semibold text-gold-dark hover:border-gold-dark">
            {english ? 'Manage mailboxes' : 'Administrar buzones'}
          </Link>
        )}
        <Link
          href={`/${lang}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-paper px-3 text-xs font-medium text-ink hover:border-gold-dark hover:text-gold-dark"
        >
          <ArrowLeft aria-hidden="true" size={15} />
          {english ? 'Website' : 'Sitio web'}
        </Link>
        <button
          type="button"
          onClick={onCompose}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-gold-dark"
        >
          <PenSquare aria-hidden="true" size={16} />
          <span>{english ? 'Compose' : 'Redactar'}</span>
        </button>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loadingMailbox}
          aria-label={english ? 'Refresh mailbox' : 'Actualizar correo'}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line bg-paper px-3 text-xs font-medium text-ink hover:border-gold-dark hover:text-gold-dark disabled:cursor-wait disabled:opacity-50"
        >
          <RefreshCw
            aria-hidden="true"
            size={15}
            className={loadingMailbox ? 'motion-safe:animate-spin' : ''}
          />
          <span>{english ? 'Refresh' : 'Actualizar'}</span>
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line bg-paper px-3 text-xs font-medium text-ink hover:border-red-800/50 hover:text-red-800"
        >
          <LogOut aria-hidden="true" size={15} />
          <span>{english ? 'Sign out' : 'Cerrar sesión'}</span>
        </button>
      </nav>
    </header>
  );
}
