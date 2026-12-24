import { verifyRecoveryBridge, getWebmailRecoveryConfig, adminMailboxes, operatorConfigured, dashboardView } from '../src/utils/webmailRecovery.ts';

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
    for (const tool of ['usage','history','routes','delivery','spam']) {
      try {
        const rows = await dashboardView(config,tool);
        const incomplete = tool==='usage' ? rows.some(row=>row.used==null || row.paused==null || row.quota==null)
          : tool==='spam' && rows[0]?.score==null;
        console.info('Dashboard check',tool,incomplete?'incomplete':rows.length?'ready':'empty');
      } catch { console.warn('Dashboard check',tool,'unavailable'); }
    }
  } catch (error) {
    console.error('Signed PHP mailbox check failed', error?.status ?? error?.cause?.code ?? 'unavailable');
    process.exitCode = 1;
  }
}
