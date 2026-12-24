import { verifyRecoveryBridge, getWebmailRecoveryConfig, adminMailboxes, operatorConfigured } from '../src/utils/webmailRecovery.ts';

const key = process.env.WEBMAIL_BRIDGE_SIGNING_KEY;
if (key && process.env.VERCEL_ENV === 'production') {
  try {
    await verifyRecoveryBridge(key);
    console.info('Signed PHP mailbox check passed');
    const config = getWebmailRecoveryConfig();
    if (!config) throw new Error('Missing configuration');
    await adminMailboxes(config);
    console.info('Signed admin list passed');
    console.info(await operatorConfigured(config) ? 'Operator address verified' : 'Operator address unavailable');
  } catch (error) {
    console.error('Signed PHP mailbox check failed', error?.status ?? error?.cause?.code ?? 'unavailable');
    process.exitCode = 1;
  }
}
