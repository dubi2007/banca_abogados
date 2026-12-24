import { verifyRecoveryBridge } from '../src/utils/webmailRecovery.ts';

const key = process.env.WEBMAIL_BRIDGE_SIGNING_KEY;
if (key && process.env.VERCEL_ENV === 'production') {
  try {
    await verifyRecoveryBridge(key);
    console.info('Signed PHP mailbox check passed');
  } catch (error) {
    console.error('Signed PHP mailbox check failed', error?.status ?? error?.cause?.code ?? 'unavailable');
    process.exitCode = 1;
  }
}
