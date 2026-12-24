import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, generateKeyPairSync } from 'node:crypto';
import { adminTarget, adminReset, operatorConfigured, issueAdminCode, mailOperator, newMailboxTarget } from '../src/utils/webmailRecovery.ts';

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
      } else if(keys===2) result=previous && data.at(-1)==='admin-create' ? -1 : 1;
      else assert.fail('unknown operation');
      return Response.json({result:result??null});
    }
    if(url==='https://api.resend.com/emails'){
      assert.deepEqual(data.to,[address]);
      code=data.text.match(/\d{8}/)[0];
      return Response.json({id:'fake'});
    }
    assert.equal(data.action,expectedAction); assert.equal(data.actor,mailOperator);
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
  address='changed@example.org';
  assert.equal(await operatorConfigured(config),false);
});
