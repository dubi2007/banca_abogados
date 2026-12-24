// This grants access to the cPanel launch page only. cPanel authenticates separately.
export function isMailboxAdmin(email: string | undefined) {
  return email?.toLowerCase() === 'faynshte@faynshteynjuridico.com';
}
