'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Archive, ArrowRight, Check, ChevronDown, CirclePause, Clock3, FileSpreadsheet, Forward, Inbox, KeyRound, Lock, MailPlus, RefreshCw, Search, Send, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import type { Box } from './MailboxManager';

const domain='faynshteynjuridico.com';
type Row={email:string;used?:number|null;quota?:number|null;paused?:boolean|null;utc?:string;to?:string;action?:string;result?:string;detail?:string;score?:number|null};
type Reply={rows?:Row[];error?:string;challenge?:string;ok?:boolean};
type Props={en:boolean;boxes:Box[];busy:boolean;message:string;success:boolean;reload:()=>Promise<void>;create:()=>void;select:(email:string,remove:boolean)=>void};
const field='block mt-2 w-full min-w-0 rounded-lg border border-line bg-white px-3 py-2.5 text-base text-ink disabled:bg-parchment';
const button='inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium hover:border-gold-dark disabled:opacity-50';
const tools={
  suspend:['Suspender acceso','Suspend login'],resume:['Reactivar acceso','Resume login'],quota:['Cambiar cuota','Change quota'],
  forward:['Añadir reenvío','Add forwarder'],unforward:['Quitar reenvío','Remove forwarder'],group:['Crear lista','Create list'],
  away:['Programar vacaciones','Schedule vacation'],back:['Desactivar respuesta','Disable reply'],
  spam:['Umbral de spam','Spam threshold'],import:['Importar Excel','Import Excel'],
};
type Tool=keyof typeof tools;
type Plan={tool:Tool;email:string;value:string};
type View='usage'|'history'|'routes'|'delivery'|'spam';
const esLabel:Record<string,string>={
  success:'Entregado',failure:'Fallido',defer:'Aplazado',inprogress:'En curso',denied:'Denegado',attempt:'Intento',
  changed:'Contraseña cambiada',applied:'Aplicado',created:'Creado',deleted:'Eliminado',unknown:'Sin confirmar',
  reset:'Cambiar contraseña',delete:'Eliminar',create:'Crear',protected:'Protegido',rejected:'Rechazado',
  throttled:'Límite alcanzado',invalid:'No válido',previous:'Recuperación anterior',busy:'En curso',policy:'Clave rechazada',
};
const tabs=[['usage',Inbox,'Buzones','Mailboxes'],['routes',Forward,'Reenvíos y listas','Forwarding & lists'],['delivery',Send,'Entregas','Delivery'],['history',Clock3,'Historial','History'],['spam',ShieldCheck,'Spam','Spam']] as const;
const bytes=(v:number|null|undefined)=>v==null?'—':v>=1073741824?(v/1073741824).toFixed(1)+' GB':v<1048576?Math.ceil(v/1024)+' KB':Math.ceil(v/1048576)+' MB';
async function call(action:string,data:object):Promise<Reply>{
  try {
    const res=await fetch('/api/webmail/admin',{method:'POST',cache:'no-store',redirect:'error',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
    return await res.json();
  } catch {return {error:'unknown'};}
}

export default function MailDashboard({en,boxes,busy,message,success,reload,create,select}:Props){
  const t=(es:string,eng:string)=>en?eng:es;
  const [view,setView]=useState<View>('usage');
  const [query,search]=useState('');
  const [expanded,expand]=useState('');
  const [rows,setRows]=useState<Row[]>([]);
  const [loading,wait]=useState(true);
  const [issue,setIssue]=useState(false);
  const [version,bump]=useState(0);
  const [plan,edit]=useState<Plan|null>(null);
  const [notice,notify]=useState('');
  const [report,setReport]=useState<Row[]>([]);
  useEffect(()=>{
    let active=true;
    setRows([]);wait(true);setIssue(false);
    void call('view',{tool:view}).then(r=>{
      if (!active) return;
      setRows(r.rows||[]);setIssue(!r.rows);wait(false);
    });
    return ()=>{active=false;};
  },[view,version]);
  const title=(tool:Tool)=>tools[tool][en?1:0];
  const open=(tool:Tool,email=domain,value='')=>{notify('');setReport([]);edit({tool,email,value});};
  const refresh=()=>{expand('');bump(x=>x+1);void reload();};
  const usage=view==='usage'?rows:[];
  const paused=usage.filter(r=>r.paused).length;
  const used=usage.length && usage.every(r=>r.used!=null)?usage.reduce((n,r)=>n+(r.used||0),0):null;
  const matches=(s:string)=>s.toLowerCase().includes(query.trim().toLowerCase());
  const filtered=boxes.filter(b=>matches(b.email));
  const records=rows.filter(r=>matches([r.email,r.to,r.action,r.result,r.detail].join(' ')));
  const count=(view==='usage'?filtered:records).length;
  const label=(key='')=>en?key:esLabel[key]||tools[key as Tool]?.[0]||key;
  const stats=[
    [Inbox,t('Buzones','Mailboxes'),boxes.length||'—'],
    [Archive,t('Espacio utilizado','Storage used'),bytes(used)],
    [CirclePause,t('Suspendidos','Suspended'),usage.length && usage.every(r=>r.paused!=null)?paused:'—'],
    [Lock,t('Protegidos','Protected'),boxes.length?boxes.filter(b=>!b.enabled).length:'—'],
  ] as const;
  return <div className="mt-6 text-sm text-ink">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-ink-muted">{domain}</span>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={busy||loading} aria-label={t('Actualizar','Refresh')} onClick={()=>{notify('');setReport([]);refresh();}}><RefreshCw size={16} className={busy||loading?'animate-spin':''}/></button>
        <button className={button} disabled={busy||!boxes.length} onClick={()=>open('import')}><FileSpreadsheet size={16}/>{title('import')}</button>
        <button className="button-primary" disabled={busy||!boxes.length} onClick={create}><MailPlus size={17}/>{t('Crear correo','Create mailbox')}</button>
      </div>
    </div>
    {view==='usage' && <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/15 text-white sm:grid-cols-4">
      {stats.map(([Icon,label,value])=><div key={label} className="bg-ink p-4 sm:p-6">
        <span className="flex items-center gap-2 text-xs text-white/80"><Icon size={16} className="shrink-0 text-gold"/>{label}</span>
        <div className="mt-3 text-2xl font-medium tabular-nums">{value}</div>
      </div>)}
    </div>}
    <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-paper">
      <nav aria-label={t('Administración','Administration')} className="flex flex-wrap border-b border-line px-3 sm:gap-3">
        {tabs.map(([key,Icon,es,eng])=><button key={key} aria-pressed={view===key} onClick={()=>{setView(key);search('');expand('');}}
          className={'inline-flex min-h-12 items-center gap-2 border-b-2 px-2 text-xs sm:text-sm '+(view===key?'border-gold-dark font-semibold text-gold-dark':'border-transparent text-ink-muted hover:text-ink')}>
          <Icon size={16}/>{t(es,eng)}</button>)}
      </nav>
      {(notice||message) && <div role="status" className={'m-4 rounded-lg p-3 '+(notice||success?'bg-emerald-50 text-emerald-900':'bg-red-50 text-red-900')}>{notice||message}</div>}
      {report.map(r=><p className="mx-5 my-2 break-all" key={r.email}>{r.email} · {r.result==='created'?t('Creado','Created'):t('Revisar','Review')+' ('+r.result+')'}</p>)}
      {view!=='spam' && <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
        <label className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-line px-3 text-ink-muted sm:max-w-sm">
          <Search size={16}/><input type="search" aria-label={t('Buscar','Search')} className="w-full min-w-0 bg-transparent py-2" placeholder={t('Buscar en esta sección','Search this section')} value={query} onChange={e=>search(e.target.value)}/>
        </label>
        {view==='routes'?<button className={button} onClick={()=>open('group')}><Users size={16}/>{title('group')}</button>:
          <span className="text-xs text-ink-muted">{loading?t('Consultando…','Loading…'):count+(count===1?t(' registro',' entry'):t(' registros',' entries'))}</span>}
      </div>}
      {issue && <p role="alert" className="m-4 rounded-lg bg-amber-50 p-3 text-amber-900">{t('El hosting no devolvió estos datos. Pruebe Actualizar o consulte cPanel.','Data unavailable. Refresh or check cPanel.')}</p>}
      {view==='usage' && filtered.map(box=>{
        const row=usage.find(r=>r.email===box.email);
        const ratio=row?.quota && row.used!=null?Math.min(100,100*row.used/row.quota):null;
        const active=expanded===box.email;
        return <div key={box.email} className="border-t border-line">
          <button className="grid w-full grid-cols-[1fr_auto] items-center gap-3 p-4 text-left hover:bg-parchment/60 sm:grid-cols-[minmax(0,2fr)_1fr_8rem_auto] sm:px-6" aria-expanded={active} onClick={()=>expand(active?'':box.email)}>
            <span className="flex min-w-0 items-center gap-3"><span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-parchment font-serif text-lg uppercase text-gold-dark sm:flex">{box.email.slice(0,2)}</span>
              <span className="min-w-0 break-all font-medium">{box.email}{!box.enabled && <Lock size={13} className="ml-2 inline text-gold-dark"/>}</span></span>
            <span className="row-start-2 text-xs text-ink-muted sm:row-auto">{bytes(row?.used)} / {row?.quota===0?t('Sin límite','Unlimited'):bytes(row?.quota)}
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-parchment">{ratio!=null&&<span className={'block h-full rounded-full '+(ratio>85?'bg-orange-600':'bg-gold')} style={{width:ratio+'%'}}/>}</span>
            </span>
            <span className={'row-start-2 justify-self-end rounded-full px-3 py-1 text-xs sm:row-auto '+(row?.paused==null?'bg-parchment':row.paused?'bg-amber-50 text-amber-900':'bg-emerald-50 text-emerald-900')}>
              {row?.paused==null?'—':row.paused?t('Suspendido','Paused'):t('Activo','Active')}</span>
            <ChevronDown size={18} className={'col-start-2 row-start-1 justify-self-end sm:col-auto sm:row-auto '+(active?'rotate-180':'')}/>
          </button>
          {active && <div className="flex flex-wrap gap-2 bg-parchment/60 px-4 py-4 sm:px-6">
            {!box.enabled?t('Buzón protegido','Protected mailbox'):<>
              <button className={button} onClick={()=>select(box.email,false)}><KeyRound size={15}/>{t('Restablecer contraseña','Reset password')}</button>
              {box.deletable && <>
                {(['suspend','resume','quota','forward','away','back'] as Tool[]).filter(k=>!(k==='resume'&&row?.paused===false||k==='suspend'&&row?.paused===true)).map(k=>
                  <button key={k} className={button} onClick={()=>open(k,box.email,k==='quota'&&row?.quota?String(Math.ceil(row.quota/1048576)):'')}>{title(k)}</button>)}
                <button className="inline-flex min-h-11 items-center gap-2 px-3 text-red-800" onClick={()=>select(box.email,true)}><Trash2 size={15}/>{t('Eliminar','Delete')}</button>
              </>}
            </>}
          </div>}
        </div>;
      })}
      {view==='spam'?<div className="p-6">
        <h2 className="font-serif text-2xl">SpamAssassin</h2>
        <p className="my-4 max-w-xl leading-6">{t('Umbral de clasificación para todo el dominio. Un valor menor marca más mensajes como spam. Compruebe que el filtro esté activo en cPanel.','Domain-wide threshold. Lower values flag more mail. Confirm the filter is enabled in cPanel.')}</p>
        <p className="mb-4">{rows[0]?.score!=null ? t('Umbral actual','Current threshold')+' · '+rows[0].score :
          loading?t('Consultando…','Loading…'):t('La API no indica un umbral personalizado. El valor de referencia es 5. Consulte el valor efectivo en cPanel.','No custom score reported. The reference value is 5. Check cPanel for the effective score.')}</p>
        <button className={button} onClick={()=>open('spam',domain,String(rows[0]?.score||5))}>{title('spam')}</button>
      </div>:view!=='usage' && records.map((row,i)=><div className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-4 sm:px-6" key={i}>
        <div className="min-w-0 break-words">
          <p className="text-xs text-ink-muted">{row.utc && new Date(row.utc).toLocaleString(en?'en-US':'es-PE')} {label(row.action?.replace('admin-',''))}</p>
          <p className="my-1 break-all">{row.email||domain}{row.to && <> <ArrowRight size={14} className="inline"/> {row.to}</>}</p>
          {row.detail&&<p className="text-xs text-ink-muted">{row.detail}</p>}
        </div>
        {view==='routes'?row.to?<button className={button} onClick={()=>open('unforward',row.email,row.to)}>{title('unforward')}</button>:t('Destino externo','External destination'):
          <span className={'rounded-lg px-3 py-1 text-xs '+(row.result==='failure'?'bg-red-50 text-red-900':row.result==='success'?'bg-emerald-50 text-emerald-900':'bg-parchment')}>{label(row.result)}</span>}
      </div>)}
      {view!=='spam'&&!loading&&!issue&&!(view==='usage'?filtered:records).length&&<p className="p-6 text-center text-ink-muted">{t('No hay registros para mostrar.','No matching records.')}</p>}
    </div>
    {plan && <Settings initial={plan} en={en} boxes={boxes} title={title(plan.tool)} close={()=>edit(null)} done={r=>{
      edit(null);notify(r.rows?t('Importación procesada. Revise cada resultado.','Import processed. Check each result.'):t('Cambio aplicado','Change applied')+' · '+title(plan.tool));
      setReport(r.rows||[]);refresh();
    }}/>}
  </div>;
}

function Settings({initial,en,boxes,title,close,done}:{initial:Plan;en:boolean;boxes:Box[];title:string;close:()=>void;done:(r:Reply)=>void}){
  const t=(es:string,eng:string)=>en?eng:es;
  const {tool}=initial;
  const [value,set]=useState(initial.value);
  const [local,name]=useState('');
  const [locked,lock]=useState<Plan|null>(null);
  const [challenge,code]=useState('');
  const [busy,wait]=useState(false);
  const [error,show]=useState('');
  const email=tool==='group'?local+'@'+domain:initial.email;
  const members=value?value.split(','):[];
  const choices=boxes.filter(b=>b.email!==email);
  const errors:Record<string,string>={
    invalid:t('Código incorrecto o vencido.','Invalid or expired code.'),
    throttled:t('Límite alcanzado. Espere antes de pedir otro código.','Please wait before requesting another code.'),
    passwords:t('Use claves distintas de 12 a 128 caracteres.','Use distinct passwords of 12–128 characters.'),
    bad_setting:t('Revise las direcciones, fechas y valores. No se admiten nombres reservados ni duplicados.','Check names, dates and values. Reserved or duplicate names are not allowed.'),
    denied:t('El hosting rechazó la operación. Revise los permisos y límites en cPanel.','Hosting provider denied the operation. Check cPanel.'),
    protected:t('Dirección protegida o reenvío encadenado.','Protected address or chained forwarder.'),
    quota:t('La cuota debe cubrir el espacio ocupado.','Quota must cover current usage.'),
    exists:t('Esta dirección ya está en uso.','Address already in use.'),
  };
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(busy)return;
    const fd=new FormData(e.currentTarget);
    const stamp=(key:string)=>Math.floor(new Date(String(fd.get(key))).getTime()/1000);
    const plan=locked||{tool,email,value:tool==='away'?stamp('from')+'|'+stamp('until')+'|'+String(fd.get('body')).replace(/\r/g,''):value};
    wait(true);show('');
    const r=await call(locked?'setting':'setting-code',locked?{...plan,challenge,code:fd.get('code'),passwords:fd.getAll('pw')}:plan);
    wait(false);
    if(r.challenge){lock(plan);code(r.challenge);}
    else if (r.ok) done(r);
    else {
      show(errors[r.error||'']||t('No se pudo confirmar. Revise el estado antes de repetir.','Not confirmed. Check status before retrying.'));
      if(r.error!=='invalid'&&r.error!=='passwords'){lock(null);code('');}
    }
  }
  return <dialog ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={e=>{e.preventDefault();if(!busy)close();}}
    className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,34rem)] rounded-2xl bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/45">
    <form onSubmit={submit} className="grid gap-5 p-5 sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl">{title}</h2>
        <button type="button" disabled={busy} aria-label={t('Cerrar','Close')} onClick={close}><X size={20}/></button>
      </div>
      <p className="break-all border-b border-line pb-4 font-medium text-gold-dark">{email}</p>
      {!locked?<fieldset disabled={busy} className="grid min-w-0 gap-4">
        {tool==='suspend'&&<p>{t('Bloquea el inicio de sesión sin borrar mensajes. No bloquea la recepción.','Block login while keeping existing and incoming mail.')}</p>}
        {tool==='resume'&&<p>{t('Permite volver a iniciar sesión.','Allow login again.')}</p>}
        {tool==='back'&&<p>{t('Se quitará la respuesta automática de este buzón.','Remove the automatic reply for this mailbox.')}</p>}
        {tool==='unforward'&&<p>{t('Quitar destino','Remove destination')} · {value}</p>}
        {tool==='quota'&&<label>{t('Nueva cuota en MB · 1024 MB = 1 GB','New quota in MB · 1024 MB = 1 GB')}
          <input type="number" min="1" max="102400" required className={field} value={value} onChange={e=>set(e.target.value)}/></label>}
        {tool==='spam'&&<label>{t('Umbral para todo el dominio · 3 más estricto, 10 más permisivo','Domain threshold · 3 strict, 10 permissive')}
          <select className={field} value={value} onChange={e=>set(e.target.value)}>{[3,4,5,6,7,8,9,10].map(n=><option key={n}>{n}</option>)}</select></label>}
        {tool==='forward'&&<label>{t('Destino interno','Internal destination')}
          <select className={field} required value={value} onChange={e=>set(e.target.value)}>
            <option value="">{t('Seleccione un buzón','Select mailbox')}</option>{choices.map(b=><option key={b.email}>{b.email}</option>)}</select></label>}
        {tool==='group'&&<>
          <label>{t('Nombre de la lista antes de @','List name before @')}<input required className={field} maxLength={64} value={local} onChange={e=>name(e.target.value.toLowerCase().trim())}/></label>
          <p>{t('Reenvío múltiple a 2–20 buzones internos. Cualquier remitente puede escribir a la lista.','Forward to 2–20 internal mailboxes. Any sender may email this alias.')}</p>
          <div className="max-h-48 overflow-y-auto rounded-lg border border-line p-2">{choices.map(b=><label className="flex items-center gap-3 break-all p-2" key={b.email}>
            <input type="checkbox" checked={members.includes(b.email)} onChange={e=>set((e.target.checked?[...members,b.email]:members.filter(m=>m!==b.email)).join(','))}/>{b.email}</label>)}</div>
        </>}
        {tool==='away'&&<>
          <label>{t('Desde · hora local','Start · local time')}<input name="from" type="datetime-local" className={field} required/></label>
          <label>{t('Hasta · hora local','End · local time')}<input name="until" type="datetime-local" className={field} required/></label>
          <label>{t('Mensaje · una vez al día por remitente','Message · once daily per sender')}<textarea className={field} name="body" required maxLength={500} rows={4}/></label>
        </>}
        {tool==='import'&&<>
          <label>{t('Archivo .xlsx · columna A, de 1 a 5 correos, sin claves ni fórmulas. 1 GB por buzón.','XLSX · column A, 1–5 addresses, no passwords or formulas. 1 GB per mailbox.')}
            <input type="file" accept=".xlsx" className={field} required onChange={async e=>{
              const file=e.target.files?.[0];set('');show('');
              if(!file)return;
              wait(true);
              try {
                const list=await (await import('./mailExcel')).excelNames(file);
                if(list.some(m=>boxes.some(b=>b.email===m)))throw Error();
                set(list.join(','));
              } catch {show(t('Archivo no válido o direcciones existentes. Use solo la primera columna (máximo 500 KB).','Invalid file or existing addresses. Use only column A (max 500 KB).'));}
              finally{wait(false);}
            }}/></label>
          {members.map(m=><p className="break-all" key={m}>{m}</p>)}
        </>}
      </fieldset>:<>
        <p className="break-words whitespace-pre-wrap text-ink-muted">{tool==='away'?locked.value.split('|').slice(2).join('|'):locked.value.split(',').join('\n')}</p>
        <label>{t('Código de verificación de gaa · vence en 5 minutos','Verification code · expires in 5 minutes')}
          <input className={field} name="code" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} inputMode="numeric" required/></label>
        {tool==='import'&&members.map(m=><label className="break-all" key={m}>{m}
          <input className={field} type="password" autoComplete="new-password" placeholder={t('Contraseña inicial única','Unique initial password')} minLength={12} maxLength={128} required name="pw"/></label>)}
      </>}
      {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-900">{error}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className={button} disabled={busy} onClick={close}>{t('Cancelar','Cancel')}</button>
        <button className="button-primary disabled:opacity-50" disabled={busy||(tool==='import'&&!members.length)||(tool==='group'&&(members.length<2||members.length>20))}>
          {locked?<Check size={16}/>:<ShieldCheck size={16}/>}{busy?t('Procesando…','Processing…'):locked?t('Confirmar cambio','Apply change'):t('Enviar código','Send code')}
        </button>
      </div>
    </form>
  </dialog>;
}
