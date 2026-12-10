import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import type { AppConfig } from '../config.js';
import type { AlertChannelRecord, SnapshotDiffItem } from '../db/types.js';
import type { ScanReport } from '../scanner/types.js';
import { isPrivateOrReservedIp } from '../scanner/validate.js';

export type FetchLike = typeof fetch;

export interface DispatchResult {
  status: 'sent' | 'skipped' | 'failed';
  errorMessage: string | null;
}

export async function validateOutboundWebhookUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Webhook target must be a valid URL.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Webhook target must use https://.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Webhook target hostname cannot be local or internal.');
  }
  if (isPrivateOrReservedIp(host)) {
    throw new Error('Webhook target IP cannot be private or reserved.');
  }
  try {
    const [v4, v6] = await Promise.all([
      dns.resolve4(host).catch(() => [] as string[]),
      dns.resolve6(host).catch(() => [] as string[]),
    ]);
    const ips = [...v4, ...v6];
    if (ips.some((ip) => isPrivateOrReservedIp(ip))) {
      throw new Error('Webhook target resolves to a private or reserved IP.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('private')) throw err;
  }
  return parsed;
}

export class AlertDispatcher {
  private readonly fetchFn: FetchLike;
  private readonly skipDnsCheck: boolean;

  constructor(
    private readonly config: AppConfig,
    opts: { fetchFn?: FetchLike; skipDnsCheck?: boolean } = {},
  ) {
    this.fetchFn = opts.fetchFn ?? fetch;
    this.skipDnsCheck = opts.skipDnsCheck ?? false;
  }

  async dispatch(
    channel: AlertChannelRecord,
    alert: {
      severity: 'critical' | 'warning' | 'info';
      title: string;
      domain: string;
      report: ScanReport;
      diffs: SnapshotDiffItem[];
    },
  ): Promise<DispatchResult> {
    const reportUrl = `${this.config.baseUrl}/report/${encodeURIComponent(alert.domain)}`;
    const lines = [
      `${alert.title}`,
      `Domain: ${alert.domain}`,
      `Score: ${alert.report.score}/100 (${alert.report.grade})`,
      ...alert.diffs.map((d) => `- [${d.severity.toUpperCase()}] ${d.message}`),
      `Full report & fixes: ${reportUrl}`,
    ];

    try {
      if (channel.type === 'email') {
        if (!this.config.resendApiKey) {
          return {
            status: 'skipped',
            errorMessage: 'RESEND_API_KEY not configured on server',
          };
        }
        const res = await this.fetchFn('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            authorization: `Bearer ${this.config.resendApiKey}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            from: this.config.alertFromEmail,
            to: [channel.target],
            subject: `[DeliverPulse ${alert.severity.toUpperCase()}] ${alert.title}`,
            text: lines.join('\n'),
          }),
        });
        if (!res.ok) {
          const text = await res.text().catch(() => '');
          return {
            status: 'failed',
            errorMessage: `Resend HTTP ${res.status}: ${text.slice(0, 200)}`,
          };
        }
        return { status: 'sent', errorMessage: null };
      }

      if (!this.skipDnsCheck) {
        await validateOutboundWebhookUrl(channel.target);
      }

      let bodyStr: string;
      const headers: Record<string, string> = {
        'content-type': 'application/json',
        'user-agent': 'DeliverPulse-Alerts/1.0',
      };

      if (channel.type === 'slack') {
        bodyStr = JSON.stringify({
          text: `*${alert.title}*\n${lines.slice(1).join('\n')}`,
        });
      } else if (channel.type === 'discord') {
        const color =
          alert.severity === 'critical'
            ? 0xb91c1c
            : alert.severity === 'warning'
              ? 0xb45309
              : 0x0f766e;
        bodyStr = JSON.stringify({
          embeds: [
            {
              title: alert.title,
              description: lines.slice(1).join('\n'),
              url: reportUrl,
              color,
            },
          ],
        });
      } else {
        bodyStr = JSON.stringify({
          event: 'deliverpulse.drift_alert',
          severity: alert.severity,
          title: alert.title,
          domain: alert.domain,
          score: alert.report.score,
          grade: alert.report.grade,
          reportUrl,
          diffs: alert.diffs,
          scannedAt: alert.report.scannedAt,
        });
        if (channel.secret) {
          const sig = crypto.createHmac('sha256', channel.secret).update(bodyStr).digest('hex');
          headers['x-deliverpulse-signature'] = `sha256=${sig}`;
        }
      }

      const res = await this.fetchFn(channel.target, {
        method: 'POST',
        headers,
        body: bodyStr,
      });
      if (!res.ok) {
        return {
          status: 'failed',
          errorMessage: `Webhook HTTP ${res.status}`,
        };
      }
      return { status: 'sent', errorMessage: null };
    } catch (err) {
      return {
        status: 'failed',
        errorMessage: err instanceof Error ? err.message : 'Alert dispatch failed',
      };
    }
  }
}
