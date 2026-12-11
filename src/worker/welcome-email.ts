import type { AppConfig } from '../config.js';
import type { FetchLike } from './alerter.js';

export interface WelcomeEmailResult {
  status: 'sent' | 'skipped' | 'failed';
  errorMessage: string | null;
}

export async function sendWelcomeEmail(
  config: AppConfig,
  toEmail: string,
  opts: { fetchFn?: FetchLike } = {},
): Promise<WelcomeEmailResult> {
  if (!config.resendApiKey) {
    return { status: 'skipped', errorMessage: 'RESEND_API_KEY not configured' };
  }

  const fetchFn = opts.fetchFn ?? fetch;
  const dashboardUrl = `${config.baseUrl}/dashboard`;
  const bulkCheckUrl = `${config.baseUrl}/bulk-check`;
  const text = [
    'Welcome to DeliverPulse.',
    '',
    'Your monitoring workspace is ready:',
    `Dashboard: ${dashboardUrl}`,
    `Free 5-domain Agency Bulk Checker: ${bulkCheckUrl}`,
    '',
    'Quick 2-minute setup:',
    '1. Add your primary sending domain in your dashboard (instant live DNS + SSL scan).',
    '2. Connect Slack, Discord, or an HMAC webhook for real-time SPF, DMARC, DNSBL, and SSL drift alerts.',
    '3. Managing 10 to 250 client domains? Upgrade self-serve anytime via Stripe Checkout (Starter $29, Growth $79, Agency $199/mo).',
    '',
    'DeliverPulse Team',
    config.baseUrl,
  ].join('\n');

  try {
    const res = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${config.resendApiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from: config.alertFromEmail,
        to: [toEmail],
        subject: 'Your DeliverPulse monitoring workspace is ready',
        text,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return { status: 'failed', errorMessage: `Resend HTTP ${res.status}: ${body.slice(0, 160)}` };
    }
    return { status: 'sent', errorMessage: null };
  } catch (err) {
    return {
      status: 'failed',
      errorMessage: err instanceof Error ? err.message : 'Welcome email dispatch failed',
    };
  }
}
