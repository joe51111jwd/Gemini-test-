import type { PlanId } from '../plans.js';
import type { CheckResult, DnsFixRecommendation, Grade } from '../scanner/types.js';

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  plan: PlanId;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  subscriptionStatus: string;
  currentPeriodEnd: string | null;
  apiKeyHash: string | null;
  apiKeyPrefix: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DomainRecord {
  id: string;
  userId: string;
  hostname: string;
  customDkimSelectors: string[];
  checkIntervalMinutes: number;
  lastCheckedAt: string | null;
  nextCheckAt: string;
  lastScore: number | null;
  lastGrade: Grade | null;
  lastMailProvider: string | null;
  paused: boolean;
  createdAt: string;
}

export interface SnapshotDiffItem {
  check: string;
  kind: 'score_drop' | 'status_regression' | 'record_changed' | 'ssl_expiring' | 'recovered';
  severity: 'critical' | 'warning' | 'info';
  message: string;
  previous?: string;
  current?: string;
}

export interface SnapshotRecord {
  id: string;
  domainId: string | null;
  hostname: string;
  score: number;
  grade: Grade;
  mailProvider: string;
  summary: string;
  checks: CheckResult[];
  fixes: DnsFixRecommendation[];
  diffs: SnapshotDiffItem[];
  triggeredBy: 'public' | 'manual' | 'scheduled' | 'batch';
  createdAt: string;
}

export type AlertChannelType = 'email' | 'slack' | 'discord' | 'webhook';

export interface AlertChannelRecord {
  id: string;
  userId: string;
  type: AlertChannelType;
  label: string;
  target: string;
  secret: string | null;
  enabled: boolean;
  createdAt: string;
}

export interface AlertEventRecord {
  id: string;
  userId: string;
  domainId: string;
  snapshotId: string;
  channelId: string | null;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  payload: Record<string, unknown>;
  status: 'sent' | 'skipped' | 'failed';
  errorMessage: string | null;
  createdAt: string;
}

export interface BusinessMetrics {
  computedAt: string;
  mrrUsd: number;
  targetMrrUsd: number;
  progressPct: number;
  activePaidSubscribers: number;
  subscribersByPlan: Record<PlanId, number>;
  totalUsers: number;
  totalMonitoredDomains: number;
  totalPublicScans: number;
  scansLast24h: number;
  signupsLast7d: number;
  checkoutsStartedLast7d: number;
  failedAlertsLast24h: number;
}
