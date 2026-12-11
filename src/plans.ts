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
      'Unlimited public DNS, DNSBL & SSL audits',
      '1 continuously monitored domain (weekly)',
      'Copy-paste DNS fixes & shareable report link',
      '1 email drift alert channel',
    ],
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    monthlyUsd: 29,
    maxDomains: 10,
    perDomainLabel: '$2.90 / domain',
    checkIntervalMinutes: 1440, // 24 hours
    checkIntervalLabel: 'Daily checks',
    maxAlertChannels: 5,
    apiAccess: false,
    bulkCsvImport: false,
    tagline: 'For SaaS teams protecting transactional and outbound domains.',
    features: [
      'Up to 10 monitored domains (daily)',
      'Email, Slack, Discord & HMAC webhooks',
      'Snapshot diff history & JSON/CSV export',
      'Custom DKIM selector tracking',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    monthlyUsd: 79,
    maxDomains: 50,
    perDomainLabel: '$1.58 / domain',
    checkIntervalMinutes: 60, // 1 hour
    checkIntervalLabel: 'Hourly checks',
    maxAlertChannels: 15,
    apiAccess: true,
    bulkCsvImport: true,
    tagline: 'For scaling revenue ops and multi-brand email teams.',
    features: [
      'Up to 50 monitored domains (hourly)',
      'Bulk CSV import & custom DKIM selectors',
      'REST API keys for CI/CD & ops scripts',
      'Up to 15 Slack, Discord & webhook channels',
    ],
  },
  agency: {
    id: 'agency',
    name: 'Agency',
    monthlyUsd: 199,
    maxDomains: 250,
    perDomainLabel: '$0.80 / domain',
    checkIntervalMinutes: 15, // 15 min
    checkIntervalLabel: '15-min checks',
    maxAlertChannels: 50,
    apiAccess: true,
    bulkCsvImport: true,
    tagline: 'For outbound agencies, deliverability consultants, and MSPs.',
    features: [
      'Up to 250 client domains (15-min checks)',
      'Bulk CSV import & printable client PDFs',
      'Live SVG badges & REST API keys',
      'Up to 50 client/team alert channels',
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
