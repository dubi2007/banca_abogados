export const contactLimits = {
  name: 120,
  email: 254,
  phone: 32,
  message: 5000,
};

export const contactServices = ['corporate', 'tax', 'litigation', 'other'] as const;

export const defaultContactRecipient = 'info@faynshteynjuridico.com';

const whatsappMessageMaxLength = 1500;
const singleLineControlChars = /[\x00-\x1f\x7f]/;
const messageControlChars = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ContactService = (typeof contactServices)[number];
export type ContactLanguage = 'es' | 'en';

export type ContactSubmission = {
  name: string;
  email: string;
  phone: string;
  service: ContactService;
  message: string;
  language: ContactLanguage;
};

export type ContactDeliveryConfig =
  | { mode: 'resend'; resendKey: string; from: string; to: string }
  | { mode: 'webhook'; endpoint: string; to: string };

export const contactServiceLabels: Record<ContactLanguage, Record<ContactService, string>> = {
  es: {
    corporate: 'Derecho Corporativo',
    tax: 'Derecho Tributario',
    litigation: 'Litigios y Arbitraje',
    other: 'Otro',
  },
  en: {
    corporate: 'Corporate Law',
    tax: 'Tax Law',
    litigation: 'Litigation & Arbitration',
    other: 'Other',
  },
};

export class ContactDeliveryError extends Error {
  readonly status?: number;
  readonly timedOut: boolean;

  constructor(message: string, status?: number, timedOut = false) {
    super(message);
    this.status = status;
    this.timedOut = timedOut;
  }
}

export function buildWhatsAppHref(phone: string, message: string) {
  const number = phone.replace(/\D/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function parseSingleLine(value: unknown, maxLength: number) {
  if (typeof value !== 'string' || value.length > maxLength || singleLineControlChars.test(value)) {
    return undefined;
  }
  return value.trim() || undefined;
}

export function parseContactSubmission(fields: Record<string, unknown>): ContactSubmission | null {
  const name = parseSingleLine(fields.name, contactLimits.name);
  const email = parseSingleLine(fields.email, contactLimits.email);
  const service = contactServices.find((option) => option === fields.service);

  if (!name || !email || !emailPattern.test(email) || !service) {
    return null;
  }

  let phone = '';
  if (fields.phone !== undefined) {
    if (
      typeof fields.phone !== 'string' ||
      fields.phone.length > contactLimits.phone ||
      singleLineControlChars.test(fields.phone)
    ) {
      return null;
    }
    phone = fields.phone.trim();
  }

  if (typeof fields.message !== 'string' || fields.message.length > contactLimits.message) {
    return null;
  }
  const message = fields.message
    .replace(/\r\n?/g, '\n')
    .replace(messageControlChars, '')
    .trim();
  if (!message) {
    return null;
  }

  const language: ContactLanguage = fields.language === 'en' ? 'en' : 'es';
  return { name, email, phone, service, message, language };
}

export function formatContactWhatsAppMessage(
  submission: ContactSubmission,
  serviceLabel?: string,
): string {
  const isEn = submission.language === 'en';
  const label = serviceLabel?.trim() || contactServiceLabels[submission.language][submission.service];

  const lines = isEn
    ? [
        '*New Inquiry — Faynshteyn Abogados & Consultores*',
        '',
        `*Name:* ${submission.name}`,
        `*Email:* ${submission.email}`,
        ...(submission.phone ? [`*Phone:* ${submission.phone}`] : []),
        `*Area of Interest:* ${label}`,
        '',
        '*Message:*',
      ]
    : [
        '*Nueva consulta — Faynshteyn Abogados & Consultores*',
        '',
        `*Nombre:* ${submission.name}`,
        `*Correo:* ${submission.email}`,
        ...(submission.phone ? [`*Teléfono:* ${submission.phone}`] : []),
        `*Área de interés:* ${label}`,
        '',
        '*Mensaje:*',
      ];

  const header = `${lines.join('\n')}\n`;
  const suffix = isEn
    ? '…\n\n_(Full message sent by email)_'
    : '…\n\n_(Mensaje completo enviado al correo)_';

  if (header.length + submission.message.length <= whatsappMessageMaxLength) {
    return `${header}${submission.message}`;
  }

  const available = Math.max(0, whatsappMessageMaxLength - header.length - suffix.length);
  const clipped = submission.message.slice(0, available).trimEnd();
  return `${header}${clipped}${suffix}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatContactEmail(submission: ContactSubmission): {
  subject: string;
  text: string;
  html: string;
} {
  const isEn = submission.language === 'en';
  const label = contactServiceLabels[submission.language][submission.service];
  const phoneDisplay = submission.phone || (isEn ? 'Not provided' : 'No proporcionado');
  const languageLabel = isEn ? 'English' : 'Español';

  const rawSubject = isEn
    ? `New web inquiry — ${label} (${submission.name})`
    : `Nueva consulta web — ${label} (${submission.name})`;
  const subject = rawSubject.replace(/[\x00-\x1f\x7f]/g, ' ').trim();

  const text = (
    isEn
      ? [
          'New web inquiry — Faynshteyn Abogados & Consultores',
          '',
          `Name: ${submission.name}`,
          `Email: ${submission.email}`,
          `Phone: ${phoneDisplay}`,
          `Area of Interest: ${label}`,
          `Language: ${languageLabel}`,
          '',
          'Message:',
          submission.message,
        ]
      : [
          'Nueva consulta web — Faynshteyn Abogados & Consultores',
          '',
          `Nombre: ${submission.name}`,
          `Correo: ${submission.email}`,
          `Teléfono: ${phoneDisplay}`,
          `Área de interés: ${label}`,
          `Idioma: ${languageLabel}`,
          '',
          'Mensaje:',
          submission.message,
        ]
  ).join('\n');

  const rows: [string, string][] = isEn
    ? [
        ['Name', submission.name],
        ['Email', submission.email],
        ['Phone', phoneDisplay],
        ['Area of Interest', label],
        ['Language', languageLabel],
      ]
    : [
        ['Nombre', submission.name],
        ['Correo', submission.email],
        ['Teléfono', phoneDisplay],
        ['Área de interés', label],
        ['Idioma', languageLabel],
      ];

  const htmlRows = rows
    .map(
      ([rowLabel, value]) =>
        `<tr><th align="left" style="padding:8px 12px;border-bottom:1px solid #e7e1d5;color:#6f5a2c;font-size:13px;vertical-align:top;white-space:nowrap;">${escapeHtml(rowLabel)}</th><td style="padding:8px 12px;border-bottom:1px solid #e7e1d5;color:#181b1f;font-size:14px;">${escapeHtml(value)}</td></tr>`,
    )
    .join('');

  const heading = isEn
    ? 'New web inquiry — Faynshteyn Abogados & Consultores'
    : 'Nueva consulta web — Faynshteyn Abogados & Consultores';
  const messageHeading = isEn ? 'Message' : 'Mensaje';

  const html = [
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;color:#181b1f;background:#ffffff;border:1px solid #e7e1d5;border-radius:8px;overflow:hidden;">',
    `<div style="background:#181b1f;padding:18px 24px;border-bottom:3px solid #c5a35a;"><h1 style="margin:0;font-size:18px;font-weight:600;color:#ffffff;">${escapeHtml(heading)}</h1></div>`,
    '<div style="padding:20px 24px;">',
    `<table style="width:100%;border-collapse:collapse;margin-bottom:20px;">${htmlRows}</table>`,
    `<h2 style="margin:0 0 8px;font-size:14px;color:#6f5a2c;text-transform:uppercase;letter-spacing:0.04em;">${escapeHtml(messageHeading)}</h2>`,
    `<p style="margin:0;padding:14px;background:#f8f5ef;border-radius:6px;font-size:14px;line-height:1.6;white-space:pre-wrap;color:#181b1f;">${escapeHtml(submission.message)}</p>`,
    '</div></div>',
  ].join('');

  return { subject, text, html };
}

export function getContactDeliveryConfig(
  env: Record<string, string | undefined>,
): ContactDeliveryConfig | null {
  const to = env.CONTACT_RECIPIENT_EMAIL?.trim() || defaultContactRecipient;
  if (to.length > contactLimits.email || singleLineControlChars.test(to) || !emailPattern.test(to)) {
    return null;
  }

  const resendKey = env.RESEND_API_KEY?.trim();
  const from = env.CONTACT_FROM?.trim() || env.WEBMAIL_RECOVERY_FROM?.trim();
  if (resendKey && from && !singleLineControlChars.test(from)) {
    return { mode: 'resend', resendKey, from, to };
  }

  const rawEndpoint = env.CONTACT_FORM_ENDPOINT?.trim();
  if (rawEndpoint) {
    try {
      const url = new URL(rawEndpoint);
      if (url.protocol === 'https:' && !url.username && !url.password) {
        return { mode: 'webhook', endpoint: url.toString(), to };
      }
    } catch {
      return null;
    }
  }

  return null;
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && error.name === 'TimeoutError';
}

export async function deliverContactSubmission(
  submission: ContactSubmission,
  config: ContactDeliveryConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  if (config.mode === 'resend') {
    const { subject, text, html } = formatContactEmail(submission);
    const idempotencyKey = `contact/${globalThis.crypto.randomUUID()}`;
    const payload = JSON.stringify({
      from: config.from,
      to: [config.to],
      reply_to: submission.email,
      subject,
      text,
      html,
    });

    const sendOnce = async () => {
      let response: Response;
      try {
        response = await fetchImpl('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${config.resendKey}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Idempotency-Key': idempotencyKey,
          },
          body: payload,
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(8_000),
        });
      } catch (error) {
        if (isTimeoutError(error)) {
          throw new ContactDeliveryError('Contact delivery timed out', undefined, true);
        }
        throw new ContactDeliveryError('Contact delivery connection failed');
      }

      if (!response.ok) {
        throw new ContactDeliveryError('Contact email provider rejected request', response.status);
      }

      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new ContactDeliveryError('Contact email provider returned invalid JSON', response.status);
      }

      if (
        !body ||
        typeof body !== 'object' ||
        typeof (body as { id?: unknown }).id !== 'string' ||
        !(body as { id: string }).id.trim()
      ) {
        throw new ContactDeliveryError('Contact email provider did not accept message', response.status);
      }
    };

    try {
      await sendOnce();
    } catch (error) {
      if (
        error instanceof ContactDeliveryError &&
        !error.timedOut &&
        (error.status === undefined || (error.status >= 500 && error.status < 600))
      ) {
        await sendOnce();
        return;
      }
      throw error;
    }
    return;
  }

  let response: Response;
  try {
    response = await fetchImpl(config.endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...submission, recipient: config.to }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });
  } catch (error) {
    if (isTimeoutError(error)) {
      throw new ContactDeliveryError('Contact delivery timed out', undefined, true);
    }
    throw new ContactDeliveryError('Contact webhook connection failed');
  }

  if (!response.ok) {
    throw new ContactDeliveryError('Contact webhook rejected request', response.status);
  }
}
