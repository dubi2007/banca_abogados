import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ContactDeliveryError,
  buildWhatsAppHref,
  contactLimits,
  defaultContactRecipient,
  deliverContactSubmission,
  formatContactEmail,
  formatContactWhatsAppMessage,
  getContactDeliveryConfig,
  parseContactSubmission,
} from '../src/utils/contact.ts';

const sampleEs = {
  name: 'Ana Pérez',
  email: 'ana@ejemplo.com',
  phone: '+51 999 888 777',
  service: 'corporate',
  message: 'Necesito asesoría\r\npara constitución societaria.',
  language: 'es',
};

const sampleEn = {
  name: 'John Doe',
  email: 'john@example.com',
  phone: '',
  service: 'litigation',
  message: 'Looking for arbitration counsel.',
  language: 'en',
};

test('parseContactSubmission validates fields, defaults language to es, and blocks header injection', () => {
  const parsedEs = parseContactSubmission(sampleEs);
  assert.deepEqual(parsedEs, {
    name: 'Ana Pérez',
    email: 'ana@ejemplo.com',
    phone: '+51 999 888 777',
    service: 'corporate',
    message: 'Necesito asesoría\npara constitución societaria.',
    language: 'es',
  });

  const parsedNoPhone = parseContactSubmission({
    name: '  Luis  ',
    email: ' luis@ejemplo.com ',
    service: 'tax',
    message: '  Consulta tributaria  ',
  });
  assert.deepEqual(parsedNoPhone, {
    name: 'Luis',
    email: 'luis@ejemplo.com',
    phone: '',
    service: 'tax',
    message: 'Consulta tributaria',
    language: 'es',
  });

  const parsedEn = parseContactSubmission(sampleEn);
  assert.equal(parsedEn?.language, 'en');
  assert.equal(parsedEn?.phone, '');

  assert.equal(parseContactSubmission({ ...sampleEs, email: 'invalid-email' }), null);
  assert.equal(parseContactSubmission({ ...sampleEs, service: 'unknown' }), null);
  assert.equal(parseContactSubmission({ ...sampleEs, name: 'Ana\r\nBcc: evil@test.com' }), null);
  assert.equal(parseContactSubmission({ ...sampleEs, email: 'ana@ejemplo.com\n' }), null);
  assert.equal(parseContactSubmission({ ...sampleEs, phone: '999\r888' }), null);
  assert.equal(parseContactSubmission({ ...sampleEs, message: '   ' }), null);
  assert.equal(parseContactSubmission({ ...sampleEs, name: 'a'.repeat(contactLimits.name + 1) }), null);
  assert.equal(parseContactSubmission({ ...sampleEs, message: 'a'.repeat(contactLimits.message + 1) }), null);
});

test('formatContactWhatsAppMessage formats ES/EN cleanly, omits blank phone, truncates long text, and encodes wa.me URL', () => {
  const parsedEs = parseContactSubmission(sampleEs);
  assert.ok(parsedEs);
  const waEs = formatContactWhatsAppMessage(parsedEs);
  assert.equal(
    waEs,
    [
      '*Nueva consulta — Faynshteyn Abogados & Consultores*',
      '',
      '*Nombre:* Ana Pérez',
      '*Correo:* ana@ejemplo.com',
      '*Teléfono:* +51 999 888 777',
      '*Área de interés:* Derecho Corporativo',
      '',
      '*Mensaje:*',
      'Necesito asesoría',
      'para constitución societaria.',
    ].join('\n'),
  );

  const href = buildWhatsAppHref('+51 915 187 218', waEs);
  assert.ok(href.startsWith('https://wa.me/51915187218?text='));
  assert.equal(decodeURIComponent(href.split('?text=')[1]), waEs);

  const parsedEn = parseContactSubmission(sampleEn);
  assert.ok(parsedEn);
  const waEn = formatContactWhatsAppMessage(parsedEn);
  assert.ok(waEn.includes('*New Inquiry — Faynshteyn Abogados & Consultores*'));
  assert.ok(waEn.includes('*Area of Interest:* Litigation & Arbitration'));
  assert.ok(!waEn.includes('*Phone:*'));

  const longEs = { ...parsedEs, message: 'x'.repeat(2500) };
  const waLong = formatContactWhatsAppMessage(longEs);
  assert.ok(waLong.length <= 1500);
  assert.ok(waLong.endsWith('…\n\n_(Mensaje completo enviado al correo)_'));

  const longEn = { ...parsedEn, message: 'y'.repeat(2500) };
  const waLongEn = formatContactWhatsAppMessage(longEn);
  assert.ok(waLongEn.length <= 1500);
  assert.ok(waLongEn.endsWith('…\n\n_(Full message sent by email)_'));
});

test('formatContactEmail preserves full message and escapes HTML', () => {
  const longMessage = '<script>alert("x")</script> & \'quote\' ' + 'z'.repeat(2000);
  const submission = parseContactSubmission({ ...sampleEs, message: longMessage, phone: '' });
  assert.ok(submission);
  const email = formatContactEmail(submission);
  assert.equal(email.subject, 'Nueva consulta web — Derecho Corporativo (Ana Pérez)');
  assert.ok(email.text.includes('Teléfono: No proporcionado'));
  assert.ok(email.text.includes(longMessage));
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;quote&#39;'));
});

test('getContactDeliveryConfig prioritizes Resend, defaults recipient, and allows HTTPS webhook fallback', () => {
  assert.equal(defaultContactRecipient, 'info@faynshteynjuridico.com');

  const resendFromRecovery = getContactDeliveryConfig({
    RESEND_API_KEY: 're_test_key',
    WEBMAIL_RECOVERY_FROM: 'web@faynshteynjuridico.com',
    CONTACT_FORM_ENDPOINT: 'https://example.com/hook',
  });
  assert.deepEqual(resendFromRecovery, {
    mode: 'resend',
    resendKey: 're_test_key',
    from: 'web@faynshteynjuridico.com',
    to: 'info@faynshteynjuridico.com',
  });

  const resendCustom = getContactDeliveryConfig({
    RESEND_API_KEY: 're_test_key',
    CONTACT_FROM: 'contacto@faynshteynjuridico.com',
    WEBMAIL_RECOVERY_FROM: 'web@faynshteynjuridico.com',
    CONTACT_RECIPIENT_EMAIL: 'destino@faynshteynjuridico.com',
  });
  assert.deepEqual(resendCustom, {
    mode: 'resend',
    resendKey: 're_test_key',
    from: 'contacto@faynshteynjuridico.com',
    to: 'destino@faynshteynjuridico.com',
  });

  const webhook = getContactDeliveryConfig({
    CONTACT_FORM_ENDPOINT: 'https://example.com/contact-hook',
  });
  assert.deepEqual(webhook, {
    mode: 'webhook',
    endpoint: 'https://example.com/contact-hook',
    to: 'info@faynshteynjuridico.com',
  });

  assert.equal(getContactDeliveryConfig({ CONTACT_FORM_ENDPOINT: 'http://example.com/insecure' }), null);
  assert.equal(getContactDeliveryConfig({ CONTACT_FORM_ENDPOINT: 'https://user:pass@example.com/hook' }), null);
  assert.equal(getContactDeliveryConfig({ RESEND_API_KEY: 're_key', CONTACT_FROM: 'a@b.com', CONTACT_RECIPIENT_EMAIL: 'bad' }), null);
  assert.equal(getContactDeliveryConfig({}), null);
});

test('deliverContactSubmission sends Resend payload, retries once on 5xx with same idempotency key, skips retry on 4xx, flags timeouts, and supports webhook', async () => {
  const submission = parseContactSubmission(sampleEs);
  assert.ok(submission);
  const resendConfig = {
    mode: 'resend',
    resendKey: 're_secret',
    from: 'no-reply@faynshteynjuridico.com',
    to: 'info@faynshteynjuridico.com',
  };

  // Success on first try
  const sentRequests = [];
  await deliverContactSubmission(submission, resendConfig, async (url, init) => {
    sentRequests.push({ url, init });
    return new Response(JSON.stringify({ id: 'email_123' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  assert.equal(sentRequests.length, 1);
  assert.equal(sentRequests[0].url, 'https://api.resend.com/emails');
  assert.equal(sentRequests[0].init.headers.Authorization, 'Bearer re_secret');
  assert.match(sentRequests[0].init.headers['Idempotency-Key'], /^contact\//);
  const payload = JSON.parse(sentRequests[0].init.body);
  assert.deepEqual(payload.to, ['info@faynshteynjuridico.com']);
  assert.equal(payload.reply_to, 'ana@ejemplo.com');
  assert.equal(payload.from, 'no-reply@faynshteynjuridico.com');
  assert.ok(payload.subject.includes('Derecho Corporativo'));
  assert.ok(payload.text.includes('Ana Pérez'));
  assert.ok(payload.html.includes('Ana Pérez'));

  // Retry once on 503 with identical Idempotency-Key
  const retryKeys = [];
  await deliverContactSubmission(submission, resendConfig, async (_, init) => {
    retryKeys.push(init.headers['Idempotency-Key']);
    if (retryKeys.length === 1) return new Response('', { status: 503 });
    return new Response(JSON.stringify({ id: 'email_456' }), { status: 200 });
  });
  assert.equal(retryKeys.length, 2);
  assert.equal(retryKeys[0], retryKeys[1]);

  // No retry on 401
  let calls401 = 0;
  await assert.rejects(
    deliverContactSubmission(submission, resendConfig, async () => {
      calls401 += 1;
      return new Response('', { status: 401 });
    }),
    (err) => err instanceof ContactDeliveryError && err.status === 401 && !err.timedOut,
  );
  assert.equal(calls401, 1);

  // No retry on 422
  let calls422 = 0;
  await assert.rejects(
    deliverContactSubmission(submission, resendConfig, async () => {
      calls422 += 1;
      return new Response('', { status: 422 });
    }),
    (err) => err instanceof ContactDeliveryError && err.status === 422 && !err.timedOut,
  );
  assert.equal(calls422, 1);

  // Timeout is flagged and not retried
  let callsTimeout = 0;
  await assert.rejects(
    deliverContactSubmission(submission, resendConfig, async () => {
      callsTimeout += 1;
      const err = new Error('timed out');
      err.name = 'TimeoutError';
      throw err;
    }),
    (err) => err instanceof ContactDeliveryError && err.timedOut === true,
  );
  assert.equal(callsTimeout, 1);

  // Webhook mode
  let hookBody;
  await deliverContactSubmission(
    submission,
    { mode: 'webhook', endpoint: 'https://example.com/hook', to: 'info@faynshteynjuridico.com' },
    async (url, init) => {
      assert.equal(url, 'https://example.com/hook');
      hookBody = JSON.parse(init.body);
      return new Response('', { status: 200 });
    },
  );
  assert.equal(hookBody.recipient, 'info@faynshteynjuridico.com');
  assert.equal(hookBody.email, 'ana@ejemplo.com');
});
