export type PlanId = 'free' | 'starter' | 'growth' | 'agency';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  monthlyUsd: number;
  maxDomains: number;
  perDomainLabel: string;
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
    perDomainLabel: 'Free for 1 domain',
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
    name: 'Pro',
    monthlyUsd: 149,
    maxDomains: 25,
    perDomainLabel: '$5.96 / domain',
    checkIntervalMinutes: 60, // 1 hour
    checkIntervalLabel: 'Hourly checks',
    maxAlertChannels: 10,
    apiAccess: false,
    bulkCsvImport: true,
    tagline: 'For in-house revenue and email teams protecting every sending domain.',
    features: [
      'Up to 25 monitored domains',
      'Hourly automated checks + instant drift alerts',
      'Slack and email drift alerts (plus Discord and HMAC webhooks)',
      'Client-ready PDF audit reports and shareable report links',
      'Bulk CSV import and custom DKIM selector tracking',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Agency',
    monthlyUsd: 399,
    maxDomains: 150,
    perDomainLabel: '$2.66 / domain',
    checkIntervalMinutes: 15, // 15 min
    checkIntervalLabel: '15-min checks',
    maxAlertChannels: 50,
    apiAccess: true,
    bulkCsvImport: true,
    tagline: 'Recommended for cold-email, outbound, and RevOps agencies running client domains.',
    features: [
      'Up to 150 monitored client domains',
      '15-minute drift monitoring',
      'White-label client PDF reports',
      'Multi-seat team access',
      'Priority DNSBL blacklist alerts + REST API keys',
    ],
  },
  agency: {
    id: 'agency',
    name: 'Scale',
    monthlyUsd: 799,
    maxDomains: 500,
    perDomainLabel: '$1.60 / domain',
    checkIntervalMinutes: 15, // 15 min
    checkIntervalLabel: '15-min checks',
    maxAlertChannels: 200,
    apiAccess: true,
    bulkCsvImport: true,
    tagline: 'For large agencies, deliverability consultancies, and MSPs.',
    features: [
      'Up to 500 monitored client domains',
      'White-label client portal',
      'Dedicated Slack alert channels per client',
      'Quarterly deliverability review',
      'Everything in Agency, including REST API and bulk import',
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
