'use client';

import { useEffect, useState } from 'react';
import { KeyRound, Lock, RefreshCw } from 'lucide-react';

type Box = { email: string; enabled: boolean };
type Reply = { mailboxes?: Box[]; challenge?: string; error?: string; ok?: boolean };

async function request(action: string, fields: Record<string,string> = {}): Promise<Reply> {
  try {
    const response = await fetch('/api/webmail/admin', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({action, ...fields}), cache: 'no-store', redirect: 'error',
    });
    return await response.json();
  } catch {
    return {error: action === 'reset' ? 'unknown' : 'unavailable'};
  }
}

export default function MailboxManager({en}: {en:boolean}) {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [target, setTarget] = useState('');
  const [challenge, setChallenge] = useState('');
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const errors: Record<string,string> = {
    unconfigured: en ? 'The fixed verification email is unavailable. Contact the administrator.' : 'El correo de verificación fijado no está disponible. Contacte al administrador.',
    invalid: en ? 'Invalid or expired code. Check the code or request a new one.' : 'Código incorrecto o vencido. Revíselo o solicite otro.',
    policy: en ? 'Use a stronger password and a new code.' : 'Solicite otro código y elija una contraseña más segura.',
    rejected: en ? 'The server rejected the change.' : 'El servidor rechazó el cambio.',
    throttled: en ? 'Too many requests. Wait before trying again.' : 'Se alcanzó el límite de solicitudes. Espere antes de volver a intentar.',
    unauthorized: en ? 'Please sign in again.' : 'Vuelva a iniciar sesión.',
    busy: en ? 'Another change is in progress. Wait a minute.' : 'Hay otro cambio en curso. Espere un minuto.',
    unknown: en ? 'Change unconfirmed. Check access before retrying.' : 'No se pudo confirmar el cambio. Verifique el acceso antes de repetirlo.',
    unavailable: en ? 'Could not complete the request. Refresh or sign in again.' : 'No se pudo completar la solicitud. Actualice la lista o vuelva a iniciar sesión.',
  };
  const fail = (r:Reply) => setMessage(errors[r.error || ''] || errors.unavailable);
  function clear() {
    setMessage(''); setSuccess(false); setChallenge(''); setTarget('');
  }
  async function load() {
    clear(); setBusy(true); setBoxes([]);
    const r = await request('list');
    if (r.mailboxes) setBoxes(r.mailboxes); else fail(r);
    setBusy(false);
  }
  useEffect(() => { void load(); }, []);
  async function send() {
    setBusy(true); setMessage(''); setChallenge('');
    const r = await request('code', {email: target});
    if (r.challenge) setChallenge(r.challenge); else fail(r);
    setBusy(false);
  }
  const field = 'w-full rounded-lg border border-line bg-paper px-3 py-2 mt-1';
  return (
    <div className="mt-6 rounded-2xl border border-line bg-paper p-5 text-ink sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl">{en ? 'Mailboxes' : 'Buzones'} {boxes.length || ''}</h2>
        <button type="button" disabled={busy} onClick={load} className="inline-flex items-center gap-2 text-sm text-gold-dark">
          <RefreshCw size={15} className={busy ? 'animate-spin' : ''} />
          {busy ? (en ? 'Processing…' : 'Procesando…') : (en ? 'Refresh' : 'Actualizar')}
        </button>
      </div>
      {success && <p role="status" className="mt-4 break-words rounded-lg bg-green-50 p-3 text-sm font-medium text-green-900">{message}</p>}
      {!target ? <ul className="mt-4 divide-y divide-line">
        {boxes.map(box => <li key={box.email} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
          <span className="break-all">{box.email}</span>
          {box.enabled ? <button disabled={busy} className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 font-medium text-gold-dark hover:border-gold-dark"
            onClick={() => { clear(); setTarget(box.email); }}>
            <KeyRound size={15}/>{en ? 'Reset password' : 'Restablecer contraseña'}
          </button> : <span className="inline-flex items-center gap-2 text-ink-muted"><Lock size={14}/>{en ? 'Protected' : 'Protegido'}</span>}
        </li>)}
      </ul> : <div className="mt-5">
        <h3 className="break-all font-semibold">{target}</h3>
        <p className="my-3 text-sm text-ink-muted">{en ? 'This will replace the mailbox password. The code goes to your fixed verification address and expires in 5 minutes.' :
          'Se reemplazará la contraseña de este buzón. El código llegará al correo alternativo fijado para gaa y vencerá en 5 minutos.'}</p>
        {challenge && <form key={challenge} className="grid gap-4 text-sm" onSubmit={async e=>{
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          const password = String(fields.get('password'));
          if (password !== fields.get('confirm')) return setMessage(en ? 'Passwords do not match.' : 'Las contraseñas no coinciden.');
          setBusy(true); setMessage('');
          const r = await request('reset',{email:target, challenge, password, code:String(fields.get('code'))});
          if (r.ok) {
            clear(); setSuccess(true);
            setMessage((en ? 'Password successfully changed for ' : 'Contraseña cambiada correctamente para ') + target);
          } else {
            if (r.error !== 'invalid') setChallenge('');
            fail(r);
          }
          setBusy(false);
        }}>
          <label>{en ? 'Verification code' : 'Código de verificación'}<input className={field} name="code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{8}" maxLength={8}/></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>{en ? 'New password (12–128 characters)' : 'Nueva contraseña (12–128 caracteres)'}<input className={field} name="password" required type="password" autoComplete="new-password" minLength={12} maxLength={128}/></label>
            <label>{en ? 'Confirm password' : 'Confirmar contraseña'}<input className={field} name="confirm" required type="password" autoComplete="new-password" minLength={12} maxLength={128}/></label>
          </div>
          <button className="button-primary justify-center" disabled={busy}>{en ? 'Change password' : 'Cambiar contraseña'}</button>
        </form>}
        <div className="mt-4 flex flex-wrap items-center gap-5 text-sm">
          <button type="button" className={challenge ? 'text-gold-dark' : 'button-primary'} disabled={busy} onClick={send}>
            {challenge ? (en ? 'Request another code' : 'Solicitar otro código') : (en ? 'Send verification code' : 'Enviar código de verificación')}
          </button>
          <button type="button" disabled={busy} onClick={clear}>{en ? 'Cancel' : 'Cancelar'}</button>
        </div>
      </div>}
      {!success && message && <p role="alert" className="mt-4 break-words rounded-lg bg-red-50 p-3 text-sm text-red-900">{message}</p>}
    </div>
  );
}
