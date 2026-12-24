import { cookies } from 'next/headers';
import { isIP } from 'node:net';
import { decryptWebmailSession, resolveDefaultMailHosts, verifyImapLogin, WEBMAIL_COOKIE } from '../../../../utils/webmail';
import { readBoundedJson, isSameSiteJson } from '../../../../utils/webmailInput';
import {
  adminMailboxes, adminReset, adminTarget, deleteMailbox, getWebmailRecoveryConfig, issueAdminCode,
  mailOperator, newMailboxTarget, recoveryProof, WebmailRecoveryProviderError, dashboardView, changeSetting,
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
  const action = data.action;
  const creating = action === 'create' || action === 'create-code';
  const deleting = action === 'delete' || action === 'delete-code';
  const operation = creating ? 'admin-create' : 'admin-reset';
  const target = creating || deleting ? newMailboxTarget(data.email) : adminTarget(data.email);
  const setting = action === 'setting-code' || action === 'setting';
  if (!creating && !deleting && !setting && action !== 'view' && action !== 'list' && action !== 'code' && action !== 'reset') return reply({error:'invalid'},400);
  function audit(result: string) {
    console.info('Mailbox administration', {actor:mailOperator, action, target, clientIp, result});
  }
  try {
    // An existing cookie alone must not survive a password change or suspension.
    await verifyImapLogin(session);
    if (action === 'view' && typeof data.tool === 'string') {
      return reply({rows:await dashboardView(config,data.tool,clientIp)});
    }
    const mailboxes = await adminMailboxes(config, clientIp);
    if (setting) {
      const result = await changeSetting(config,token,data,mailboxes,clientIp);
      audit(result.error || (result.challenge ? 'sent' : 'processed'));
      return reply(result, result.error ? 400 : 200);
    }
    if (action === 'list') return reply({mailboxes:mailboxes.map(email => ({
      email, enabled: !!adminTarget(email), deletable: !!newMailboxTarget(email),
    }))});
    if (!target || (!creating && !mailboxes.includes(target))) {
      audit('protected');
      return reply({error:'protected'},403);
    }
    if (creating && mailboxes.includes(target)) {
      audit('exists');
      return reply({error:'exists'},409);
    }
    if (deleting && (data.confirmation !== target || data.email !== target)) {
      audit('mismatch');
      return reply({error:'mismatch'},400);
    }
    if (action === 'code' || action === 'create-code' || action === 'delete-code') {
      const result = await issueAdminCode(config, token, target, deleting ? 'admin-delete' : operation);
      if (!/^[a-f0-9]{32}$/.test(result)) {
        audit(result);
        return reply({error:result}, result === 'throttled' ? 429 : 403);
      }
      audit('sent');
      return reply({challenge:result});
    }
    const proof = recoveryProof(data.challenge, data.code);
    if (action === 'delete') {
      if (!proof || typeof data.confirmation !== 'string') return reply({error:'invalid'},400);
      const result = await deleteMailbox(config, token, target, proof, data.confirmation, clientIp);
      audit(result);
      if (result === 'deleted' || result === 'cleanup_pending') return reply({ok:true, cleanupPending:result === 'cleanup_pending'});
      return reply({error:result},result === 'throttled' ? 429 : result === 'delete_unknown' ? 502 : 400);
    }
    const password = data.password;
    if (!proof || typeof password !== 'string' || password.length < 12 || password.length > 128 ||
        /[\r\n\0]/.test(password)) return reply({error:'invalid'},400);
    const result = await adminReset(config, token, target, proof, password, clientIp,
      (email, password) => verifyImapLogin({ ...resolveDefaultMailHosts(), email, password }), operation);
    audit(result);
    if (result === 'created' || result === 'changed' || result === 'confirmed_by_imap') return reply({ok:true});
    return reply({error:result},result === 'throttled' ? 429 : result === 'unknown' ? 502 : 400);
  } catch (e) {
    audit('failed');
    if (e instanceof WebmailRecoveryProviderError && e.status === 429) return reply({error:'throttled'},429);
    return reply({error:'unavailable'},503);
  }
}
