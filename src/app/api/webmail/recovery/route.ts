import { isIP } from 'node:net';
import { cookies } from 'next/headers';
import { after, NextResponse } from 'next/server';
import {
  decryptWebmailSession,
  resolveDefaultMailHosts,
  verifyImapLogin,
  WEBMAIL_COOKIE,
} from '../../../../utils/webmail';
import {
  allowRecoveryEnrollment,
  allowWebmailPasswordResetRetry,
  beginWebmailPasswordReset,
  checkCPanelEmailAccess,
  createRecoveryChallenge,
  eligibleRecoveryMailbox,
  getWebmailRecoveryConfig,
  finishWebmailPasswordReset,
  logWebmailRecoveryError,
  recoveryEmail,
  recoveryMailbox,
  recoveryProof,
  resetRecoveryMailboxPassword,
  sendWebmailRecoveryCode,
  verifyWebmailEnrollmentCode,
  WebmailRecoveryProviderError,
} from '../../../../utils/webmailRecovery';

import { readBoundedJson } from '../../../../utils/webmailInput';

export const runtime = 'nodejs';
export const maxDuration = 45;

function json(body: { error: string } | { ok: true; challenge?: string }, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');
  if (!origin || (fetchSite && fetchSite !== 'same-origin')) return false;

  try {
    const source = new URL(origin);
    return source.origin === origin && source.host === request.headers.get('host') &&
      (source.protocol === 'https:' ||
        (process.env.NODE_ENV !== 'production' && source.protocol === 'http:'));
  } catch {
    return false;
  }
}

function validPassword(value: unknown, min: number, max: number): value is string {
  return typeof value === 'string' && value.length >= min && value.length <= max &&
    !/[\r\n\0]/.test(value);
}

async function verifyMailboxPassword(mailbox: string, password: string) {
  const hosts = resolveDefaultMailHosts();
  try {
    await verifyImapLogin({ email: mailbox, password, ...hosts });
    return true;
  } catch (error) {
    if (error instanceof Error && /^NO(?: |$)/.test(error.message)) return false;
    throw new WebmailRecoveryProviderError('IMAP', 'mailbox verification failed');
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: 'origin' }, 403);
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return json({ error: 'invalid' }, 415);
  }

  const { data: body, status } = await readBoundedJson(request, 8192);
  if (!body) return json({ error: 'invalid' }, status);

  const config = getWebmailRecoveryConfig();
  if (!config) return json({ error: 'unavailable' }, 503);
  const language = body.language === 'en' ? 'en' : 'es';

  try {
    if (body.action === 'request_reset') {
      const mailbox = recoveryMailbox(body.mailbox);
      if (!mailbox) return json({ error: 'mailbox' }, 400);
      const challenge = createRecoveryChallenge();
      // Every valid request receives the same response regardless of enrollment or delivery.
      after(async () => {
        try {
          await sendWebmailRecoveryCode(config, mailbox, challenge, language);
        } catch (error) {
          logWebmailRecoveryError('Webmail recovery code delivery failed', error);
        }
      });
      return json({ ok: true, challenge }, 202);
    }

    const cookieStore = await cookies();
    const token = cookieStore.get(WEBMAIL_COOKIE)?.value;
    const session = decryptWebmailSession(token);
    const sessionMailbox = recoveryMailbox(session?.email);

    if (body.action === 'complete_reset') {
      const mailbox = recoveryMailbox(body.mailbox);
      const proof = recoveryProof(body.challenge, body.code);
      if (!mailbox) return json({ error: 'mailbox' }, 400);
      if (!validPassword(body.password, 12, 128)) return json({ error: 'new_password' }, 400);
      const attempt = proof && await beginWebmailPasswordReset(config, mailbox, proof);
      if (!proof || !attempt) return json({ error: 'code' }, 400);

      let result: Awaited<ReturnType<typeof resetRecoveryMailboxPassword>> | 'unknown';
      try {
        const ip = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.trim() : undefined;
        result = await resetRecoveryMailboxPassword(config, mailbox, body.password, ip && isIP(ip) ? ip : undefined);
      } catch (error) {
        // A lost response does not mean cPanel failed. Verify before asking the user to retry.
        result = 'unknown';
        logWebmailRecoveryError('Webmail recovery password change not acknowledged', error);
      }
      if (result === 'policy' || result === 'denied' || result === 'rejected' || result === 'throttled') {
        if (result === 'denied') after(() => checkCPanelEmailAccess(config));
        await allowWebmailPasswordResetRetry(config, mailbox, proof.challenge, attempt);
        if (result === 'throttled') return json({ error: 'throttled' }, 429);
        if (result === 'policy') return json({ error: 'password_rejected' }, 422);
        if (result === 'denied') return json({ error: 'password_change_denied' }, 502);
        logWebmailRecoveryError('Webmail recovery cPanel rejected change',
          new WebmailRecoveryProviderError('cPanel', 'password operation returned status 0'));
        return json({ error: 'password_service_rejected' }, 502);
      }

      // Allow a pending cPanel write to settle without submitting it a second time.
      if (result === 'unknown') await new Promise(resolve => setTimeout(resolve, 1500));
      const canSignIn = await verifyMailboxPassword(mailbox, body.password).catch((error) => {
        logWebmailRecoveryError('Webmail recovery changed password verification failed', error);
        return false;
      });
      if (!canSignIn) {
        console.warn('Webmail password reset not confirmed by IMAP');
        // Do not reopen a proof after an uncertain write. Ask the user to try signing in.
        return json({ error: 'password_change_unconfirmed' }, 502);
      }
      await finishWebmailPasswordReset(config, mailbox, proof.challenge, attempt).catch((error) =>
        logWebmailRecoveryError('Webmail recovery challenge cleanup failed', error),
      );
      if (sessionMailbox === mailbox) cookieStore.delete(WEBMAIL_COOKIE);
      console.info('Webmail password reset confirmed by IMAP');
      return json({ ok: true });
    }

    if (body.action !== 'request_enrollment' && body.action !== 'complete_enrollment') {
      return json({ error: 'invalid' }, 400);
    }
    if (!token || !session || !sessionMailbox) return json({ error: 'sign_in' }, 401);
    if (!eligibleRecoveryMailbox(sessionMailbox)) return json({ error: 'protected' }, 403);

    if (body.action === 'request_enrollment') {
      const address = recoveryEmail(body.address);
      if (!address || address.toLowerCase() === sessionMailbox) return json({ error: 'address' }, 400);
      if (!validPassword(body.password, 1, 512) || body.password !== session.password) {
        return json({ error: 'current_password' }, 403);
      }
      if (!await allowRecoveryEnrollment(config, sessionMailbox)) return json({ error: 'throttled' }, 429);
      if (!await verifyMailboxPassword(sessionMailbox, body.password)) {
        return json({ error: 'current_password' }, 403);
      }
      const challenge = createRecoveryChallenge();
      const sent = await sendWebmailRecoveryCode(config, sessionMailbox, challenge, language, {
        address, session: token,
      });
      return sent ? json({ ok: true, challenge }, 202) : json({ error: 'throttled' }, 429);
    }

    const proof = recoveryProof(body.challenge, body.code);
    if (!proof || !await verifyWebmailEnrollmentCode(config, sessionMailbox, proof, token, false)) {
      return json({ error: 'code' }, 400);
    }
    if (!await verifyMailboxPassword(sessionMailbox, session.password)) {
      return json({ error: 'current_password' }, 403);
    }
    if (!await verifyWebmailEnrollmentCode(config, sessionMailbox, proof, token)) {
      return json({ error: 'code' }, 400);
    }
    return json({ ok: true });
  } catch (error) {
    logWebmailRecoveryError('Webmail recovery service request failed', error);
    return json({ error: 'service' }, 502);
  }
}
