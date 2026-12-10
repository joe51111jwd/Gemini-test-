export type PlanId = 'free' | 'starter' | 'growth' | 'agency';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  monthlyUsd: number;
  maxDomains: number;
  checkIntervalMinutes: number;
  checkIntervalLabel: string;
  maxAlertChannels: number;
  apiAccess: boolean;
  bulkCsvImport: boolean;
  tagline: string;
  features: string[];
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free',
    monthlyUsd: 0,
    maxDomains: 1,
    checkIntervalMinutes: 10080, // 7 days
    checkIntervalLabel: 'Weekly checks',
    maxAlertChannels: 1,
    apiAccess: false,
    bulkCsvImport: false,
    tagline: 'Instant DNS audits plus weekly monitoring for 1 domain.',
    features: [
      'Unlimited on-demand public DNS and SSL scans',
      '1 continuously monitored domain',
      'Weekly SPF, DMARC, DKIM, MX, and SSL checks',
      'Copy-paste DNS fix records and shareable report link',
      '1 email alert channel',
    ],
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    monthlyUsd: 29,
    maxDomains: 10,
    checkIntervalMinutes: 1440, // 24 hours
    checkIntervalLabel: 'Daily checks',
    maxAlertChannels: 5,
    apiAccess: false,
    bulkCsvImport: false,
    tagline: 'For SaaS teams protecting transactional and outbound domains.',
    features: [
      'Up to 10 monitored domains',
      'Daily automated checks + instant drift alerts',
      'Email, Slack, Discord, and HMAC webhook alerts',
      'Full snapshot diff history and JSON/CSV audit export',
      'Custom DKIM selector tracking',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    monthlyUsd: 79,
    maxDomains: 50,
    checkIntervalMinutes: 60, // 1 hour
    checkIntervalLabel: 'Hourly checks',
    maxAlertChannels: 15,
    apiAccess: true,
    bulkCsvImport: true,
    tagline: 'For scaling revenue ops and multi-brand email teams.',
    features: [
      'Up to 50 monitored domains',
      'Hourly automated checks + instant drift alerts',
      'Bulk CSV domain import',
      'REST API key access for CI/CD and ops tooling',
      'Up to 15 alert channels across teams',
    ],
  },
  agency: {
    id: 'agency',
    name: 'Agency',
    monthlyUsd: 199,
    maxDomains: 250,
    checkIntervalMinutes: 15, // 15 min
    checkIntervalLabel: '15-min checks',
    maxAlertChannels: 50,
    apiAccess: true,
    bulkCsvImport: true,
    tagline: 'For outbound agencies, deliverability consultants, and MSPs.',
    features: [
      'Up to 250 monitored client domains',
      '15-minute high-frequency drift monitoring',
      'Bulk CSV import and shareable client audit reports',
      'Embeddable live SVG health badges + REST API keys',
      'Up to 50 team and client webhook/Slack/Discord channels',
    ],
  },
};

export const PAID_PLANS: PlanId[] = ['starter', 'growth', 'agency'];

export function isPlanId(value: string): value is PlanId {
  return value === 'free' || value === 'starter' || value === 'growth' || value === 'agency';
}

export function getPlan(plan: string): PlanDefinition {
  return isPlanId(plan) ? PLANS[plan] : PLANS.free;
}
