import { test } from 'node:test';
import assert from 'node:assert/strict';
import {settingPlan} from '../src/utils/webmailRecovery.ts';
const d='faynshteynjuridico.com', a='a@'+d,b='b@'+d,c='c@'+d;
const plan=(tool,email,value='')=>settingPlan({tool,email,value},[a,b]);
test('settings only allow known operations and existing eligible mailboxes',()=>{
  for(const op of ['suspend','resume','back']) {
    assert.ok(plan(op,a));
    assert.equal(plan(op,c),null);
    assert.equal(plan(op,'gaa@'+d),null);
  }
  assert.equal(plan('delete',a),null);
  assert.ok(plan('quota',a,'1024'));
  assert.equal(plan('quota',a,'0'),null);
  assert.equal(plan('spam',a,'5'),null);
  assert.ok(plan('spam',d,'5'));
  assert.equal(plan('away',a,'1|2|test'),null);
});
test('exclude external recipients, duplicate aliases and self forwarding',()=>{
  assert.ok(plan('forward',a,b));
  for (const dest of [a,c,'other@example.org',b+',other@example.org']) assert.equal(plan('forward',a,dest),null);
  assert.ok(plan('group',c,[a,b].join(',')));
  assert.equal(plan('group',a,[a,b].join(',')),null);
  assert.equal(plan('group',c,[a,a].join(',')),null);
  assert.notEqual(plan('quota',a,'100').context,plan('quota',a,'200').context);
});
test('Excel imports reject reserved, existing or duplicated addresses',()=>{
  assert.ok(plan('import',d,c));
  for (const name of [a,'admin@'+d,c+','+c,'external@example.org']) assert.equal(plan('import',d,name),null);
});
