import assert from 'node:assert/strict';
import test from 'node:test';
import { isMailboxAdmin } from '../src/utils/mailboxAdmin.ts';

test('only the primary mailbox and gaa may open the cPanel launch page', () => {
  assert.equal(isMailboxAdmin('gaa@faynshteynjuridico.com'), true);
  assert.equal(isMailboxAdmin('GAA@faynshteynjuridico.com'), true);
  assert.equal(isMailboxAdmin('gaa+tag@faynshteynjuridico.com'), false);
  assert.equal(isMailboxAdmin('gaa@example.org'), false);
  const email = 'faynshte@faynshteynjuridico.com';
  assert.equal(isMailboxAdmin(email), true);
  assert.equal(isMailboxAdmin(email.toUpperCase()), true);
  for (const other of [undefined, '', 'faynshte', email + '.example', 'admin@faynshteynjuridico.com',
    email.replace('@', '+tag@'), 'faynshte@example.org']) {
    assert.equal(isMailboxAdmin(other), false);
  }
});
