import { isMailboxAdmin } from '../../../../utils/mailboxAdmin';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  decryptWebmailSession,
  encryptWebmailSession,
  hasWebmailSessionSecret,
  WEBMAIL_SESSION_TTL,
  resolveDefaultMailHosts,
  verifyImapLogin,
  WEBMAIL_COOKIE,
  type WebmailCredentials,
} from '../../../../utils/webmail';
import { needsWebmailRecoveryEmail, recoveryMailbox } from '../../../../utils/webmailRecovery';

import { isSameSiteJson, readBoundedJson } from '../../../../utils/webmailInput';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(WEBMAIL_COOKIE)?.value;
  const creds = decryptWebmailSession(token);
  if (!creds) {
    return NextResponse.json({ authenticated: false });
  }
  return NextResponse.json({
    authenticated: true,
    email: creds.email,
    mailboxAdmin: isMailboxAdmin(creds.email),
    imapHost: creds.imapHost,
    imapPort: creds.imapPort,
    smtpHost: creds.smtpHost,
    smtpPort: creds.smtpPort,
  });
}

export async function POST(request: Request) {
  if (!hasWebmailSessionSecret()) {
    return NextResponse.json({ error: 'El webmail no está configurado.' }, { status: 503 });
  }
  if (!isSameSiteJson(request)) {
    return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 });
  }
  const { data: body, status } = await readBoundedJson(request, 8192);
  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
    return NextResponse.json(
      { error: 'Ingrese su correo corporativo y contraseña.' },
      { status: body ? 400 : status },
    );
  }

  const email = recoveryMailbox(body.email);
  const password = body.password;
  if (!email || !password || password.length > 512 || /[\r\n\0]/.test(password)) {
    return NextResponse.json(
      { error: 'Formato de correo o contraseña inválido.' },
      { status: 400 },
    );
  }

  const creds: WebmailCredentials = {
    email,
    password,
    ...resolveDefaultMailHosts(),
  };

  try {
    await verifyImapLogin(creds);
  } catch (error) {
    const credentialsRejected = error instanceof Error && /^NO(?: |$)/.test(error.message);
    return NextResponse.json(
      { error: credentialsRejected
          ? 'No se pudo iniciar sesión. Verifique su correo y contraseña.'
          : 'El servidor de correo no está disponible. Intente de nuevo más tarde.' },
      { status: credentialsRejected ? 401 : 503 },
    );
  }

  const needsRecoveryEmail = await needsWebmailRecoveryEmail(email);
  const token = encryptWebmailSession(creds);
  const cookieStore = await cookies();
  cookieStore.set(WEBMAIL_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: WEBMAIL_SESSION_TTL,
  });

  return NextResponse.json({
    ok: true,
    email: creds.email,
    mailboxAdmin: isMailboxAdmin(creds.email),
    imapHost: creds.imapHost,
    smtpHost: creds.smtpHost,
    needsRecoveryEmail,
  });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(WEBMAIL_COOKIE);
  return NextResponse.json({ ok: true });
}
