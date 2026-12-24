import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateKeyPairSync, verify } from 'node:crypto';
import { eligibleRecoveryMailbox, recoveryMailbox, resetRecoveryMailboxPassword, verifyRecoveryBridge } from '../src/utils/webmailRecovery.ts';

test('protected accounts retain login but cannot reset, even with tags and mixed case', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('unexpected request'));
  for (const name of ['admin', 'gerencia', 'administrador', 'root', 'postmaster', 'soporte', 'sistemas',
    'seguridad', 'finanzas', 'tesoreria', 'bancos', 'dominios', 'faynshte']) {
    const address = name + '@faynshteynjuridico.com';
    assert.equal(recoveryMailbox(address), address);
    assert.equal(eligibleRecoveryMailbox(address), null);
    assert.equal(eligibleRecoveryMailbox(name.toUpperCase() + '+tag@faynshteynjuridico.com'), null);
    await assert.rejects(resetRecoveryMailboxPassword({ signingKey }, address, 'test'), /Unmanaged/);
  }
  assert.equal(fetch.mock.callCount(), 0);
  for (const name of ['a..b', '.test', 'test.', '"admin@other"', 'bad!', 'a'.repeat(65)])
    assert.equal(eligibleRecoveryMailbox(name + '@faynshteynjuridico.com'), null);
  assert.equal(eligibleRecoveryMailbox(' A.B-1+tag@FAYNSHTEYNJURIDICO.COM '), 'a.b-1+tag@faynshteynjuridico.com');
});

test('the signed reset carries the client IP and handles PHP throttling without a retry', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async (_, init) => {
    assert.equal(JSON.parse(init.body).clientIp, '192.0.2.7');
    return new Response('', { status: 429 });
  });
  assert.equal(await resetRecoveryMailboxPassword({ signingKey }, creds.email, 'test', '192.0.2.7'), 'throttled');
  assert.equal(mock.mock.callCount(), 1);
});

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const signingKey = privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64');

test('PHP signs exact JSON with a fresh nonce and never forwards the cPanel token', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.faynshteynjuridico.com/recovery.php');
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error');
    assert.equal(options.cache, 'no-store');
    assert.equal(options.headers.Authorization, undefined);
    const sig = Buffer.from(options.headers['X-Recovery-Signature'], 'base64');
    assert.ok(verify('sha256', Buffer.from(options.body), publicKey, sig));
    const body = JSON.parse(options.body);
    assert.equal(body.aud, 'faynshteyn-recovery-v1');
    assert.ok(Math.abs(Date.now()/1000 - body.ts) < 5);
    assert.match(body.nonce, /^[a-f0-9]{48}$/);
    requests.push(body);
    return Response.json({result: body.action === 'check' ? 'ready' : 'changed'});
  });
  assert.ok(await verifyRecoveryBridge(signingKey));
  const pw = 'prueba+á&% de prueba';
  assert.equal(await resetRecoveryMailboxPassword({ signingKey }, creds.email, pw), 'changed');
  assert.equal(requests[0].password, undefined);
  assert.equal(requests[1].email, creds.email);
  assert.equal(requests[1].password, pw);
  assert.notEqual(requests[0].nonce, requests[1].nonce);
});

test('PHP rejects outside addresses and does not retry ambiguous writes or fall back', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response('', {status: 502}));
  await assert.rejects(resetRecoveryMailboxPassword({ signingKey }, 'other@example.org', 'fixture'));
  assert.equal(mock.mock.callCount(), 0);
  await assert.rejects(resetRecoveryMailboxPassword({ signingKey }, creds.email, 'fixture'), /502/);
  assert.equal(mock.mock.callCount(), 1);
});
const creds = { email: 'fixture@faynshteynjuridico.com' };
test('cPanel diagnostics log only fixed hints and preserve the denial status', async (t) => {
  const { checkCPanelEmailAccess, resetRecoveryMailboxPassword } = await import('../src/utils/webmailRecovery.ts');
  const config = { cPanel: 'https://cpanel.example.org:2083', cPanelAuth: 'cpanel test:secret-value' };
  const responses = [
    Response.json({ errors: ['Invalid API token secret-value'] }, { status: 403 }),
    new Response('<html>ModSecurity ' + creds.email, { status: 403, headers: { 'Content-Type': 'text/html' } }),
    new Response('x'.repeat(8192) + 'Invalid credentials', { status: 401 }),
    new Response(null, { status: 403 }),
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  const logs = [];
  t.mock.method(console, 'error', (...args) => logs.push(args.join(' ')));
  t.mock.method(console, 'info', () => {});
  for (const expected of ['json hint=token (HTTP 403)', 'html hint=filter (HTTP 403)',
    'text hint=unknown (HTTP 401)', 'other hint=no-body (HTTP 403)']) {
    if (logs.length === 1) await checkCPanelEmailAccess(config);
    else assert.equal(await resetRecoveryMailboxPassword(config, creds.email, 'private-password'), 'denied');
    assert.ok(logs.at(-1).endsWith(expected));
  }
  assert.doesNotMatch(logs.join(' '), /secret-value|fixture@|private-password|ModSecurity|Invalid credentials/);
});

test('recovery stops before Resend if the mailbox has no verified address or is throttled', async (t) => {
  const { sendWebmailRecoveryCode } = await import('../src/utils/webmailRecovery.ts');
  const config = { secret: 'test-secret', redis: 'https://redis.example.org', redisToken: 'test' };
  const outcomes = ['no_verified_address', 'change_in_progress', 'cooldown', 'hourly_limit'];
  const mock = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url, config.redis);
    return Response.json({ result: [outcomes.shift()] });
  });
  const log = t.mock.method(console, 'info', () => {});
  for (let i = 0; i < 4; i++) {
    assert.equal(await sendWebmailRecoveryCode(config, creds.email, 'a'.repeat(32), 'es'), false);
  }
  assert.equal(mock.mock.callCount(), 4);
  assert.equal(log.mock.calls[0].arguments[2], 'no_verified_address');
  assert.equal(log.mock.calls[3].arguments[2], 'hourly_limit');
});

test('transient recovery email failures retry once without changing the email or idempotency key', async (t) => {
  const { sendWebmailRecoveryCode } = await import('../src/utils/webmailRecovery.ts');
  const config = { secret: 'test-secret', redis: 'https://redis.example.org', redisToken: 'test',
    resendKey: 'test', from: 'recovery@example.org' };
  const destination = 'backup@example.net';
  const attempts = [];
  t.mock.method(console, 'info', () => {});
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === config.redis) return Response.json({ result: ['issued', destination] });
    assert.equal(url, 'https://api.resend.com/emails');
    attempts.push({ key: options.headers.get('idempotency-key'), body: options.body });
    return attempts.length === 1 ? new Response(null, { status: 503 }) : Response.json({ id: 'test-delivery' });
  });
  assert.equal(await sendWebmailRecoveryCode(config, creds.email, 'a'.repeat(32), 'es'), true);
  assert.equal(attempts.length, 2);
  assert.deepEqual(attempts[0], attempts[1]);
  assert.equal(attempts[0].key, 'webmail-recovery/reset/' + 'a'.repeat(32));
  const message = JSON.parse(attempts[0].body);
  assert.deepEqual(message.to, [destination]);
  assert.match(message.text, /\b\d{8}\b/);
});

test('Resend authorization failure is not retried', async (t) => {
  const { sendWebmailRecoveryCode } = await import('../src/utils/webmailRecovery.ts');
  const config = { secret: 'test-secret', redis: 'https://redis.example.org', redisToken: 'test',
    resendKey: 'test', from: 'recovery@example.org' };
  const mock = t.mock.method(globalThis, 'fetch', async (url) => url === config.redis
    ? Response.json({ result: ['issued', 'backup@example.net'] })
    : new Response(null, { status: 403 }));
  await assert.rejects(sendWebmailRecoveryCode(config, creds.email, 'a'.repeat(32), 'en'), /Resend.*403/);
  assert.equal(mock.mock.callCount(), 2);
});
