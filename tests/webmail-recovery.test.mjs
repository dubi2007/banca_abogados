import assert from 'node:assert/strict';
import { test } from 'node:test';
const creds = { email: 'fixture@faynshteynjuridico.com' };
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
