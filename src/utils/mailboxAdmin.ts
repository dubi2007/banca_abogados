// This grants access to the cPanel launch page only. cPanel authenticates separately.
export function isMailboxAdmin(email: string | undefined) {
  const mailbox = email?.toLowerCase();
  return mailbox === 'faynshte@faynshteynjuridico.com' || mailbox === 'gaa@faynshteynjuridico.com';
}
