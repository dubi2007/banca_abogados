import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { test } from 'node:test';
import {
  parseRecipientList, parseWebmailOutgoing, parseWebmailUid, isWebmailFolder,
  readBoundedJson, WEBMAIL_MAX_ATTACHMENT_BYTES, isMailboxRevision,
} from '../src/utils/webmailInput.ts';
import {
  encryptWebmailSession, decryptWebmailSession, sendSmtpEmail, WEBMAIL_SESSION_TTL, parseMailboxRevision, parseImapInternalDate, getThreadMessageIds,
} from '../src/utils/webmail.ts';

const creds = {
  email: 'prueba@faynshteynjuridico.com', password: 'test-only',
  imapHost: '127.0.0.1', imapPort: 1, smtpHost: '127.0.0.1', smtpPort: 1,
};
const outbound = { to: 'Jack <jack@example.com>; second@example.org', bcc: 'audit@example.com',
  subject: 'Consulta', body: 'Buenos días' };

test('normalizes address lists and rejects invalid recipient entries', () => {
  assert.deepEqual(parseRecipientList(outbound.to), ['jack@example.com', 'second@example.org']);
  assert.equal(parseRecipientList('not-an-address'), null);
  assert.equal(parseRecipientList('jack@example.com,'), null);
  assert.equal(parseWebmailOutgoing({ ...outbound, to: '' })?.payload.bcc, 'audit@example.com');
  assert.equal(parseWebmailOutgoing({ ...outbound, body: '' }), null);
  assert.equal(parseWebmailOutgoing({ isDraft: true })?.isDraft, true);
});

test('rejects invalid attachments and enforces the combined byte limit', () => {
  const att = { filename: 'documento.pdf', contentType: 'application/pdf', contentBase64: 'aGk=' };
  assert.equal(parseWebmailOutgoing({ ...outbound, attachments: [att] })?.payload.attachments[0].filename, att.filename);
  assert.equal(parseWebmailOutgoing({ ...outbound, attachments: [{ ...att, contentBase64: 'not base64' }] }), null);
  assert.equal(parseWebmailOutgoing({ ...outbound, attachments: [null] }), null);
  assert.equal(parseWebmailOutgoing({ ...outbound, attachments: [
    { ...att, contentBase64: Buffer.alloc(WEBMAIL_MAX_ATTACHMENT_BYTES).toString('base64') }, att,
  ] }), null);
});

test('accepts only IMAP UIDs and valid folder names', () => {
  for (const value of [0, true, '1.2', '1a', 0x100000000]) assert.equal(parseWebmailUid(value), null);
  assert.equal(parseWebmailUid('4294967295'), 0xffffffff);
  assert.equal(isWebmailFolder('INBOX.Enviados'), true);
  assert.equal(isWebmailFolder(''), false);
});

test('bounds streamed JSON without relying on Content-Length', async () => {
  const json = { method: 'POST', body: '{"name":"Jack"}' };
  assert.equal((await readBoundedJson(new Request('http://localhost', json), 5)).status, 413);
  assert.deepEqual((await readBoundedJson(new Request('http://localhost', json), 30)).data, { name: 'Jack' });
  assert.equal((await readBoundedJson(new Request('http://localhost', { ...json, body: '[]' }))).status, 400);
});

test('requires a configured session secret, binds hosts to server config, and rejects expired or tampered cookies', (t) => {
  const names = ['WEBMAIL_SESSION_SECRET', 'WEBMAIL_IMAP_HOST', 'WEBMAIL_SMTP_HOST'];
  const backup = names.map((name) => process.env[name]);
  try {
    delete process.env.WEBMAIL_SESSION_SECRET;
    assert.throws(() => encryptWebmailSession(creds), /configuration/);
    process.env.WEBMAIL_SESSION_SECRET = 'test-only-'.repeat(4);
    process.env.WEBMAIL_IMAP_HOST = 'imap.example.org';
    process.env.WEBMAIL_SMTP_HOST = 'smtp.example.org';
    t.mock.method(Date, 'now', () => 100);
    const cookie = encryptWebmailSession(creds);
    assert.equal(decryptWebmailSession(cookie)?.imapHost, 'imap.example.org');
    assert.equal(decryptWebmailSession(cookie)?.smtpHost, 'smtp.example.org');
    const tampered = (cookie[0] === 'A' ? 'B' : 'A') + cookie.slice(1);
    assert.equal(decryptWebmailSession(tampered), null);
    t.mock.method(Date, 'now', () => 100 + WEBMAIL_SESSION_TTL * 1000);
    assert.equal(decryptWebmailSession(cookie), null);
  } finally {
    names.forEach((name, i) => {
      if (backup[i] === undefined) delete process.env[name];
      else process.env[name] = backup[i];
    });
  }
});

test('SMTP never sends credentials if the configured server does not offer STARTTLS', async (t) => {
  let transcript = '';
  const server = createServer((socket) => {
    socket.write('220 local.test ESMTP\r\n');
    socket.on('data', (data) => {
      transcript += data;
      if (transcript.startsWith('EHLO ')) socket.write('250 local.test\r\n');
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  await assert.rejects(sendSmtpEmail({ ...creds, smtpPort: server.address().port }, outbound), /no ofrece STARTTLS/);
  assert.match(transcript, /^EHLO [^\r\n]+\r\n$/);
});

test('mailbox revision detects newly delivered mail even when counts do not change', () => {
  const old = parseMailboxRevision('* STATUS "INBOX" (MESSAGES 9 UNSEEN 2 UIDNEXT 98 UIDVALIDITY 17)\r\nA0008 OK Status\r\n');
  const now = parseMailboxRevision('* STATUS "INBOX" (UIDNEXT 99 UIDVALIDITY 17 UNSEEN 2 MESSAGES 9)\r\n');
  assert.equal(old, '17.98.9.2');
  assert.equal(now, '17.99.9.2');
  assert.ok(isMailboxRevision(old));
  assert.notEqual(old, now);
  assert.equal(parseMailboxRevision('* STATUS INBOX (MESSAGES 9 UNSEEN 2)\r\n'), undefined);
  assert.equal(isMailboxRevision('abc'), false);
});

test('mailbox receipt timestamps use the IMAP offset instead of the sender date', () => {
  assert.equal(parseImapInternalDate('* 4 FETCH (UID 7 INTERNALDATE " 2-Dec-2026 05:10:01 -0500" )'), '2026-12-02T10:10:01.000Z');
  assert.equal(parseImapInternalDate('Date: Wed, 2 Dec 2026 03:10:01 -0500'), undefined);
});

test('thread links follow message identifiers, not repeated subjects', () => {
  const original = getThreadMessageIds({ 'message-id': '<First@example.com>', subject: 'test' });
  const independent = getThreadMessageIds({ 'message-id': '<Other@example.com>', subject: 'test' });
  const reply = getThreadMessageIds({ 'message-id': '<Reply@example.com>', 'in-reply-to': '<first@example.com>' });
  assert.equal([...independent].some((id) => original.has(id)), false);
  assert.equal([...reply].some((id) => original.has(id)), true);
});

test('password reset sends the full mailbox and password as multipart, not in the URL', async (t) => {
  const { resetRecoveryMailboxPassword } = await import('../src/utils/webmailRecovery.ts');
  const config = { cPanel: 'https://cpanel.example.org:2083', cPanelAuth: 'cpanel fixture:test-token' };
  const mailbox = 'prueba@faynshteynjuridico.com';
  const password = 'Regression+&% prueba!';
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://cpanel.example.org:2083/execute/Email/passwd_pop');
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'manual');
    assert.equal(options.headers.get('authorization'), config.cPanelAuth);
    assert.ok(options.body instanceof FormData);
    assert.equal(options.body.get('email'), mailbox);
    assert.equal(options.body.get('password'), password);
    return Response.json({ result: { status: 1 } });
  });
  assert.equal(await resetRecoveryMailboxPassword(config, mailbox, password), 'changed');
  await assert.rejects(resetRecoveryMailboxPassword(config, 'outside@example.com', password), /Unmanaged mailbox/);
  assert.equal(mock.mock.callCount(), 1);
});

test('distinguishes cPanel policy, access, and unclassified failures', async (t) => {
  const { resetRecoveryMailboxPassword } = await import('../src/utils/webmailRecovery.ts');
  const config = { cPanel: 'https://cpanel.example.org:2083', cPanelAuth: 'cpanel fixture:test-token' };
  const responses = [
    Response.json({ status: 0, errors: ['Password is too weak'] }),
    Response.json({ result: { status: 0, errors: ['Permission denied'] } }),
    Response.json({ status: 0, errors: ['Mailbox unavailable'] }),
    Response.json({ status: 1, result: { status: 0 } }),
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  const reset = () => resetRecoveryMailboxPassword(config, 'prueba@faynshteynjuridico.com', 'local-test-password');
  assert.equal(await reset(), 'policy');
  assert.equal(await reset(), 'denied');
  assert.equal(await reset(), 'rejected');
  await assert.rejects(reset(), /unexpected API response/);
});
