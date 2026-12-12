import type { Language } from '../../../utils/i18n';
import type { ImapFolder, ImapMessageDetail } from './types';

export function formatDate(raw: string, lang: Language): string {
  if (!raw) return '';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  const now = new Date();
  const sameDay =
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth() &&
    parsed.getDate() === now.getDate();

  return parsed.toLocaleString(lang === 'en' ? 'en-US' : 'es-PE', {
    ...(sameDay
      ? { hour: '2-digit', minute: '2-digit' }
      : {
          day: '2-digit',
          month: 'short',
          year: parsed.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
        }),
  });
}

export function formatFullDate(raw: string, lang: Language): string {
  if (!raw) return '';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString(lang === 'en' ? 'en-US' : 'es-PE', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function extractSenderName(from: string): { name: string; address: string } {
  if (!from) return { name: '(Desconocido)', address: '' };
  const match = from.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    const cleanName = match[1].replace(/^["']|["']$/g, '').trim();
    return { name: cleanName || match[2], address: match[2].trim() };
  }
  return { name: from.trim(), address: from.trim() };
}

export function extractEmailList(raw: string, excludeEmail?: string): string[] {
  if (!raw) return [];
  const lowerExclude = excludeEmail?.trim().toLowerCase();
  const parts = raw.split(',');
  const result: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const { address } = extractSenderName(part.trim());
    const clean = address.toLowerCase();
    if (!clean || !clean.includes('@')) continue;
    if (lowerExclude && clean === lowerExclude) continue;
    if (!seen.has(clean)) {
      seen.add(clean);
      result.push(address);
    }
  }
  return result;
}

const mailHtmlTags = new Set((
  'a abbr b blockquote br caption code dd div dl dt em h1 h2 h3 h4 h5 h6 hr i li ol p pre s small span strong sub sup table tbody td th thead tr u ul'
).split(' '));
const ignoredMailTags = new Set('script style template noscript iframe object embed head'.split(' '));

export function safeEmailLink(value: string): string | null {
  try {
    const url = new URL(value);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function sanitizeEmailHtml(html: string): string {
  if (typeof document === 'undefined') return escapeHtml(html);
  // Keep the source inert, and rebuild only known HTML elements. Never insert source nodes.
  const input = document.createElement('template');
  input.innerHTML = html;
  const output = document.createElement('div');
  const appendSafe = (node: Node, target: HTMLElement, depth: number) => {
    if (depth > 80) return;
    if (node.nodeType === 3) {
      target.append(document.createTextNode(node.textContent || ''));
      return;
    }
    if (node.nodeType !== 1) return;
    const source = node as Element;
    const tag = source.localName;
    if (source.namespaceURI !== 'http://www.w3.org/1999/xhtml' || ignoredMailTags.has(tag)) return;
    const element = mailHtmlTags.has(tag) ? document.createElement(tag) : target;
    if (element !== target) {
      if (tag === 'a') {
        const href = safeEmailLink(source.getAttribute('href') ?? '');
        if (href) {
          element.setAttribute('href', href);
          element.setAttribute('target', '_blank');
          element.setAttribute('rel', 'noopener noreferrer');
        }
      }
      if (tag === 'td' || tag === 'th') {
        for (const attr of ['colspan', 'rowspan']) {
          const value = source.getAttribute(attr);
          if (value && /^[1-9][0-9]?$/.test(value)) element.setAttribute(attr, value);
        }
      }
      target.append(element);
    }
    for (const child of source.childNodes) appendSafe(child, element, depth + 1);
  };
  for (const child of input.content.childNodes) appendSafe(child, output, 0);
  return output.innerHTML;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function htmlToPlainText(html: string): string {
  if (typeof window === 'undefined') return html.replace(/<[^>]+>/g, '');
  const tmp = document.createElement('template');
  tmp.innerHTML = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>|<\/div>|<\/li>/gi, '\n');
  return (tmp.content.textContent || '').trim();
}

export function getFolderLabel(folder: ImapFolder, english: boolean): string {
  if (folder.specialUse === 'inbox') return english ? 'Inbox' : 'Bandeja de entrada';
  if (folder.specialUse === 'sent') return english ? 'Sent' : 'Enviados';
  if (folder.specialUse === 'drafts') return english ? 'Drafts' : 'Borradores';
  if (folder.specialUse === 'junk') return 'Spam';
  if (folder.specialUse === 'trash') return english ? 'Trash' : 'Papelera';
  return folder.name;
}

export function getCorporateSignatureHtml(sessionEmail: string): string {
  return `
    <br/>
    <div style="margin-top: 18px; padding-top: 12px; border-top: 1px solid #cfaa65; font-family: Georgia, serif; color: #181b1f;">
      <strong style="font-size: 14px; letter-spacing: 0.06em;">FAYNSHTEYN ABOGADOS &amp; CONSULTORES</strong><br/>
      <span style="font-size: 12px; color: #75541f;">${escapeHtml(sessionEmail)}</span><br/>
      <span style="font-size: 12px; color: #4c4e51;">Calle Chinchón 886, San Isidro, Lima - Perú | +51 1 612 3000</span>
    </div>
  `;
}

export function buildQuotedHtml(
  detail: ImapMessageDetail,
  sessionEmail: string,
  lang: Language,
  isForward = false,
): string {
  const english = lang === 'en';
  const signature = getCorporateSignatureHtml(sessionEmail);
  const contentHtml = detail.html
    ? sanitizeEmailHtml(detail.html)
    : `<pre style="font-family: Georgia, serif; white-space: pre-wrap;">${escapeHtml(detail.text || '')}</pre>`;

  if (isForward) {
    return `
      <p><br/></p>
      ${signature}
      <br/>
      <div style="margin-top: 16px; padding: 12px 16px; border-left: 3px solid #cfaa65; background-color: #f5f4f1; font-size: 13px; color: #181b1f;">
        <strong>---------- ${english ? 'Forwarded message' : 'Mensaje reenviado'} ----------</strong><br/>
        <strong>${english ? 'From' : 'De'}:</strong> ${escapeHtml(detail.from)}<br/>
        <strong>${english ? 'Date' : 'Fecha'}:</strong> ${escapeHtml(formatFullDate(detail.date, lang))}<br/>
        <strong>${english ? 'Subject' : 'Asunto'}:</strong> ${escapeHtml(detail.subject)}<br/>
        <strong>${english ? 'To' : 'Para'}:</strong> ${escapeHtml(detail.to)}
        ${detail.cc ? `<br/><strong>CC:</strong> ${escapeHtml(detail.cc)}` : ''}
        <hr style="border: 0; border-top: 1px solid #dedbd4; margin: 10px 0;" />
        <div>${contentHtml}</div>
      </div>
    `;
  }

  return `
    <p><br/></p>
    ${signature}
    <br/>
    <blockquote style="margin: 14px 0 0 0; padding-left: 14px; border-left: 2px solid #cfaa65; color: #4c4e51;">
      <p style="font-size: 12px; margin-bottom: 8px;">
        ${english ? 'On' : 'El'} ${escapeHtml(formatFullDate(detail.date, lang))}, <strong>${escapeHtml(detail.from)}</strong> ${english ? 'wrote:' : 'escribió:'}
      </p>
      <div>${contentHtml}</div>
    </blockquote>
  `;
}

export function printEmailMessage(detail: ImapMessageDetail, lang: Language): void {
  const win = window.open('', '_blank', 'width=850,height=700');
  if (!win) return;
  const bodyHtml = detail.html
    ? sanitizeEmailHtml(detail.html)
    : `<pre style="font-family: Georgia, serif; white-space: pre-wrap;">${escapeHtml(detail.text)}</pre>`;
  win.document.write(`<!DOCTYPE html>
    <html>
      <head>
        <title>${escapeHtml(detail.subject)}</title>
        <style>
          body { font-family: Georgia, serif; color: #181b1f; padding: 32px; line-height: 1.6; }
          .header { border-bottom: 2px solid #cfaa65; padding-bottom: 16px; margin-bottom: 24px; }
          .firm { font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color: #75541f; }
          h1 { font-size: 22px; margin: 8px 0 12px; }
          .meta { font-size: 13px; color: #4c4e51; margin: 3px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="firm">Faynshteyn Abogados &amp; Consultores</div>
          <h1>${escapeHtml(detail.subject)}</h1>
          <div class="meta"><strong>De:</strong> ${escapeHtml(detail.from)}</div>
          <div class="meta"><strong>Para:</strong> ${escapeHtml(detail.to)}</div>
          ${detail.cc ? `<div class="meta"><strong>CC:</strong> ${escapeHtml(detail.cc)}</div>` : ''}
          <div class="meta"><strong>Fecha:</strong> ${escapeHtml(formatFullDate(detail.date, lang))}</div>
        </div>
        <div>${bodyHtml}</div>
      </body>
    </html>`);
  win.document.close();
  win.focus();
  win.print();
}
