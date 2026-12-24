import { createHmac, createPrivateKey, randomBytes, randomInt, sign } from 'node:crypto';

const corporateDomain = 'faynshteynjuridico.com';
const codeMinutes = 10;
const maxCodeAttempts = 5;
const challengeIdPattern = /^[a-f0-9]{32}$/;

type RecoveryPurpose = 'enroll' | 'reset';
type RecoveryProof = { challenge: string; code: string };
type RecoveryProvider = 'cPanel' | 'IMAP' | 'Resend' | 'Upstash';

export class WebmailRecoveryProviderError extends Error {
  readonly status?: number;

  constructor(provider: RecoveryProvider, detail: string, status?: number) {
    super(`${provider}: ${detail}${status === undefined ? '' : ` (HTTP ${status})`}`);
    this.status = status;
  }
}

export function logWebmailRecoveryError(message: string, error: unknown) {
  if (error instanceof WebmailRecoveryProviderError) {
    console.error(message, error.message);
  } else {
    console.error(message);
  }
}

export function getWebmailRecoveryConfig() {
  const {
    WEBMAIL_RECOVERY_SECRET: secret,
    WEBMAIL_BRIDGE_SIGNING_KEY: signingKey,
    WEBMAIL_CPANEL_USERNAME,
    WEBMAIL_CPANEL_API_TOKEN,
    WEBMAIL_CPANEL_ORIGIN = 'https://cpanel.faynshteynjuridico.com:2083',
    UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: redisToken,
    RESEND_API_KEY: resendKey,
    WEBMAIL_RECOVERY_FROM: from,
  } = process.env;

  const cPanelUsername = WEBMAIL_CPANEL_USERNAME?.trim();
  const cPanelToken = WEBMAIL_CPANEL_API_TOKEN?.trim();
  const cPanel = httpsOrigin(WEBMAIL_CPANEL_ORIGIN);
  const redis = httpsOrigin(UPSTASH_REDIS_REST_URL);
  if (!secret || Buffer.byteLength(secret) < 32 ||
      (!signingKey && (process.env.NODE_ENV === 'production' || !cPanelUsername || !cPanelToken || !cPanel)) ||
      !redis || !redisToken || !resendKey || !from) {
    return null;
  }

  return { secret, signingKey, cPanel: cPanel ?? '', cPanelAuth: signingKey ? '' : `cpanel ${cPanelUsername}:${cPanelToken}`, redis, redisToken, resendKey, from };
}

type RecoveryConfig = NonNullable<ReturnType<typeof getWebmailRecoveryConfig>>;

function httpsOrigin(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password &&
      !url.search && !url.hash && url.pathname === '/' ? url.origin : null;
  } catch {
    return null;
  }
}

export function recoveryEmail(value: unknown) {
  if (typeof value !== 'string') return null;
  const email = value.trim();
  if (email.length > 254 || !/^[\w.!#$%&'*+/=?^`{|}~-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) {
    return null;
  }
  const [local, domain] = email.split('@');
  return `${local}@${domain.toLowerCase()}`;
}

export function recoveryMailbox(value: unknown) {
  const email = recoveryEmail(value);
  return email?.endsWith(`@${corporateDomain}`) ? email.toLowerCase() : null;
}

// Keep the login parser separate: protected mailboxes can still sign in.
const protectedAccounts = new Set([
  'admin', 'gerencia', 'administrador', 'root', 'postmaster', 'soporte', 'sistemas',
  'seguridad', 'finanzas', 'tesoreria', 'bancos', 'dominios', 'faynshte',
]);

export function eligibleRecoveryMailbox(value: unknown) {
  const email = recoveryMailbox(value);
  if (!email) return null;
  const local = email.split('@')[0];
  if (!/^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*$/.test(local) ||
      protectedAccounts.has(local.split('+')[0])) return null;
  return email;
}

export function createRecoveryChallenge() {
  return randomBytes(16).toString('hex');
}

export function recoveryProof(challenge: unknown, code: unknown): RecoveryProof | null {
  if (typeof challenge !== 'string' || !challengeIdPattern.test(challenge) ||
      typeof code !== 'string' || !/^\d{8}$/.test(code)) return null;
  return { challenge, code };
}

function digest(config: RecoveryConfig, ...parts: string[]) {
  return createHmac('sha256', config.secret).update(JSON.stringify(parts)).digest('hex');
}

function accountKey(config: RecoveryConfig, mailbox: string) {
  return `webmail:recovery:{${digest(config, 'mailbox', mailbox)}}`;
}

// Provider responses may echo credentials or mailbox names. Only emit fixed labels.
async function cPanelFailureDetail(response: Response) {
  const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const format = mime === 'application/json' ? 'json' : mime === 'text/html' ? 'html'
    : mime === 'text/plain' ? 'text' : 'other';
  const reader = response.body?.getReader();
  let sample = '';
  try {
    if (reader) {
      const decoder = new TextDecoder();
      let remaining = 8192;
      while (remaining > 0) {
        const { done, value } = await reader.read();
        if (done) break;
        sample += decoder.decode(value.subarray(0, remaining), { stream: true });
        remaining -= value.byteLength;
      }
    }
  } catch {
    // Preserve the original HTTP status even if reading the error body times out.
  } finally {
    if (reader) void reader.cancel().catch(() => {});
  }
  let hint = 'unknown';
  if (response.headers.get('cf-mitigated') === 'challenge') hint = 'challenge';
  else if (/mod[_ ]?security|web application firewall|cphulk|request blocked/i.test(sample)) hint = 'filter';
  else if (/ip (?:address )?(?:is )?(?:blocked|banned|denied|not allowed)|blocked your ip/i.test(sample)) hint = 'ip-restriction';
  else if (/invalid (?:api )?token|token (?:has )?(?:expired|revoked|is invalid)/i.test(sample)) hint = 'token';
  else if (/authentication failed|invalid (?:login|credentials)|login attempt failed|authorization header (?:is )?missing/i.test(sample)) hint = 'authentication';
  else if (/insufficient (?:permissions|privileges)|permission denied|feature (?:is )?disabled|not authorized to/i.test(sample)) hint = 'permissions';
  else if (/cpanel login|login_form|login-wrapper/i.test(sample)) hint = 'login-page';
  else if (/access denied|forbidden/i.test(sample)) hint = 'generic-denial';
  else if (!sample) hint = 'no-body';
  return `request failed format=${format} hint=${hint}`;
}

async function requestJson<T>(
  provider: RecoveryProvider,
  url: string,
  authorization: string,
  body?: string | FormData,
  timeoutMs = 8000,
  idempotencyKey?: string,
): Promise<T> {
  const headers = new Headers({ Authorization: authorization, Accept: 'application/json' });
  if (typeof body === 'string') headers.set('Content-Type', 'application/json');
  if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);

  let response: Response;
  try {
    response = await fetch(url, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      body,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const detail = error instanceof Error && error.name === 'TimeoutError'
      ? 'request timed out'
      : 'connection failed';
    throw new WebmailRecoveryProviderError(provider, detail);
  }
  if (!response.ok) {
    const detail = provider === 'cPanel' ? await cPanelFailureDetail(response) : 'request failed';
    throw new WebmailRecoveryProviderError(provider, detail, response.status);
  }
  try {
    return await response.json();
  } catch {
    const detail = response.headers.get('content-type')?.startsWith('text/html')
      ? 'returned an HTML page'
      : 'returned invalid JSON';
    throw new WebmailRecoveryProviderError(provider, detail, response.status);
  }
}

async function redisCommand<T>(
  config: RecoveryConfig,
  command: (string | number)[],
  timeoutMs?: number,
): Promise<T> {
  const response = await requestJson<{ result: T; error?: string }>(
    'Upstash', config.redis, `Bearer ${config.redisToken}`, JSON.stringify(command), timeoutMs,
  );
  if (!response || response.error || !Object.hasOwn(response, 'result')) {
    throw new WebmailRecoveryProviderError('Upstash', 'command failed');
  }
  return response.result;
}

export async function needsWebmailRecoveryEmail(email: string) {
  const mailbox = eligibleRecoveryMailbox(email);
  const config = getWebmailRecoveryConfig();
  if (!mailbox || !config) return false;

  try {
    const exists = await redisCommand<number>(
      config, ['HEXISTS', `${accountKey(config, mailbox)}:profile`, 'address'], 2000,
    );
    return exists === 0;
  } catch (error) {
    logWebmailRecoveryError('Webmail recovery email status check failed', error);
    return false;
  }
}

const incrementWithExpiry = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], 3600) end
return count
`;

export async function allowRecoveryEnrollment(config: RecoveryConfig, mailbox: string) {
  const count = await redisCommand<number>(
    config, ['EVAL', incrementWithExpiry, 1, `${accountKey(config, mailbox)}:password-checks`],
  );
  return count <= 10;
}

const issueChallenge = `
local address = ARGV[2]
if ARGV[1] == 'reset' then address = redis.call('HGET', KEYS[2], 'address') end
if not address then return {'no_verified_address'} end
if redis.call('EXISTS', KEYS[3]) == 1 then return {'change_in_progress'} end
if not redis.call('SET', KEYS[4], '1', 'EX', 60, 'NX') then return {'cooldown'} end
local sends = redis.call('INCR', KEYS[5])
if sends == 1 then redis.call('EXPIRE', KEYS[5], 3600) end
if sends > 5 then return {'hourly_limit'} end
local version = redis.call('HGET', KEYS[2], 'version') or ''
redis.call('HSET', KEYS[1], 'address', address, 'digest', ARGV[3],
  'binding', ARGV[4], 'version', version, 'attempts', 0)
redis.call('EXPIRE', KEYS[1], tonumber(ARGV[5]))
return {'issued', address}
`;

export async function sendWebmailRecoveryCode(
  config: RecoveryConfig,
  mailbox: string,
  challenge: string,
  language: 'es' | 'en',
  enrollment?: { address: string; session: string },
) {
  if (eligibleRecoveryMailbox(mailbox) !== mailbox) return;
  const purpose: RecoveryPurpose = enrollment ? 'enroll' : 'reset';
  const key = accountKey(config, mailbox);
  const code = String(randomInt(100_000_000)).padStart(8, '0');
  const [outcome, address] = await redisCommand<[string, string?]>(config, [
    'EVAL', issueChallenge, 5,
    `${key}:${purpose}:${challenge}`, `${key}:profile`, `${key}:changing-password`,
    `${key}:${purpose}:cooldown`, `${key}:${purpose}:sends`,
    purpose, enrollment?.address ?? '', digest(config, purpose, mailbox, challenge, code),
    enrollment ? digest(config, 'session', enrollment.session) : '', codeMinutes * 60,
  ]);
  if (outcome !== 'issued') {
    if (!['no_verified_address', 'change_in_progress', 'cooldown', 'hourly_limit'].includes(outcome)) {
      throw new WebmailRecoveryProviderError('Upstash', 'unexpected issue challenge result');
    }
    console.info('Webmail recovery code skipped', purpose, outcome);
    return false;
  }
  if (!address) throw new WebmailRecoveryProviderError('Upstash', 'missing challenge address');

  const english = language === 'en';
  const action = purpose === 'enroll'
    ? (english ? 'verify your recovery address' : 'verificar su correo de recuperación')
    : (english ? 'reset your mailbox password' : 'restablecer la contraseña de su buzón');
  const message = english
    ? `Your code to ${action} for ${mailbox} is ${code}.\n\nIt expires in ${codeMinutes} minutes.`
    : `Su código para ${action} de ${mailbox} es ${code}.\n\nVence en ${codeMinutes} minutos.`;
  const payload = JSON.stringify({
    from: config.from,
    to: [address],
    subject: english ? 'Faynshteyn Webmail verification code' : 'Código de verificación de Faynshteyn Webmail',
    text: message,
  });
  const idempotencyKey = `webmail-recovery/${purpose}/${challenge}`;
  const send = () => requestJson<{ id?: string }>(
    'Resend', 'https://api.resend.com/emails', `Bearer ${config.resendKey}`,
    payload, 8000, idempotencyKey,
  );
  const response = await send().catch(async (error: unknown) => {
    if (!(error instanceof WebmailRecoveryProviderError) ||
        (error.status !== undefined && (error.status < 500 || error.status >= 600))) throw error;
    console.info('Webmail recovery code retrying after transient Resend error', purpose);
    return send();
  });
  if (!response?.id) throw new WebmailRecoveryProviderError('Resend', 'message was not accepted');
  console.info('Webmail recovery code accepted by Resend', purpose);
  return true;
}

// Advancing the profile version invalidates earlier codes, including an in-flight reset.
const consumeChallenge = `
if redis.call('EXISTS', KEYS[3]) == 1 then return 0 end
local saved = redis.call('HMGET', KEYS[1], 'digest', 'binding', 'address', 'version')
local version = redis.call('HGET', KEYS[2], 'version') or ''
if not saved[1] or saved[2] ~= ARGV[3] or saved[4] ~= version then return 0 end
if saved[1] ~= ARGV[2] then
  local attempts = redis.call('HINCRBY', KEYS[1], 'attempts', 1)
  if attempts >= tonumber(ARGV[5]) then redis.call('DEL', KEYS[1]) end
  return 0
end
if ARGV[6] == 'check' then return 1 end
if ARGV[1] == 'enroll' then
  redis.call('HSET', KEYS[2], 'address', saved[3])
  redis.call('DEL', KEYS[1])
else
  redis.call('SET', KEYS[3], ARGV[4], 'EX', 60)
end
redis.call('HSET', KEYS[2], 'version', ARGV[4])
return 1
`;

async function verifyWebmailRecoveryCode(
  config: RecoveryConfig,
  mailbox: string,
  purpose: RecoveryPurpose,
  { challenge, code }: RecoveryProof,
  version: string,
  { session, consume = true }: { session?: string; consume?: boolean } = {},
) {
  const key = accountKey(config, mailbox);
  const accepted = await redisCommand<number>(config, [
    'EVAL', consumeChallenge, 3,
    `${key}:${purpose}:${challenge}`, `${key}:profile`, `${key}:changing-password`,
    purpose, digest(config, purpose, mailbox, challenge, code),
    session ? digest(config, 'session', session) : '', version, maxCodeAttempts,
    consume ? 'consume' : 'check',
  ]);
  return accepted === 1;
}

export function verifyWebmailEnrollmentCode(
  config: RecoveryConfig,
  mailbox: string,
  proof: RecoveryProof,
  session: string,
  consume = true,
) {
  return verifyWebmailRecoveryCode(config, mailbox, 'enroll', proof, proof.challenge, { session, consume });
}

export async function beginWebmailPasswordReset(config: RecoveryConfig, mailbox: string, proof: RecoveryProof) {
  if (eligibleRecoveryMailbox(mailbox) !== mailbox) return null;
  const attempt = createRecoveryChallenge();
  const accepted = await verifyWebmailRecoveryCode(config, mailbox, 'reset', proof, attempt);
  return accepted ? attempt : null;
}

// Restore only the rejected attempt, preserving its original expiry and invalidating other codes.
const restoreRejectedChallenge = `
if redis.call('GET', KEYS[3]) ~= ARGV[1] or redis.call('HGET', KEYS[2], 'version') ~= ARGV[1] then
  return 0
end
if redis.call('EXISTS', KEYS[1]) == 1 then
  redis.call('HSET', KEYS[1], 'version', ARGV[1])
end
redis.call('DEL', KEYS[3])
return 1
`;

export async function allowWebmailPasswordResetRetry(
  config: RecoveryConfig,
  mailbox: string,
  challenge: string,
  attempt: string,
) {
  const key = accountKey(config, mailbox);
  await redisCommand<number>(config, [
    'EVAL', restoreRejectedChallenge, 3,
    `${key}:reset:${challenge}`, `${key}:profile`, `${key}:changing-password`, attempt,
  ]);
}

// On completion invalidate the successful proof and release only its own lock.
const finalizePasswordReset = `
if redis.call('GET', KEYS[2]) ~= ARGV[1] then return 0 end
redis.call('DEL', KEYS[1], KEYS[2])
return 1
`;

export async function finishWebmailPasswordReset(
  config: RecoveryConfig, mailbox: string, challenge: string, attempt: string,
) {
  const key = accountKey(config, mailbox);
  await redisCommand<number>(config, [
    'EVAL', finalizePasswordReset, 2, `${key}:reset:${challenge}`, `${key}:changing-password`, attempt,
  ], 3000);
}

type CPanelResponse = {
  status?: number;
  errors?: unknown;
  result?: { status?: number; errors?: unknown };
};

function cPanelStatus(response: CPanelResponse | null) {
  const direct = response?.status;
  const wrapped = response?.result?.status;
  const status = direct === undefined ? wrapped : direct;
  if ((direct !== undefined && wrapped !== undefined && direct !== wrapped) ||
      (status !== 0 && status !== 1)) {
    throw new WebmailRecoveryProviderError('cPanel', 'unexpected API response');
  }
  return status;
}

function cPanelRejection(response: CPanelResponse): 'policy' | 'denied' | 'rejected' {
  const errors = response.result?.errors ?? response.errors;
  const messages = (Array.isArray(errors) ? errors : [errors])
    .filter((entry): entry is string => typeof entry === 'string');
  // These messages can contain personal data, so use them only to classify, never display or log them.
  if (messages.some((message) => /(?:permission denied|access denied|not authorized|not permitted|not allowed to (?:modify|change)|feature .*disabled|receive mail .*disabled)/i.test(message))) return 'denied';
  if (messages.some((message) => /(?:password strength|password is too (?:weak|short|long)|stronger password|password (?:does not|doesn't) meet|minimum password|password must)/i.test(message))) return 'policy';
  return 'rejected';
}

type BridgeRequest = { action: 'check' } | { action: 'reset'; email: string; password: string; clientIp?: string };
type AdminRequest = {actor: string; clientIp?: string} & (
  {action: 'admin-view' | 'admin-setting'; tool: string; email?: string; value?: string} |
  {action: 'admin-delete'; email: string; confirmation: string} |
  {action: 'admin-list'} | {action: 'admin-reset' | 'admin-create'; email: string; password: string}
);
async function signedBridge(signingKey: string, request: BridgeRequest | AdminRequest) {
  const body = JSON.stringify({
    aud: 'faynshteyn-recovery-v1', ts: Math.floor(Date.now() / 1000),
    nonce: randomBytes(24).toString('hex'), ...request,
  });
  const key = createPrivateKey({ key: Buffer.from(signingKey, 'base64'), format: 'der', type: 'pkcs8' });
  const signature = sign('sha256', Buffer.from(body), key).toString('base64');
  const response = await fetch('https://api.faynshteynjuridico.com/recovery.php', {
    method: 'POST', body, redirect: 'error', cache: 'no-store',
    signal: AbortSignal.timeout(request.action === 'admin-setting' ? 24000 : 12000),
    headers: { 'Content-Type': 'application/json', 'X-Recovery-Signature': signature },
  });
  return response;
}

async function requestBridge(signingKey: string, request: BridgeRequest):
Promise<'ready' | 'changed' | 'denied' | 'policy' | 'rejected' | 'throttled'> {
  const response = await signedBridge(signingKey, request);
  if (request.action === 'reset' && response.status === 429) return 'throttled';
  if (!response.ok) throw new WebmailRecoveryProviderError('cPanel', 'PHP bridge failed', response.status);
  const result: unknown = (await response.json())?.result;
  if (request.action === 'check' && result === 'ready') return 'ready' as const;
  if (request.action === 'reset' &&
      (result === 'changed' || result === 'denied' || result === 'policy' || result === 'rejected')) return result;
  throw new WebmailRecoveryProviderError('cPanel', 'unexpected PHP bridge result');
}

export async function verifyRecoveryBridge(signingKey: string) {
  return await requestBridge(signingKey, { action: 'check' }) === 'ready';
}

export async function checkCPanelEmailAccess(config: RecoveryConfig) {
  try {
    if (config.signingKey) {
      await verifyRecoveryBridge(config.signingKey);
      console.info('Webmail recovery PHP read-only check succeeded');
      return;
    }
    const { host } = new URL(config.cPanel);
    console.info('Webmail recovery cPanel read-only target', host);
    const response = await requestJson<CPanelResponse>(
      'cPanel', `${config.cPanel}/execute/Email/list_pops?skip_main=1`, config.cPanelAuth, undefined, 3000,
    );
    if (cPanelStatus(response) === 1) {
      console.info('Webmail recovery cPanel read-only email request succeeded');
    } else {
      console.warn('Webmail recovery cPanel read-only email request was rejected');
    }
  } catch (error) {
    logWebmailRecoveryError('Webmail recovery cPanel email access check failed', error);
  }
}

export async function resetRecoveryMailboxPassword(
  config: RecoveryConfig,
  mailbox: string,
  password: string,
  clientIp?: string,
): Promise<'changed' | 'policy' | 'rejected' | 'denied' | 'throttled'> {
  if (eligibleRecoveryMailbox(mailbox) !== mailbox) throw new Error('Unmanaged mailbox');
  if (config.signingKey) {
    const result = await requestBridge(config.signingKey, { action: 'reset', email: mailbox, password, clientIp });
    if (result === 'ready') throw new WebmailRecoveryProviderError('cPanel', 'unexpected check response');
    return result;
  }
  // UAPI accepts multipart POST. Keep the password out of the URL and use the full mailbox address.
  const form = new FormData();
  form.set('email', mailbox);
  form.set('password', password);
  let response: CPanelResponse;
  try {
    response = await requestJson<CPanelResponse>(
      'cPanel', `${config.cPanel}/execute/Email/passwd_pop`, config.cPanelAuth, form,
    );
  } catch (error) {
    if (!(error instanceof WebmailRecoveryProviderError && (error.status === 401 || error.status === 403))) {
      throw error;
    }
    logWebmailRecoveryError('Webmail recovery password change denied', error);
    return 'denied';
  }
  return cPanelStatus(response) === 1 ? 'changed' : cPanelRejection(response);
}

export const mailOperator = 'gaa@faynshteynjuridico.com';
export function adminTarget(value: unknown) {
  const email = eligibleRecoveryMailbox(value);
  return email && email !== mailOperator && !email.includes('+') ? email : null;
}

export function newMailboxTarget(value: unknown) {
  const email = adminTarget(value);
  if (!email) return null;
  const local = email.split('@')[0];
  return /^[a-z0-9][a-z0-9._-]{0,63}$/.test(local) &&
    !['cpanel','webmail','whm','abuse','hostmaster','webmaster','mailer-daemon'].includes(local) ? email : null;
}

type Operation = 'admin-create' | 'admin-reset' | 'admin-delete' | 'admin-setting';
async function adminAddress(config: RecoveryConfig) {
  const key = accountKey(config, mailOperator);
  const address = await redisCommand<string | null>(config, ['HGET', key + ':profile', 'address']);
  if (!address || recoveryEmail(address) !== address || recoveryMailbox(address)) return null;
  return { key, address, fingerprint: digest(config, 'operator-address', address) };
}

// A lost or mismatched pin must never be recreated from the current recovery profile.
export async function operatorConfigured(config: RecoveryConfig) {
  const profile = await adminAddress(config);
  if (!profile) return false;
  const pin = profile.key + ':admin-pin';
  return await redisCommand(config, ['GET', pin]) === profile.fingerprint;
}

export async function adminMailboxes(config: RecoveryConfig, clientIp?: string) {
  if (!config.signingKey) throw new Error('Missing bridge');
  const res = await signedBridge(config.signingKey, { action: 'admin-list', actor: mailOperator, clientIp });
  if (!res.ok) throw new WebmailRecoveryProviderError('cPanel', 'list failed', res.status);
  const data = await res.json();
  if (data?.result !== 'listed' || !Array.isArray(data.mailboxes) ||
      !data.mailboxes.includes(mailOperator)) throw new Error('Mailbox list unavailable');
  return (data.mailboxes as unknown[]).filter((email): email is string =>
    typeof email === 'string' && recoveryMailbox(email) === email);
}

export async function issueAdminCode(config: RecoveryConfig, session: string, target: string, operation: Operation = 'admin-reset', context = '') {
  const creating = operation === 'admin-create';
  const deleting = operation === 'admin-delete';
  if ((creating || deleting) && newMailboxTarget(target) !== target) return 'protected';
  if (operation === 'admin-setting' ? !context : adminTarget(target) !== target) return 'protected';
  const profile = await adminAddress(config);
  if (!profile) return 'unconfigured';
  const { key, address, fingerprint } = profile;
  const challenge = createRecoveryChallenge();
  const code = String(randomInt(100_000_000)).padStart(8, '0');
  const binding = digest(config, operation, session, target, challenge, code, context);
  const result = await redisCommand<number>(config, ['EVAL', `
    if redis.call('GET',KEYS[1]) ~= ARGV[1] then return -1 end
    if redis.call('EXISTS',KEYS[2]) == 1 then return 0 end
    local n = redis.call('INCR',KEYS[3])
    if n == 1 then redis.call('EXPIRE',KEYS[3],3600) end
    if n > 8 then return 0 end
    redis.call('SET',KEYS[2],1,'EX',60)
    redis.call('DEL',KEYS[4])
    redis.call('HSET',KEYS[4],'proof',ARGV[2],'id',ARGV[3])
    redis.call('EXPIRE',KEYS[4],300)
    return 1`, 4, key+':admin-pin', key+':admin-cooldown', key+':admin-hour', key+':admin-code',
    fingerprint, binding, challenge]);
  if (result !== 1) return result === 0 ? 'throttled' : 'unconfigured';
  const sent = await requestJson<{id?: string}>('Resend', 'https://api.resend.com/emails',
    'Bearer ' + config.resendKey, JSON.stringify({
      from: config.from, to: [address], subject: context ? 'Confirmar administración de correo' : deleting ? 'Confirmar eliminación permanente de buzón' :
        creating ? 'Confirmar creación de buzón' : 'Confirmar cambio administrativo de contraseña',
      text: context ? 'Operación solicitada por gaa: ' + context + '\nCódigo: ' + code + '. Vence en 5 minutos. Si no reconoce la operación, no lo comparta.' :
        (deleting ? 'Se eliminarán el buzón y todos sus mensajes. Código para borrar definitivamente ' :
        creating ? 'Código para crear el buzón ' : 'Código para cambiar la contraseña de ') + target + ': ' + code +
        '. Vence en 5 minutos. Si no solicitó este cambio, no comparta el código y avise al administrador.',
    }), 8000, operation + '/' + challenge);
  if (!sent?.id) throw new Error('Delivery unavailable');
  return challenge;
}

async function beginAdminOperation(config: RecoveryConfig, session: string, target: string,
  proof: RecoveryProof, operation: Operation, context = '') {
  if (operation !== 'admin-reset' && operation !== 'admin-setting' && newMailboxTarget(target) !== target) return 'protected';
  if (!config.signingKey || (operation === 'admin-setting' ? !context : adminTarget(target) !== target)) return 'protected';
  const profile = await adminAddress(config);
  if (!profile) return 'unconfigured';
  const {key, fingerprint} = profile;
  const accepted = await redisCommand<number>(config, ['EVAL', `
    if redis.call('GET',KEYS[1]) ~= ARGV[1] or redis.call('HGET',KEYS[2],'id') ~= ARGV[2] then return 0 end
    if redis.call('HGET',KEYS[2],'proof') ~= ARGV[3] then
      if redis.call('HINCRBY',KEYS[2],'tries',1) >= 5 then redis.call('DEL',KEYS[2]) end
      return 0
    end
    redis.call('DEL',KEYS[2])
    return 1`, 2, key+':admin-pin', key+':admin-code', fingerprint, proof.challenge,
    digest(config, operation, session, target, proof.challenge, proof.code, context)]);
  if (accepted !== 1) return 'invalid';
  if (operation === 'admin-setting') return 'verified';
  return lockMailbox(config, target, operation);
}

async function lockMailbox(config: RecoveryConfig, target: string, operation: Operation) {
  const mailboxKey = accountKey(config, target);
  const attempt = createRecoveryChallenge();
  const locked = await redisCommand<number>(config, ['EVAL', `
    if ARGV[2] == 'admin-create' and redis.call('HEXISTS',KEYS[2],'address') == 1 then return -1 end
    if not redis.call('SET',KEYS[1],ARGV[1],'NX','EX',60) then return 0 end
    redis.call('HSET',KEYS[2],'version',ARGV[1])
    return 1`, 2, mailboxKey+':changing-password', mailboxKey+':profile', attempt, operation]);
  if (locked === -1) return 'previous';
  if (locked !== 1) return 'busy';
  return {mailboxKey, attempt};
}

export async function deleteMailbox(config: RecoveryConfig, session: string, target: string,
  proof: RecoveryProof, confirmation: string, clientIp?: string) {
  if (confirmation !== target || !config.signingKey) return 'invalid';
  const lock = await beginAdminOperation(config, session, target, proof, 'admin-delete');
  if (typeof lock === 'string') return lock;
  try {
    const response = await signedBridge(config.signingKey, {
      action:'admin-delete', actor:mailOperator, email:target, confirmation, clientIp,
    });
    if (response.status === 429) return 'throttled';
    if (response.status >= 400 && response.status < 500) return 'denied';
    if (response.ok) {
      const {result} = await response.json();
      if (result === 'denied' || result === 'rejected') return result as 'denied' | 'rejected';
    }
  } catch {
    console.warn('Mailbox deletion acknowledgement missing');
  }
  // Never resend a delete. Only clear the prior recovery address after confirmed absence.
  try {
    if ((await adminMailboxes(config, clientIp)).includes(target)) return 'delete_unknown';
  } catch {
    return 'delete_unknown';
  }
  try {
    const cleaned = await redisCommand<number>(config, ['EVAL', `
      if redis.call('GET',KEYS[1]) ~= ARGV[1] or redis.call('HGET',KEYS[2],'version') ~= ARGV[1] then return 0 end
      redis.call('HDEL',KEYS[2],'address')
      redis.call('DEL',KEYS[1])
      return 1`, 2, lock.mailboxKey+':changing-password', lock.mailboxKey+':profile', lock.attempt]);
    if (cleaned === 1) return 'deleted';
  } catch {
    console.warn('Mailbox recovery cleanup unavailable');
  }
  return 'cleanup_pending';
}

export async function adminReset(config: RecoveryConfig, session: string, target: string,
  proof: RecoveryProof, password: string, clientIp: string | undefined,
  verifyAccess: (email: string, password: string) => Promise<void>, operation: 'admin-create' | 'admin-reset' = 'admin-reset') {
  if (!config.signingKey) return 'protected';
  const creating = operation === 'admin-create';
  const lock = await beginAdminOperation(config, session, target, proof, operation);
  if (typeof lock === 'string') return lock;
  // Only reconcile an ambiguous write, after authorization and one-time proof consumption.
  // Never replay passwd_pop or test credentials after an explicit rejection.
  let reason = 'transport';
  try {
    const res = await signedBridge(config.signingKey, {
      action:operation, actor:mailOperator, email:target, password, clientIp,
    });
    if (res.status === 429) return 'throttled';
    if (res.status >= 400 && res.status < 500) return 'denied';
    reason = 'http_' + res.status;
    if (res.ok) {
      const data = await res.json();
      if ([creating ? 'created' : 'changed', 'policy', 'rejected', 'denied', 'exists', 'quota'].includes(data?.result)) return String(data.result);
      reason = 'unexpected_result';
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') reason = 'timeout';
  }
  console.warn('Mailbox operation acknowledgement missing', operation, reason);
  await new Promise(resolve => setTimeout(resolve, 1500));
  try {
    await verifyAccess(target, password);
    return 'confirmed_by_imap';
  } catch {
    return 'unknown';
  }
}

export async function dashboardView(config:RecoveryConfig, tool:string, clientIp?:string) {
  if (!config.signingKey || !['usage','history','delivery','routes','spam'].includes(tool)) throw new Error('Invalid view');
  const r=await signedBridge(config.signingKey,{action:'admin-view',actor:mailOperator,tool,clientIp});
  if (!r.ok) throw new WebmailRecoveryProviderError('cPanel','view failed',r.status);
  const data=await r.json();
  if (data.result!=='view' || !Array.isArray(data.rows)) throw new Error('View unavailable');
  return data.rows as Record<string,unknown>[];
}

const settings = new Map([
  ['suspend','Suspender acceso'],['resume','Reactivar acceso'],['quota','Cuota en MB'],
  ['forward','Añadir reenvío'],['unforward','Quitar reenvío'],['group','Crear lista interna'],
  ['away','Activar respuesta automática'],['back','Desactivar respuesta automática'],
  ['spam','Cambiar umbral de spam del dominio'],['import','Crear buzones desde Excel'],
]);

export function settingPlan(input:Record<string,unknown>, boxes:string[]) {
  const {tool,email,value}=input;
  if (typeof tool!=='string'|| !settings.has(tool) || typeof email!=='string' ||
      typeof value!=='string' || Buffer.byteLength(value)>1500 || /[\0\r]/.test(value)) return null;
  const global=tool==='spam'||tool==='import';
  if (global ? email!==corporateDomain : newMailboxTarget(email)!==email) return null;
  if (tool==='group' ? boxes.includes(email) : !global && tool!=='unforward' && !boxes.includes(email)) return null;
  const list=value.split(',');
  if (new Set(list).size!==list.length) return null;
  switch (tool) {
    case 'spam': if (!/^(?:[3-9]|10)$/.test(value)) return null; break;
    case 'quota': if (!/^\d{1,6}$/.test(value)|| +value<1 || +value>102400) return null; break;
    case 'away': {
      const match=/^(\d{10})\|(\d{10})\|([\s\S]+)$/.exec(value);
      if (!match || +match[2]<=+match[1] || +match[2]*1000<=Date.now() ||
          !match[3].trim() || Buffer.byteLength(match[3])>1200) return null;
      break;
    }
    case 'import':
      if (list.length>5 || list.some(m=>newMailboxTarget(m)!==m || boxes.includes(m))) return null;
      break;
    case 'forward': case 'group': case 'unforward':
      if ((tool==='group'? list.length<2 || list.length>20 : list.length!==1) ||
          list.some(m=>m===email || recoveryMailbox(m)!==m || (tool!=='unforward' && !boxes.includes(m)))) return null;
      break;
    default: if (value!=='') return null;
  }
  return {tool,email,value,list,context:JSON.stringify([settings.get(tool),email,value])};
}

export async function changeSetting(config:RecoveryConfig,session:string,input:Record<string,unknown>,boxes:string[],clientIp?:string) {
  const plan=settingPlan(input,boxes);
  if (!plan || !config.signingKey) return {error:'bad_setting'};
  const {tool,email,value,list,context}=plan;
  if (input.action==='setting-code') {
    const result=await issueAdminCode(config,session,email,'admin-setting',context);
    return challengeIdPattern.test(result)?{challenge:result}:{error:result};
  }
  const proof=recoveryProof(input.challenge,input.code);
  if (!proof || input.action!=='setting') return {error:'invalid'};
  const passwords=input.passwords;
  if (tool==='import' && (!Array.isArray(passwords) || passwords.length!==list.length ||
      passwords.some(p=>typeof p!=='string'||p.length<12||p.length>128||/[\r\n\0]/.test(p)) ||
      new Set(passwords).size!==list.length)) return {error:'passwords'};
  const accepted=await beginAdminOperation(config,session,email,proof,'admin-setting',context);
  if (accepted!=='verified') return {error:typeof accepted==='string'?accepted:'invalid'};
  const signingKey=config.signingKey;
  if (tool==='import' && Array.isArray(passwords)) {
    const rows=await Promise.all(list.map(async (target,i)=>{
      try {
        const lock=await lockMailbox(config,target,'admin-create');
        if (typeof lock==='string') return {email:target,result:lock};
        const res=await signedBridge(signingKey,{action:'admin-create',actor:mailOperator,email:target,password:passwords[i],clientIp});
        const status=res.ok?(await res.json()).result:res.status===429?'throttled':'unknown';
        return {email:target,result:status};
      } catch {return {email:target,result:'unknown'};}
    }));
    return {ok:true,rows};
  }
  try {
    const res=await signedBridge(signingKey,{action:'admin-setting',actor:mailOperator,tool,email,value,clientIp});
    if (res.status===429) return {error:'throttled'};
    const status=(await res.json()).result;
    return status==='applied'?{ok:true}:{error:String(status??'unknown')};
  } catch {return {error:'unknown'};}
}
