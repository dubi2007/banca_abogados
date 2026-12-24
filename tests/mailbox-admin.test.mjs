import assert from 'node:assert/strict';
import test from 'node:test';
import { isMailboxAdmin } from '../src/utils/mailboxAdmin.ts';

test('only the primary mailbox may open the cPanel launch page', () => {
  const email = 'faynshte@faynshteynjuridico.com';
  assert.equal(isMailboxAdmin(email), true);
  assert.equal(isMailboxAdmin(email.toUpperCase()), true);
  for (const other of [undefined, '', 'faynshte', email + '.example', 'admin@faynshteynjuridico.com',
    email.replace('@', '+tag@'), 'faynshte@example.org']) {
    assert.equal(isMailboxAdmin(other), false);
  }
});
