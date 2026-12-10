import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { PLANS, isPlanId, type PlanId } from '../plans.js';
import type {
  AlertChannelRecord,
  AlertChannelType,
  AlertEventRecord,
  BusinessMetrics,
} from './types.js';

interface RawChannelRow {
  id: string;
  user_id: string;
  type: string;
  label: string;
  target: string;
  secret: string | null;
  enabled: number;
  created_at: string;
}

interface RawAlertEventRow {
  id: string;
  user_id: string;
  domain_id: string;
  snapshot_id: string;
  channel_id: string | null;
  severity: string;
  title: string;
  payload_json: string;
  status: string;
  error_message: string | null;
  created_at: string;
}

function mapChannel(row: RawChannelRow): AlertChannelRecord {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type as AlertChannelType,
    label: row.label,
    target: row.target,
    secret: row.secret,
    enabled: row.enabled === 1,
    createdAt: row.created_at,
  };
}

function mapAlertEvent(row: RawAlertEventRow): AlertEventRecord {
  return {
    id: row.id,
    userId: row.user_id,
    domainId: row.domain_id,
    snapshotId: row.snapshot_id,
    channelId: row.channel_id,
    severity: row.severity as AlertEventRecord['severity'],
    title: row.title,
    payload: JSON.parse(row.payload_json) as Record<string, unknown>,
    status: row.status as AlertEventRecord['status'],
    errorMessage: row.error_message,
    createdAt: row.created_at,
  };
}

export class AlertsAndAnalyticsRepository {
  constructor(private readonly db: DatabaseSync) {}

  listChannels(userId: string): AlertChannelRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM alert_channels WHERE user_id = ? ORDER BY created_at ASC')
      .all(userId) as unknown as RawChannelRow[];
    return rows.map(mapChannel);
  }

  countChannels(userId: string): number {
    const row = this.db
      .prepare('SELECT COUNT(*) AS cnt FROM alert_channels WHERE user_id = ?')
      .get(userId) as { cnt: number };
    return Number(row.cnt);
  }

  addChannel(params: {
    userId: string;
    type: AlertChannelType;
    label: string;
    target: string;
    secret?: string | null;
  }): AlertChannelRecord {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO alert_channels (id, user_id, type, label, target, secret, enabled, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
      )
      .run(id, params.userId, params.type, params.label, params.target, params.secret ?? null, now);
    const row = this.db.prepare('SELECT * FROM alert_channels WHERE id = ?').get(id) as
      RawChannelRow | undefined;
    return mapChannel(row!);
  }

  deleteChannel(channelId: string, userId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM alert_channels WHERE id = ? AND user_id = ?')
      .run(channelId, userId);
    return Number(res.changes) > 0;
  }

  recordAlertEvent(params: {
    userId: string;
    domainId: string;
    snapshotId: string;
    channelId: string | null;
    severity: AlertEventRecord['severity'];
    title: string;
    payload: Record<string, unknown>;
    status: AlertEventRecord['status'];
    errorMessage?: string | null;
  }): AlertEventRecord {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO alert_events
          (id, user_id, domain_id, snapshot_id, channel_id, severity, title, payload_json, status, error_message, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        params.userId,
        params.domainId,
        params.snapshotId,
        params.channelId,
        params.severity,
        params.title,
        JSON.stringify(params.payload),
        params.status,
        params.errorMessage ?? null,
        now,
      );
    const row = this.db.prepare('SELECT * FROM alert_events WHERE id = ?').get(id) as
      RawAlertEventRow | undefined;
    return mapAlertEvent(row!);
  }

  listAlertEvents(userId: string, limit = 30): AlertEventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM alert_events WHERE user_id = ? ORDER BY created_at DESC LIMIT ?')
      .all(userId, limit) as unknown as RawAlertEventRow[];
    return rows.map(mapAlertEvent);
  }

  trackEvent(
    eventType: string,
    opts: { domain?: string; userId?: string; metadata?: Record<string, unknown> } = {},
  ): void {
    this.db
      .prepare(
        `INSERT INTO analytics_events (id, event_type, domain, user_id, metadata_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        crypto.randomUUID(),
        eventType,
        opts.domain ?? null,
        opts.userId ?? null,
        JSON.stringify(opts.metadata ?? {}),
        new Date().toISOString(),
      );
  }

  getBusinessMetrics(): BusinessMetrics {
    const now = Date.now();
    const last24h = new Date(now - 86_400_000).toISOString();
    const last7d = new Date(now - 7 * 86_400_000).toISOString();

    const planRows = this.db
      .prepare(
        `SELECT plan, subscription_status, COUNT(*) AS cnt
         FROM users
         GROUP BY plan, subscription_status`,
      )
      .all() as unknown as Array<{ plan: string; subscription_status: string; cnt: number }>;

    const subscribersByPlan: Record<PlanId, number> = {
      free: 0,
      starter: 0,
      growth: 0,
      agency: 0,
    };

    let mrrUsd = 0;
    let activePaidSubscribers = 0;
    let totalUsers = 0;

    for (const row of planRows) {
      const count = Number(row.cnt);
      totalUsers += count;
      const planId: PlanId = isPlanId(row.plan) ? row.plan : 'free';
      const isActivePaid =
        planId !== 'free' &&
        (row.subscription_status === 'active' || row.subscription_status === 'trialing');
      if (isActivePaid) {
        subscribersByPlan[planId] += count;
        activePaidSubscribers += count;
        mrrUsd += PLANS[planId].monthlyUsd * count;
      } else if (planId === 'free') {
        subscribersByPlan.free += count;
      }
    }

    const totalMonitoredDomains = Number(
      (this.db.prepare('SELECT COUNT(*) AS cnt FROM domains').get() as { cnt: number }).cnt,
    );
    const totalPublicScans = Number(
      (
        this.db
          .prepare("SELECT COUNT(*) AS cnt FROM scan_snapshots WHERE triggered_by = 'public'")
          .get() as { cnt: number }
      ).cnt,
    );
    const scansLast24h = Number(
      (
        this.db
          .prepare('SELECT COUNT(*) AS cnt FROM scan_snapshots WHERE created_at >= ?')
          .get(last24h) as { cnt: number }
      ).cnt,
    );
    const signupsLast7d = Number(
      (
        this.db.prepare('SELECT COUNT(*) AS cnt FROM users WHERE created_at >= ?').get(last7d) as {
          cnt: number;
        }
      ).cnt,
    );
    const checkoutsStartedLast7d = Number(
      (
        this.db
          .prepare(
            "SELECT COUNT(*) AS cnt FROM analytics_events WHERE event_type = 'checkout_started' AND created_at >= ?",
          )
          .get(last7d) as { cnt: number }
      ).cnt,
    );
    const failedAlertsLast24h = Number(
      (
        this.db
          .prepare(
            "SELECT COUNT(*) AS cnt FROM alert_events WHERE status = 'failed' AND created_at >= ?",
          )
          .get(last24h) as { cnt: number }
      ).cnt,
    );

    const targetMrrUsd = 10000;
    return {
      computedAt: new Date(now).toISOString(),
      mrrUsd,
      targetMrrUsd,
      progressPct: Number(((mrrUsd / targetMrrUsd) * 100).toFixed(2)),
      activePaidSubscribers,
      subscribersByPlan,
      totalUsers,
      totalMonitoredDomains,
      totalPublicScans,
      scansLast24h,
      signupsLast7d,
      checkoutsStartedLast7d,
      failedAlertsLast24h,
    };
  }
}
