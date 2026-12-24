import MailboxManager from '../../../components/webmail/MailboxManager';
import { mailOperator } from '../../../../utils/webmailRecovery';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { decryptWebmailSession, WEBMAIL_COOKIE } from '../../../../utils/webmail';
import { isMailboxAdmin } from '../../../../utils/mailboxAdmin';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, ExternalLink, Inbox, KeyRound, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Webmail | Administración',
  robots: { index: false, follow: false },
};

export default async function MailAdmin({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (lang !== 'es' && lang !== 'en') notFound();
  const session = decryptWebmailSession((await cookies()).get(WEBMAIL_COOKIE)?.value);
  if (!session) redirect(`/${lang}/webmail`);
  if (!isMailboxAdmin(session.email)) notFound();
  const en = lang === 'en';
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-6 sm:py-9">
      <Link href={`/${lang}/webmail`} className="text-link inline-flex items-center gap-2">
        <ArrowLeft size={16} aria-hidden />{en ? 'Back to webmail' : 'Volver al correo'}
      </Link>
      <h1 className="mt-4 font-serif text-4xl text-ink sm:text-5xl">
        {en ? 'Manage mailboxes' : 'Administrar buzones'}
      </h1>
      {session.email === mailOperator && <MailboxManager en={en} />}
      <details className="mt-8 border-t border-line pt-4" open={session.email !== mailOperator}>
      <summary className="cursor-pointer text-sm font-medium text-gold-dark">{en ? "Advanced options in cPanel" : "Opciones avanzadas en cPanel"}</summary>
      <p className="mt-4 max-w-2xl text-ink-muted">
        {en ? 'Sign in to cPanel with the main hosting account. Open Email Accounts and find the mailbox you want to manage.'
          : 'Ingrese a cPanel con la cuenta principal del hosting. Abra «Cuentas de correo electrónico» y busque el buzón que desea administrar.'}
      </p>
      <a href="https://paul.ihost1001.com:2083/" target="_blank" rel="noopener noreferrer"
        className="button-primary mt-6 inline-flex items-center gap-3 rounded-lg px-5 py-3">
        {en ? 'Open cPanel' : 'Abrir cPanel'} <ExternalLink size={16} aria-hidden />
      </a>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {[
          { Icon: KeyRound, title: en ? 'Reset password' : 'Restablecer contraseña',
            action: en ? 'Manage' : 'Administrar',
            detail: en ? 'Enter a new password and select Update Email Settings. Update the password on connected devices too.'
              : 'Escriba una contraseña nueva y guarde los cambios al final del formulario. Actualice también la contraseña en los dispositivos conectados.' },
          { Icon: Inbox, title: en ? 'Open inbox' : 'Abrir bandeja de entrada',
            action: 'Check Email',
            detail: en ? 'Open Roundcube to read authorized mail without changing the mailbox password.'
              : 'Abra Roundcube para consultar el correo autorizado sin cambiar la contraseña del buzón.' },
        ].map(({ Icon, title, action, detail }) => (
          <article key={title} className="rounded-2xl border border-line bg-paper p-6">
            <Icon className="text-gold-dark" aria-hidden />
            <h2 className="mt-4 font-serif text-2xl text-ink">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-ink-muted">
              {en ? 'Select ' : 'Seleccione '}<strong className="text-ink">{action}</strong>. {detail}
            </p>
          </article>
        ))}
      </div>
      <p className="mt-6 flex items-start gap-2 text-sm text-ink-muted">
        <ShieldCheck className="shrink-0 text-gold-dark" size={18} aria-hidden />
        {en ? 'Sign out of cPanel and Roundcube separately when finished.'
          : 'Al terminar, cierre las sesiones de cPanel y Roundcube por separado.'}
      </p>
      </details>
    </section>
  );
}
