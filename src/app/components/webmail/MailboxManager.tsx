'use client';

import { useEffect, useState } from 'react';
import { KeyRound, Lock, MailPlus, RefreshCw, ShieldCheck, Trash2, TriangleAlert } from 'lucide-react';

type Box = { email: string; enabled: boolean; deletable: boolean };
type Reply = { mailboxes?: Box[]; challenge?: string; error?: string; ok?: boolean; cleanupPending?: boolean };

async function request(action: string, fields: Record<string,string> = {}): Promise<Reply> {
  try {
    const response = await fetch('/api/webmail/admin', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({action, ...fields}), cache: 'no-store', redirect: 'error',
    });
    return await response.json();
  } catch {
    if (action === 'delete') return {error:'delete_unknown'};
    return {error: action === 'reset' || action === 'create' ? 'unknown' : 'unavailable'};
  }
}

export default function MailboxManager({en}: {en:boolean}) {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [target, setTarget] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [local, setLocal] = useState('');
  const domain = '@faynshteynjuridico.com';
  const address = creating ? local + domain : target;
  const [challenge, setChallenge] = useState('');
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const errors: Record<string,string> = {
    delete_unknown: en ? 'Deletion could not be confirmed. Refresh the list before taking further action.' : 'No se pudo confirmar la eliminación. Actualice la lista antes de continuar.',
    mismatch: en ? 'Type the full address exactly as shown.' : 'Escriba la dirección completa tal como aparece.',
    exists: en ? 'That address is already in use.' : 'Ya existe un buzón con esa dirección.',
    protected: en ? 'This name is reserved or invalid.' : 'El nombre está reservado o no es válido.',
    previous: en ? 'A previous recovery profile needs review.' : 'Esta dirección conserva un correo de recuperación anterior. Requiere revisión antes de reutilizarla.',
    quota: en ? 'The hosting limit prevents mailbox creation.' : 'El límite del hosting impide crear el buzón.',
    denied: en ? 'The hosting provider denied this operation.' : 'El hosting no autorizó esta operación.',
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
    setDeleting(false); setConfirmation('');
    setCreating(false); setLocal('');
    setMessage(''); setSuccess(false); setChallenge(''); setTarget('');
  }
  async function remove(code?: string) {
    if (!target || busy || confirmation !== target) return;
    setBusy(true); setMessage('');
    const r = await request(code ? 'delete' : 'delete-code',
      code ? {email:target, confirmation, challenge, code} : {email:target, confirmation});
    if (r.challenge) setChallenge(r.challenge);
    else if (r.ok) {
      setBoxes(prev => prev.filter(box => box.email !== target));
      clear();
      setSuccess(!r.cleanupPending);
      setMessage((en ? 'Mailbox deleted · ' : 'Buzón eliminado · ') + target +
        (r.cleanupPending ? (en ? '. Review recovery settings before reuse.' : '. Revise el perfil de recuperación antes de reutilizar la dirección.') : ''));
    } else {
      if (r.error === 'delete_unknown') {
        clear();
        setBoxes([]);
      } else if (r.error !== 'invalid') setChallenge('');
      fail(r);
    }
    setBusy(false);
  }
  async function load() {
    clear(); setBusy(true); setBoxes([]);
    const r = await request('list');
    if (r.mailboxes) setBoxes(r.mailboxes); else fail(r);
    setBusy(false);
  }
  useEffect(() => { void load(); }, []);
  async function send() {
    if (creating && boxes.some(box => box.email === address)) return setMessage(errors.exists);
    setBusy(true); setMessage(''); setChallenge('');
    const r = await request(creating ? 'create-code' : 'code', {email: address});
    if (r.challenge) setChallenge(r.challenge); else fail(r);
    setBusy(false);
  }
  const field = 'w-full rounded-lg border border-line bg-paper px-3 py-2 mt-1';
  return (
    <div className="mt-6 rounded-2xl border border-line bg-paper p-5 text-ink sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="mr-auto font-serif text-2xl">{creating ? (en ? 'New mailbox' : 'Nuevo correo') : (en ? 'Mailboxes' : 'Buzones')}
          {!creating && boxes.length > 0 && <span className="ml-2 font-sans text-sm text-ink-muted">({boxes.length})</span>}
        </h2>
        {!target && !creating && <>
        <button type="button" disabled={busy} onClick={load} className="inline-flex items-center gap-2 text-sm text-gold-dark">
          <RefreshCw size={15} className={busy ? 'animate-spin' : ''} />
          {busy ? (en ? 'Processing…' : 'Procesando…') : (en ? 'Refresh' : 'Actualizar')}
        </button>
        <button type="button" className="button-primary disabled:opacity-50" disabled={busy || !boxes.length}
          onClick={() => {clear(); setCreating(true);}}>
          <MailPlus size={17} aria-hidden />{en ? 'Create mailbox' : 'Crear correo'}
        </button>
        </>}
        {creating && <span className="rounded-full bg-parchment px-3 py-1 text-xs font-medium text-gold-dark">1 GB</span>}
      </div>
      {success && <p role="status" className="mt-4 break-words rounded-lg bg-green-50 p-3 text-sm font-medium text-green-900">{message}</p>}
      {!target && !creating ? <ul className="mt-4 divide-y divide-line">
        {boxes.map(box => <li key={box.email} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
          <span className="break-all">{box.email}</span>
          {box.enabled ? <div className="flex flex-wrap items-center gap-2"><button disabled={busy} className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 font-medium text-gold-dark hover:border-gold-dark"
            onClick={() => { clear(); setTarget(box.email); }}>
            <KeyRound size={15}/>{en ? 'Reset password' : 'Restablecer contraseña'}
          </button>
          {box.deletable && <button type="button" disabled={busy}
            aria-label={(en ? 'Delete ' : 'Eliminar ') + box.email}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-red-800 hover:bg-red-50"
            onClick={() => { clear(); setTarget(box.email); setDeleting(true); }}>
            <Trash2 size={16} aria-hidden/>{en ? 'Delete' : 'Eliminar'}
          </button>}
          </div> : <span className="inline-flex items-center gap-2 text-ink-muted"><Lock size={14}/>{en ? 'Protected' : 'Protegido'}</span>}
        </li>)}
      </ul> : deleting ? <div className="mt-5 grid gap-5 border-t border-line pt-5 text-sm">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-900">
          <h3 className="flex items-center gap-2 font-semibold"><TriangleAlert size={18} aria-hidden/>
            {en ? 'Permanently delete mailbox' : 'Eliminar buzón definitivamente'}</h3>
          <p className="my-2 break-all font-semibold">{target}</p>
          <p>{en ? 'All messages, folders and mailbox data will be lost. Save a backup first. This action cannot be undone.' :
            'Se perderán todos los mensajes, carpetas y datos del buzón. Guarde una copia antes de continuar. Esta acción no se puede deshacer.'}</p>
        </div>
        <label>{en ? 'Type the complete address to confirm' : 'Escriba la dirección completa para confirmar'}
          <input className={field} type="email" autoComplete="off" autoCapitalize="none" spellCheck={false}
            value={confirmation} readOnly={!!challenge || busy} onChange={e=>setConfirmation(e.target.value)}/>
        </label>
        {challenge ? <form className="grid gap-4" onSubmit={e=>{
          e.preventDefault();
          void remove(String(new FormData(e.currentTarget).get('code')));
        }}>
          <label>{en ? 'Deletion code · valid for 5 minutes' : 'Código de eliminación · válido por 5 minutos'}
            <input className={field} name="code" autoComplete="one-time-code" required inputMode="numeric" pattern="[0-9]{8}" maxLength={8}/>
          </label>
          <button disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-800 p-3 font-medium text-white hover:bg-red-900 disabled:opacity-50">
            <Trash2 size={16} aria-hidden/>{busy ? (en ? 'Checking…' : 'Verificando…') : (en ? 'Permanently delete' : 'Eliminar definitivamente')}
          </button>
        </form> : <button type="button" className="button-primary disabled:opacity-50" disabled={busy || confirmation !== target}
          onClick={()=>void remove()}>{en ? 'Send deletion code' : 'Enviar código de eliminación'}</button>}
        <div className="flex flex-wrap justify-between gap-3">
          <button className="text-link" disabled={busy} onClick={clear}>{en ? 'Cancel' : 'Cancelar'}</button>
          {challenge && <button className="text-link" disabled={busy} onClick={()=>void remove()}>{en ? 'Request new code' : 'Solicitar otro código'}</button>}
        </div>
      </div> : <div className="mt-5">
        {creating && !challenge ? <form className="grid gap-5 border-t border-line pt-5"
          onSubmit={e => { e.preventDefault(); void send(); }}>
          <div>
            <label htmlFor="mail-name" className="text-sm font-medium">{en ? 'Email address' : 'Dirección de correo'}</label>
            <div className="mt-2 flex flex-col overflow-hidden rounded-lg border border-line focus-within:border-gold-dark sm:flex-row">
              <input id="mail-name" className="min-w-0 flex-1 bg-white px-4 py-3 text-base" autoComplete="off"
                autoCapitalize="none" spellCheck={false} required disabled={busy} maxLength={64}
                placeholder={en ? 'first.last' : 'nombre.apellido'} aria-describedby="mail-help"
                value={local} onChange={e => {setLocal(e.target.value.toLowerCase().trim()); setMessage('');}}/>
              <span className="flex items-center bg-parchment px-4 py-3 text-sm text-ink-muted">{domain}</span>
            </div>
            <p id="mail-help" className="mt-2 text-xs leading-5 text-ink-muted">{en ? 'Enter only the name before @. Use letters, numbers, dots, hyphens or underscores.' : 'Escriba solo el nombre antes de la @. Use letras sin tildes, números, puntos o guiones.'}</p>
          </div>
          <div className="flex items-start gap-3 text-sm leading-6 text-ink-muted">
            <ShieldCheck className="mt-0.5 shrink-0 text-gold-dark" size={20} aria-hidden />
            <div className="min-w-0">{local && <strong className="block text-ink [overflow-wrap:anywhere]">{local}<wbr/>{domain}</strong>}
              {en ? 'We will send a code to your verified address. Set the password in the next step.' : 'Enviaremos un código al correo verificado de gaa. En el siguiente paso definirá la contraseña del nuevo buzón.'}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button className="button-primary disabled:opacity-50" disabled={busy || !local}>{busy ? (en ? 'Sending…' : 'Enviando…') : (en ? 'Send code' : 'Enviar código')}</button>
            <button type="button" className="text-link" disabled={busy} onClick={clear}>{en ? 'Cancel' : 'Cancelar'}</button>
          </div>
        </form> : <>
        <h3 className="font-semibold [overflow-wrap:anywhere]">{address.split('@')[0]}<wbr/>{domain}</h3>
        {creating ? <p className="my-3 text-sm text-ink-muted">{en ? 'Enter the code within 5 minutes and set a password for this mailbox.' : 'Ingrese el código en los próximos 5 minutos y elija una contraseña para este buzón.'}</p> :
        <p className="my-3 text-sm text-ink-muted">{en ? 'This will replace the mailbox password. The code goes to your fixed verification address and expires in 5 minutes.' :
          'Se reemplazará la contraseña de este buzón. El código llegará al correo alternativo fijado para gaa y vencerá en 5 minutos.'}</p>}
        {challenge && <form key={challenge} className="grid gap-4 text-sm" onSubmit={async e=>{
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          const password = String(fields.get('password'));
          if (password !== fields.get('confirm')) return setMessage(en ? 'Passwords do not match.' : 'Las contraseñas no coinciden.');
          setBusy(true); setMessage('');
          const r = await request(creating ? 'create' : 'reset',{email:address, challenge, password, code:String(fields.get('code'))});
          if (r.ok) {
            if (creating) setBoxes(prev => [{email:address, enabled:true, deletable:true}, ...prev]);
            clear(); setSuccess(true);
            setMessage(creating ? (en ? 'Mailbox created · ' : 'Correo creado correctamente · ') + address :
              (en ? 'Password successfully changed for ' : 'Contraseña cambiada correctamente para ') + target);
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
          <button className="button-primary justify-center disabled:opacity-50" disabled={busy}>{busy ? (en ? 'Processing…' : 'Procesando…') : creating ? (en ? 'Create mailbox' : 'Crear correo') : (en ? 'Change password' : 'Cambiar contraseña')}</button>
        </form>}
        <div className="mt-4 flex flex-wrap items-center gap-5 text-sm">
          <button type="button" className={challenge ? 'text-gold-dark' : 'button-primary'} disabled={busy} onClick={send}>
            {challenge ? (en ? 'Request another code' : 'Solicitar otro código') : (en ? 'Send verification code' : 'Enviar código de verificación')}
          </button>
          <button type="button" disabled={busy} onClick={clear}>{en ? 'Cancel' : 'Cancelar'}</button>
        </div>
        </>}
      </div>}
      {!success && message && <p role="alert" className="mt-4 break-words rounded-lg bg-red-50 p-3 text-sm text-red-900">{message}</p>}
    </div>
  );
}
