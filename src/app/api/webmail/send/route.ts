import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { decryptWebmailSession, saveImapDraft, sendSmtpEmail, WEBMAIL_COOKIE } from '../../../../utils/webmail';
import { isSameSiteJson, parseWebmailOutgoing, readBoundedJson } from '../../../../utils/webmailInput';

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const creds = decryptWebmailSession(cookieStore.get(WEBMAIL_COOKIE)?.value);
  if (!creds) {
    return NextResponse.json({ error: 'Sesión expirada.' }, { status: 401 });
  }
  if (!isSameSiteJson(request)) {
    return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 });
  }
  const { data, status } = await readBoundedJson(request);
  if (!data) {
    return NextResponse.json({
      error: status === 413 ? 'El mensaje excede el tamaño permitido.' : 'Solicitud no válida.',
    }, { status });
  }
  const outgoing = parseWebmailOutgoing(data);
  if (!outgoing) {
    return NextResponse.json({
      error: 'Revise los destinatarios, el contenido y los adjuntos (hasta 12 archivos y 3 MB en total).',
    }, { status: 400 });
  }

  const { isDraft, payload } = outgoing;
  try {
    if (isDraft) {
      await saveImapDraft(creds, payload);
      return NextResponse.json({ ok: true, draft: true });
    }
    const { sentCopySaved } = await sendSmtpEmail(creds, payload);
    return NextResponse.json({ ok: true, sentCopySaved });
  } catch {
    const error = isDraft
      ? 'No se pudo guardar el borrador.'
      : 'No se pudo confirmar el envío. Revise el destinatario y el estado del mensaje antes de reenviarlo.';
    return NextResponse.json({ error }, { status: 502 });
  }
}
