import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, generateKeyPairSync } from 'node:crypto';
import { adminTarget, adminReset, operatorConfigured, issueAdminCode, mailOperator, newMailboxTarget, deleteMailbox, changeSetting } from '../src/utils/webmailRecovery.ts';

test('new mailboxes use only unreserved names in the corporate domain', () => {
  for (const local of ['admin','gaa','webmail','cpanel','gerencia','a+b','a..b','_name','postmaster']) {
    assert.equal(newMailboxTarget(local+'@faynshteynjuridico.com'), null);
  }
  assert.equal(newMailboxTarget('name@example.org'),null);
  assert.equal(newMailboxTarget('Nombre.Apellido@faynshteynjuridico.com'),'nombre.apellido@faynshteynjuridico.com');
});

test('admin proof binds the session and mailbox and does not follow a changed recovery address', async t => {
  const config = {secret:'test',redis:'https://example.test',signingKey:generateKeyPairSync('ec',{namedCurve:'prime256v1'}).privateKey.export({type:'pkcs8',format:'der'}).toString('base64')};
  const target = 'test@faynshteynjuridico.com';
  for (const address of [mailOperator, 'admin@faynshteynjuridico.com', target.replace('@','+x@'), 'test@example.org']) {
    assert.equal(adminTarget(address), null);
  }
  let address='verified@example.org', pin, binding, code, resets=0, checks=0;
  let expectedAction='admin-reset', previous=false;
  let present=true, cleanups=0;
  let bridge = () => Response.json({result:'changed'});
  const original = globalThis.fetch;
  t.after(()=>{globalThis.fetch=original});
  globalThis.fetch=async (url,init)=>{
    const data=JSON.parse(init.body);
    if(url===config.redis){
      const [op,,keys]=data;
      let result;
      if(op==='HGET') result=address;
      else if(op==='GET') result=pin;
      else if(keys===4) {
        assert.equal(data[7],pin);
        binding=data[8]; result=1;
      } else if(keys===2 && data.length===8) {
        result=Number(data[5]===pin && data[7]===binding);
        if(result) binding=undefined;
      } else if(keys===2 && data[1].includes('HDEL')) {cleanups++;result=1;}
      else if(keys===2) result=previous && data.at(-1)==='admin-create' ? -1 : 1;
      else assert.fail('unknown operation');
      return Response.json({result:result??null});
    }
    if(url==='https://api.resend.com/emails'){
      assert.deepEqual(data.to,[address]);
      code=data.text.match(/\d{8}/)[0];
      return Response.json({id:'fake'});
    }
    if(data.action==='admin-list') return Response.json({result:'listed',mailboxes:present?[mailOperator,target]:[mailOperator]});
    assert.equal(data.action,expectedAction); assert.equal(data.actor,mailOperator);
    if(data.action==='admin-delete') {
      assert.equal(data.confirmation,target);
      assert.equal('password' in data,false);
    }
    resets++;
    return bridge();
  };
  assert.equal(await operatorConfigured(config),false);
  pin = createHmac('sha256',config.secret).update(JSON.stringify(['operator-address',address])).digest('hex');
  assert.equal(await operatorConfigured(config),true);
  let challenge=await issueAdminCode(config,'session',target);
  let accepts = true;
  const reset=(s,m)=>adminReset(config,s,m,{challenge,code},'test password only',undefined,async (email,password)=>{
    checks++;
    assert.equal(email,target);
    assert.equal(password,'test password only');
    if (!accepts) throw new Error('Unconfirmed');
  });
  assert.equal(await reset('other',target),'invalid');
  assert.equal(await reset('session','other@faynshteynjuridico.com'),'invalid');
  assert.equal(await reset('session',target),'changed');
  assert.equal(await reset('session',target),'invalid');
  assert.equal(resets,1);
  bridge = () => Response.json({result:'denied'});
  challenge=await issueAdminCode(config,'session',target);
  assert.equal(await reset('session',target),'denied');
  assert.equal(checks,0);
  bridge = () => Response.json({result:'unknown'},{status:502});
  challenge=await issueAdminCode(config,'session',target);
  assert.equal(await reset('session',target),'confirmed_by_imap');
  assert.equal(await reset('session',target),'invalid');
  assert.equal(resets,3);
  assert.equal(checks,1);
  accepts=false;
  bridge = () => {throw new Error('Connection lost')};
  challenge=await issueAdminCode(config,'session',target);
  assert.equal(await reset('session',target),'unknown');
  assert.equal(resets,4);
  assert.equal(checks,2);
  expectedAction='admin-create';
  const create=()=>adminReset(config,'session',target,{challenge,code},'example password',undefined,async()=>assert.fail(),'admin-create');
  challenge=await issueAdminCode(config,'session',target);
  assert.equal(await create(),'invalid');
  challenge=await issueAdminCode(config,'session',target,'admin-create');
  assert.equal(await reset('session',target),'invalid');
  bridge=()=>Response.json({result:'created'});
  assert.equal(await create(),'created');
  assert.equal(await create(),'invalid');
  assert.equal(resets,5);
  previous=true;
  challenge=await issueAdminCode(config,'session',target,'admin-create');
  assert.equal(await create(),'previous');
  assert.equal(resets,5);
  expectedAction='admin-delete';
  const remove=(confirm=target)=>deleteMailbox(config,'session',target,{challenge,code},confirm);
  challenge=await issueAdminCode(config,'session',target,'admin-reset');
  assert.equal(await remove(),'invalid');
  challenge=await issueAdminCode(config,'session',target,'admin-delete');
  assert.equal(await remove(mailOperator),'invalid');
  assert.equal(await reset('session',target),'invalid');
  bridge=()=>Response.json({result:'deleted'});
  assert.equal(await remove(),'delete_unknown');
  assert.equal(cleanups,0);
  present=false;
  challenge=await issueAdminCode(config,'session',target,'admin-delete');
  bridge=()=>{throw new Error('lost reply')};
  assert.equal(await remove(),'deleted');
  assert.equal(await remove(),'invalid');
  assert.equal(resets,7);
  assert.equal(cleanups,1);
  previous=false;
  expectedAction='admin-setting';
  const setting={tool:'quota',email:target,value:'256'};
  const change=input=>changeSetting(config,'session',input,[target]);
  const issued=await change({...setting,action:'setting-code'});
  const submit={...setting,action:'setting',challenge:issued.challenge,code};
  assert.deepEqual(await change({...submit,value:'512'}),{error:'invalid'});
  bridge=()=>Response.json({result:'applied'});
  assert.deepEqual(await change(submit),{ok:true});
  assert.deepEqual(await change(submit),{error:'invalid'});
  const batch={tool:'import',email:'faynshteynjuridico.com',value:'test2@faynshteynjuridico.com'};
  const ticket=await change({...batch,action:'setting-code'});
  expectedAction='admin-create';
  bridge=()=>Response.json({result:'created'});
  assert.deepEqual(await change({...batch,action:'setting',challenge:ticket.challenge,code,passwords:['fictional passphrase']}),
    {ok:true,rows:[{email:batch.value,result:'created'}]});
  address='changed@example.org';
  assert.equal(await operatorConfigured(config),false);
});
