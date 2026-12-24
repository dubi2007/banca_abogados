import { strFromU8, unzipSync } from 'fflate';

// Only read column A of the first worksheet. Never evaluate formulas or follow links.
export async function excelNames(file: File) {
  if (file.size > 512000 || !/\.xlsx$/i.test(file.name)) throw Error();
  let total=0;
  const parts=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter: part=>{
    if (!['xl/sharedStrings.xml','xl/worksheets/sheet1.xml'].includes(part.name)) return false;
    total+=part.originalSize;
    if(total>1500000) throw Error();
    return true;
  }});
  function xml(path:string) {
    const text=strFromU8(parts[path]);
    if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error();
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if (doc.querySelector('parsererror, f')) throw Error();
    return doc;
  }
  const shared=parts['xl/sharedStrings.xml']?Array.from(xml('xl/sharedStrings.xml').querySelectorAll('si'),n=>n.textContent):[];
  const emails:string[]=[];
  for(const c of Array.from(xml('xl/worksheets/sheet1.xml').querySelectorAll('c'))) {
    const raw=c.querySelector('v, is')?.textContent;
    if (!raw) continue;
    if (!/^A\d+$/.test(c.getAttribute('r')||'')) throw Error();
    const text=(c.getAttribute('t')==='s'?shared[Number(raw)]:raw)?.trim().toLowerCase();
    if(!text || (!emails.length && ['email','correo'].includes(text))) continue;
    if (!/^[a-z0-9][a-z0-9._-]{0,63}(@faynshteynjuridico\.com)?$/.test(text)) throw Error();
    emails.push(text.includes('@')?text:text+'@faynshteynjuridico.com');
  }
  if(!emails.length || emails.length>5 || new Set(emails).size!==emails.length) throw Error();
  return emails;
}
