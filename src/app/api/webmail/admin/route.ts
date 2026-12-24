import { cookies } from 'next/headers';
import { isIP } from 'node:net';
import { decryptWebmailSession, resolveDefaultMailHosts, verifyImapLogin, WEBMAIL_COOKIE } from '../../../../utils/webmail';
import { readBoundedJson, isSameSiteJson } from '../../../../utils/webmailInput';
import {
  adminMailboxes, adminReset, adminTarget, getWebmailRecoveryConfig, issueAdminCode,
  mailOperator, recoveryProof, WebmailRecoveryProviderError,
} from '../../../../utils/webmailRecovery';

export const maxDuration = 60;

export async function POST(request: Request) {
  const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
  const origin = request.headers.get('origin');
  const expected = process.env.NODE_ENV === 'production'
    ? 'https://' + request.headers.get('host') : new URL(request.url).origin;
  if (!isSameSiteJson(request) || origin !== expected) return reply({error:'origin'}, 403);
  const token = (await cookies()).get(WEBMAIL_COOKIE)?.value;
  const session = decryptWebmailSession(token);
  if (!token || session?.email !== mailOperator) return reply({error:'unauthorized'}, 403);
  const {data, status} = await readBoundedJson(request, 4096);
  if (!data) return reply({error:'invalid'}, status);
  const config = getWebmailRecoveryConfig();
  if (!config?.signingKey) return reply({error:'unavailable'}, 503);
  const ip = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.trim() : '';
  const clientIp = ip && isIP(ip) ? ip : undefined;
  const target = adminTarget(data.email);
  const action = data.action;
  if (action !== 'list' && action !== 'code' && action !== 'reset') return reply({error:'invalid'},400);
  function audit(result: string) {
    console.info('Mailbox administration', {actor:mailOperator, action, target, clientIp, result});
  }
  try {
    // An existing cookie alone must not survive a password change or suspension.
    await verifyImapLogin(session);
    const mailboxes = await adminMailboxes(config, clientIp);
    if (action === 'list') return reply({mailboxes:mailboxes.map(email => ({
      email, enabled: !!adminTarget(email),
    }))});
    if (!target || !mailboxes.includes(target)) {
      audit('protected');
      return reply({error:'protected'},403);
    }
    if (action === 'code') {
      const result = await issueAdminCode(config, token, target);
      if (!/^[a-f0-9]{32}$/.test(result)) {
        audit(result);
        return reply({error:result}, result === 'throttled' ? 429 : 403);
      }
      audit('sent');
      return reply({challenge:result});
    }
    const proof = recoveryProof(data.challenge, data.code);
    const password = data.password;
    if (!proof || typeof password !== 'string' || password.length < 12 || password.length > 128 ||
        /[\r\n\0]/.test(password)) return reply({error:'invalid'},400);
    const result = await adminReset(config, token, target, proof, password, clientIp,
      (email, password) => verifyImapLogin({ ...resolveDefaultMailHosts(), email, password }));
    audit(result);
    if (result === 'changed' || result === 'confirmed_by_imap') return reply({ok:true});
    return reply({error:result},result === 'throttled' ? 429 : result === 'unknown' ? 502 : 400);
  } catch (e) {
    audit('failed');
    if (e instanceof WebmailRecoveryProviderError && e.status === 429) return reply({error:'throttled'},429);
    return reply({error:'unavailable'},503);
  }
}
