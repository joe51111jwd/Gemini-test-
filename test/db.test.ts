import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../src/db/connection.js';
import { UsersRepository } from '../src/db/users-repo.js';
import { DomainsRepository } from '../src/db/domains-repo.js';
import { AlertsAndAnalyticsRepository } from '../src/db/alerts-analytics-repo.js';
import type { ScanReport } from '../src/scanner/types.js';

const SAMPLE_REPORT: ScanReport = {
  domain: 'acme.com',
  scannedAt: '2026-12-10T20:00:00.000Z',
  durationMs: 120,
  score: 90,
  grade: 'A',
  mailProvider: 'Google Workspace',
  summary: 'Core mail auth works.',
  checks: [],
  fixes: [],
};

describe('SQLite schema migrations and repositories', () => {
  it('migrates cleanly, creates user with default email channel, and syncs subscription plan', () => {
    const db = openDatabase(':memory:');
    try {
      const users = new UsersRepository(db);
      const domains = new DomainsRepository(db);
      const alerts = new AlertsAndAnalyticsRepository(db);

      const user = users.createUser('Founder@Acme.com', 'scrypt-hash');
      assert.equal(user.email, 'founder@acme.com');
      assert.equal(user.plan, 'free');

      const channels = alerts.listChannels(user.id);
      assert.equal(channels.length, 1);
      assert.equal(channels[0]?.type, 'email');
      assert.equal(channels[0]?.target, 'founder@acme.com');

      const dom = domains.addDomain({
        userId: user.id,
        hostname: 'acme.com',
        customDkimSelectors: ['k1'],
        checkIntervalMinutes: 10080,
      });
      assert.equal(dom.checkIntervalMinutes, 10080);

      // Upgrading plan atomically updates check interval on existing domains (Agency = 15 min)
      const upgraded = users.syncSubscription({
        userId: user.id,
        plan: 'growth',
        stripeCustomerId: 'cus_test_1',
        stripeSubscriptionId: 'sub_test_1',
        subscriptionStatus: 'active',
        currentPeriodEnd: '2027-01-10T00:00:00.000Z',
      });
      assert.equal(upgraded?.plan, 'growth');

      const refreshedDom = domains.findByIdForUser(dom.id, user.id);
      assert.equal(refreshedDom?.checkIntervalMinutes, 15);

      // Metrics strictly reflect active DB subscriptions
      const metrics = alerts.getBusinessMetrics();
      assert.equal(metrics.mrrUsd, 399);
      assert.equal(metrics.activePaidSubscribers, 1);
      assert.equal(metrics.subscribersByPlan.growth, 1);
    } finally {
      db.close();
    }
  });

  it('records snapshots, advances next_check_at, and reports 0 MRR when no paid subscriptions exist', () => {
    const db = openDatabase(':memory:');
    try {
      const users = new UsersRepository(db);
      const domains = new DomainsRepository(db);
      const alerts = new AlertsAndAnalyticsRepository(db);

      const user = users.createUser('ops@startup.io', 'hash');
      const dom = domains.addDomain({
        userId: user.id,
        hostname: 'acme.com',
        customDkimSelectors: [],
        checkIntervalMinutes: 60,
      });

      assert.equal(domains.listDueDomains(10).length, 1);

      const snap = domains.recordSnapshot({
        domainId: dom.id,
        report: SAMPLE_REPORT,
        diffs: [],
        triggeredBy: 'scheduled',
        checkIntervalMinutes: 60,
      });
      assert.equal(snap.score, 90);
      assert.equal(domains.listDueDomains(10).length, 0);
      assert.equal(domains.getLatestSnapshotByHostname('acme.com')?.id, snap.id);

      const metrics = alerts.getBusinessMetrics();
      assert.equal(metrics.mrrUsd, 0);
      assert.equal(metrics.activePaidSubscribers, 0);
    } finally {
      db.close();
    }
  });
});
