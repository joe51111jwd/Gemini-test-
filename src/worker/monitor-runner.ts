import type { AppConfig } from '../config.js';
import type { AppDatabase } from '../db/index.js';
import type { DomainRecord, SnapshotRecord } from '../db/types.js';
import { scanDomain } from '../scanner/index.js';
import type { ScannerResolvers } from '../scanner/types.js';
import { diffSnapshots } from './differ.js';
import type { AlertDispatcher } from './alerter.js';

export interface MonitorSweepResult {
  checked: number;
  alertsSent: number;
  alertsSkipped: number;
  alertsFailed: number;
  errors: string[];
}

export class MonitorRunner {
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly config: AppConfig,
    private readonly db: AppDatabase,
    private readonly alerter: AlertDispatcher,
    private readonly resolvers?: ScannerResolvers,
  ) {}

  async scanMonitoredDomain(
    domain: DomainRecord,
    triggeredBy: 'manual' | 'scheduled',
  ): Promise<{
    snapshot: SnapshotRecord;
    alertsSent: number;
    alertsSkipped: number;
    alertsFailed: number;
  }> {
    const previous = this.db.domains.getLatestSnapshotForDomain(domain.id);
    const report = await scanDomain(domain.hostname, {
      customSelectors: domain.customDkimSelectors,
      resolvers: this.resolvers,
    });
    const diffs = diffSnapshots(previous, report);

    const snapshot = this.db.domains.recordSnapshot({
      domainId: domain.id,
      report,
      diffs,
      triggeredBy,
      checkIntervalMinutes: domain.checkIntervalMinutes,
    });

    let alertsSent = 0;
    let alertsSkipped = 0;
    let alertsFailed = 0;

    const actionable = diffs.filter((d) => d.severity === 'critical' || d.severity === 'warning');
    if (actionable.length > 0) {
      const severity = actionable.some((d) => d.severity === 'critical') ? 'critical' : 'warning';
      const title = `${domain.hostname}: ${actionable[0]!.message}`;
      const channels = this.db.alerts.listChannels(domain.userId).filter((c) => c.enabled);

      for (const channel of channels) {
        const result = await this.alerter.dispatch(channel, {
          severity,
          title,
          domain: domain.hostname,
          report,
          diffs: actionable,
        });
        this.db.alerts.recordAlertEvent({
          userId: domain.userId,
          domainId: domain.id,
          snapshotId: snapshot.id,
          channelId: channel.id,
          severity,
          title,
          payload: { diffs: actionable, score: report.score, grade: report.grade },
          status: result.status,
          errorMessage: result.errorMessage,
        });
        if (result.status === 'sent') alertsSent += 1;
        else if (result.status === 'skipped') alertsSkipped += 1;
        else alertsFailed += 1;
      }
    }

    return { snapshot, alertsSent, alertsSkipped, alertsFailed };
  }

  async runDueDomains(limit = 25): Promise<MonitorSweepResult> {
    const summary: MonitorSweepResult = {
      checked: 0,
      alertsSent: 0,
      alertsSkipped: 0,
      alertsFailed: 0,
      errors: [],
    };
    const due = this.db.domains.listDueDomains(limit);
    for (const domain of due) {
      try {
        const outcome = await this.scanMonitoredDomain(domain, 'scheduled');
        summary.checked += 1;
        summary.alertsSent += outcome.alertsSent;
        summary.alertsSkipped += outcome.alertsSkipped;
        summary.alertsFailed += outcome.alertsFailed;
      } catch (err) {
        summary.errors.push(
          `${domain.hostname}: ${err instanceof Error ? err.message : 'scan failed'}`,
        );
      }
    }
    return summary;
  }

  start(): void {
    if (this.timer || !this.config.enableMonitorWorker) return;
    this.timer = setInterval(() => {
      if (this.running) return;
      this.running = true;
      this.runDueDomains()
        .then((res) => {
          if (res.checked > 0 || res.errors.length > 0) {
            console.log('Monitor sweep completed:', JSON.stringify(res));
          }
        })
        .catch((err) => {
          console.error('Monitor sweep error:', err);
        })
        .finally(() => {
          this.running = false;
        });
    }, this.config.monitorPollIntervalMs);
    this.timer.unref();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
