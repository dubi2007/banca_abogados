import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  decryptWebmailSession,
  deleteImapMessage,
  fetchImapMailboxState,
  fetchImapMessageDetail,
  moveImapMessage,
  updateImapMessageFlagged,
  updateImapMessageSeen,
  WEBMAIL_COOKIE,
} from '../../../../utils/webmail';

import { isMailboxRevision, isSameSiteJson, isWebmailFolder, parseWebmailUid, readBoundedJson } from '../../../../utils/webmailInput';

async function getSessionCreds() {
  const cookieStore = await cookies();
  return decryptWebmailSession(cookieStore.get(WEBMAIL_COOKIE)?.value);
}

export async function GET(request: Request) {
  const creds = await getSessionCreds();
  if (!creds) {
    return NextResponse.json({ error: 'Sesión expirada.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const folder = searchParams.get('folder') || 'INBOX';
  const uidParam = searchParams.get('uid');

  if (!isWebmailFolder(folder)) return NextResponse.json({ error: 'Carpeta inválida.' }, { status: 400 });

  try {
    if (uidParam !== null) {
      const uid = parseWebmailUid(uidParam);
      if (!uid) {
        return NextResponse.json({ error: 'UID inválido.' }, { status: 400 });
      }
      const { message, thread } = await fetchImapMessageDetail(creds, folder, uid);
      return NextResponse.json({ message, thread });
    }

    const revision = searchParams.get('revision');
    const state = await fetchImapMailboxState(creds, folder, 50, false, isMailboxRevision(revision) ? revision : undefined);
    return NextResponse.json(state, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    const message = 'Error consultando servidor IMAP';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function PATCH(request: Request) {
  const creds = await getSessionCreds();
  if (!creds) {
    return NextResponse.json({ error: 'Sesión expirada.' }, { status: 401 });
  }

  if (!isSameSiteJson(request)) return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 });
  const { data: body, status } = await readBoundedJson(request, 8192);
  if (!body) return NextResponse.json({ error: 'Solicitud no válida.' }, { status });
  const folder = body.folder === undefined ? 'INBOX' : body.folder;
  if (!isWebmailFolder(folder)) return NextResponse.json({ error: 'Carpeta inválida.' }, { status: 400 });
  const uid = parseWebmailUid(body.uid);

  if (!uid) {
    return NextResponse.json({ error: 'UID inválido.' }, { status: 400 });
  }

  try {
    if (body.targetFolder !== undefined) {
      if (!isWebmailFolder(body.targetFolder)) return NextResponse.json({ error: 'Carpeta de destino inválida.' }, { status: 400 });
      await moveImapMessage(creds, folder, body.targetFolder, uid);
      return NextResponse.json({ ok: true });
    }
    if (typeof body?.flagged === 'boolean') {
      await updateImapMessageFlagged(creds, folder, uid, body.flagged);
      return NextResponse.json({ ok: true });
    }
    if (typeof body.seen !== 'boolean') return NextResponse.json({ error: 'Acción inválida.' }, { status: 400 });
    await updateImapMessageSeen(creds, folder, uid, body.seen);
    return NextResponse.json({ ok: true });
  } catch {
    const message = 'Error actualizando estado del mensaje';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function DELETE(request: Request) {
  const creds = await getSessionCreds();
  if (!creds) {
    return NextResponse.json({ error: 'Sesión expirada.' }, { status: 401 });
  }

  if (!isSameSiteJson(request)) return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 });
  const { data: body, status } = await readBoundedJson(request, 8192);
  if (!body) return NextResponse.json({ error: 'Solicitud no válida.' }, { status });
  const folder = body.folder === undefined ? 'INBOX' : body.folder;
  if (!isWebmailFolder(folder)) return NextResponse.json({ error: 'Carpeta inválida.' }, { status: 400 });
  const uid = parseWebmailUid(body.uid);

  if (!uid) {
    return NextResponse.json({ error: 'UID inválido.' }, { status: 400 });
  }

  try {
    await deleteImapMessage(creds, folder, uid);
    return NextResponse.json({ ok: true });
  } catch {
    const message = 'Error eliminando el mensaje';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
