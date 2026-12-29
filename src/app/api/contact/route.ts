import { NextResponse } from 'next/server';
import {
  ContactDeliveryError,
  deliverContactSubmission,
  getContactDeliveryConfig,
  parseContactSubmission,
} from '../../../utils/contact';
import { isSameSiteJson, readBoundedJson } from '../../../utils/webmailInput';

export async function POST(request: Request) {
  if (!isSameSiteJson(request)) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 415 });
  }

  const { data: fields, status } = await readBoundedJson(request, 40_000);
  if (!fields) {
    return NextResponse.json({ error: 'Invalid request.' }, { status });
  }

  const submission = parseContactSubmission(fields);
  if (!submission) {
    return NextResponse.json({ error: 'Invalid contact fields.' }, { status: 400 });
  }

  const config = getContactDeliveryConfig(process.env);
  if (!config) {
    return NextResponse.json({ error: 'The contact service is unavailable.' }, { status: 503 });
  }

  try {
    await deliverContactSubmission(submission, config);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ContactDeliveryError) {
      console.error('Contact delivery failed', error.timedOut ? 'timeout' : error.status ?? 'network');
      if (error.timedOut) {
        return NextResponse.json({ error: 'The contact service timed out.' }, { status: 504 });
      }
    } else {
      console.error('Contact delivery failed', 'unexpected');
    }
    return NextResponse.json({ error: 'The contact service is unavailable.' }, { status: 502 });
  }
}
