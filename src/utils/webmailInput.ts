export const WEBMAIL_MAX_ATTACHMENTS = 12;
export const WEBMAIL_MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;
const MAX_JSON_BYTES = 4_400_000;
const headerControls = /[\x00-\x1f\x7f]/;
const mailboxPattern = /^[a-z0-9!#$%&'*+/=?^`{|}~_-]+(?:\.[a-z0-9!#$%&'*+/=?^`{|}~_-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

export function parseRecipientList(input: string): string[] | null {
  if (headerControls.test(input) || input.length > 4096) return null;
  if (!input.trim()) return [];
  const pieces = input.split(/[,;]/);
  if (pieces.length > 50) return null;
  const addresses = [];
  for (const piece of pieces) {
    const entry = piece.trim();
    const address = (entry.match(/^[^<>]*<([^<>]+)>$/)?.[1] ?? entry).trim();
    if (address.length > 254 || address.split('@')[0].length > 64 || !mailboxPattern.test(address)) return null;
    addresses.push(address);
  }
  return addresses;
}

export function parseWebmailUid(value: unknown): number | null {
  const uid = typeof value === 'string' && /^[0-9]+$/.test(value) ? Number(value) : value;
  return typeof uid === 'number' && Number.isInteger(uid) && uid > 0 && uid <= 0xffffffff ? uid : null;
}

export function isWebmailFolder(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 512 && !headerControls.test(value);
}

export function isSameSiteJson(request: Request) {
  const site = request.headers.get('sec-fetch-site');
  return (!site || site === 'same-origin' || site === 'none') &&
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() === 'application/json';
}

export async function readBoundedJson(request: Request, limit = MAX_JSON_BYTES) {
  if (!request.body) return { status: 400, data: null } as const;
  if (Number(request.headers.get('content-length')) > limit) {
    return { status: 413, data: null } as const;
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        void reader.cancel().catch(() => {});
        return { status: 413, data: null } as const;
      }
      chunks.push(value);
    }
    const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return { status: 200, data: data as Record<string, unknown> } as const;
    }
  } catch {
    // Invalid body or disconnected client.
  } finally {
    reader.releaseLock();
  }
  return { status: 400, data: null } as const;
}

export function parseWebmailOutgoing(body: Record<string, unknown>) {
  const fields = ['to', 'cc', 'bcc', 'subject', 'body', 'htmlBody', 'inReplyTo'] as const;
  for (const field of fields) {
    if (body[field] !== undefined && typeof body[field] !== 'string') return null;
  }
  if (body.isDraft !== undefined && typeof body.isDraft !== 'boolean') return null;
  const to = parseRecipientList((body.to ?? '') as string);
  const cc = parseRecipientList((body.cc ?? '') as string);
  const bcc = parseRecipientList((body.bcc ?? '') as string);
  if (!to || !cc || !bcc || to.length + cc.length + bcc.length > 50) return null;

  const isDraft = body.isDraft === true;
  const subject = ((body.subject ?? '') as string).trim() || '(Sin asunto)';
  const textBody = (body.body ?? '') as string;
  const htmlBody = body.htmlBody as string | undefined;
  const inReplyTo = body.inReplyTo as string | undefined;
  if (subject.length > 250 || headerControls.test(subject) ||
      textBody.length > 100_000 || (htmlBody?.length ?? 0) > 150_000 ||
      (inReplyTo && !/^<[^<>\s@]+@[^<>\s@]+>$/.test(inReplyTo)) ||
      (inReplyTo?.length ?? 0) > 512) return null;

  const rawAttachments = body.attachments === undefined ? [] : body.attachments;
  if (!Array.isArray(rawAttachments) || rawAttachments.length > WEBMAIL_MAX_ATTACHMENTS) return null;
  const attachments: { filename: string; contentType: string; contentBase64: string }[] = [];
  let size = 0;
  for (const item of rawAttachments) {
    if (!item || typeof item !== 'object' || typeof item.filename !== 'string' ||
        !item.filename.trim() || item.filename.length > 200 || headerControls.test(item.filename) ||
        typeof item.contentBase64 !== 'string') return null;
    const base64: string = item.contentBase64;
    if (base64.length % 4 !== 0 || /[^a-z0-9+/=]/i.test(base64) ||
        base64.slice(0, -2).includes('=') || (base64.includes('=') && !/[^=]={1,2}$/.test(base64))) return null;
    size += Buffer.from(base64, 'base64').byteLength;
    if (size > WEBMAIL_MAX_ATTACHMENT_BYTES) return null;
    const contentType = typeof item.contentType === 'string' && /^[\w.+-]{1,80}\/[\w.+-]{1,80}$/.test(item.contentType)
      ? item.contentType
      : 'application/octet-stream';
    attachments.push({ filename: item.filename, contentType, contentBase64: base64 });
  }
  if (!isDraft && ((!to.length && !cc.length && !bcc.length) ||
      (!textBody.trim() && !htmlBody?.trim() && !attachments.length))) return null;
  return {
    isDraft,
    payload: { to: to.join(', '), cc: cc.join(', '), bcc: bcc.join(', '), subject, body: textBody,
      htmlBody, inReplyTo, attachments },
  };
}

export function isMailboxRevision(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9]{1,10}(\.[0-9]{1,10}){3}$/.test(value);
}
