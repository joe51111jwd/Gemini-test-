import express from 'express';
import type { AppConfig } from '../config.js';
import type { AppDatabase } from '../db/index.js';
import { getPlan } from '../plans.js';
import { scanDomain } from '../scanner/index.js';
import type { ScannerResolvers } from '../scanner/types.js';
import { InvalidDomainError, normalizeDomain, sanitizeDkimSelectors } from '../scanner/validate.js';
import { requireApiAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import type { MonitorRunner } from '../worker/monitor-runner.js';

function csvEscape(value: unknown): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function createDomainAndScanRouter(
  db: AppDatabase,
  config: AppConfig,
  monitor: MonitorRunner,
  resolvers?: ScannerResolvers,
): express.Router {
  const router = express.Router();
  const publicScanLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 20,
    keyPrefix: 'public-scan',
  });

  router.post('/scan', publicScanLimiter, async (req: AuthenticatedRequest, res) => {
    const rawDomain = typeof req.body?.domain === 'string' ? req.body.domain : '';
    const customSelectors = Array.isArray(req.body?.customSelectors)
      ? req.body.customSelectors.filter((v: unknown): v is string => typeof v === 'string')
      : [];

    let hostname: string;
    try {
      hostname = normalizeDomain(rawDomain);
    } catch (err) {
      res.status(400).json({
        error: err instanceof InvalidDomainError ? err.message : 'Invalid domain name.',
      });
      return;
    }

    const report = await scanDomain(hostname, { customSelectors, resolvers });
    db.domains.recordSnapshot({
      domainId: null,
      report,
      diffs: [],
      triggeredBy: 'public',
    });
    db.alerts.trackEvent('public_scan', {
      domain: hostname,
      userId: req.user?.id,
      metadata: { score: report.score, grade: report.grade },
    });

    res.json({
      report,
      reportUrl: `${config.baseUrl}/report/${encodeURIComponent(hostname)}`,
      badgeUrl: `${config.baseUrl}/api/badge/${encodeURIComponent(hostname)}.svg`,
    });
  });

  router.get('/domains', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const domains = db.domains.listByUser(req.user!.id);
    const plan = getPlan(req.user!.plan);
    res.json({
      domains,
      quota: { used: domains.length, max: plan.maxDomains, plan: plan.id },
    });
  });

  router.post('/domains', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const plan = getPlan(user.plan);
    const currentCount = db.domains.countByUser(user.id);
    if (currentCount >= plan.maxDomains) {
      res.status(403).json({
        error: `Your ${plan.name} plan allows up to ${plan.maxDomains} monitored domain${plan.maxDomains === 1 ? '' : 's'}. Upgrade to monitor more.`,
        upgradeRequired: true,
      });
      return;
    }

    const rawDomain = typeof req.body?.domain === 'string' ? req.body.domain : '';
    const selectors = sanitizeDkimSelectors(
      Array.isArray(req.body?.customDkimSelectors)
        ? req.body.customDkimSelectors.filter((s: unknown): s is string => typeof s === 'string')
        : typeof req.body?.customDkimSelectors === 'string'
          ? req.body.customDkimSelectors.split(',')
          : [],
    );

    let hostname: string;
    try {
      hostname = normalizeDomain(rawDomain);
    } catch (err) {
      res.status(400).json({
        error: err instanceof InvalidDomainError ? err.message : 'Invalid domain name.',
      });
      return;
    }

    if (db.domains.findByUserAndHostname(user.id, hostname)) {
      res.status(409).json({ error: `${hostname} is already being monitored.` });
      return;
    }

    const domain = db.domains.addDomain({
      userId: user.id,
      hostname,
      customDkimSelectors: selectors,
      checkIntervalMinutes: plan.checkIntervalMinutes,
    });

    const outcome = await monitor.scanMonitoredDomain(domain, 'manual');
    const updated = db.domains.findByIdForUser(domain.id, user.id)!;
    res.status(201).json({ domain: updated, latestSnapshot: outcome.snapshot });
  });

  router.post('/domains/bulk', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const plan = getPlan(user.plan);
    if (!plan.bulkCsvImport) {
      res.status(403).json({
        error: 'Bulk CSV domain import requires the Growth or Agency plan.',
        upgradeRequired: true,
      });
      return;
    }

    const rawList = typeof req.body?.domains === 'string' ? req.body.domains : '';
    const entries = rawList
      .split(/[\r\n,;]+/)
      .map((s: string) => s.trim())
      .filter(Boolean)
      .slice(0, 250);

    const added: string[] = [];
    const skipped: Array<{ input: string; reason: string }> = [];
    let currentCount = db.domains.countByUser(user.id);

    for (const raw of entries) {
      if (currentCount >= plan.maxDomains) {
        skipped.push({ input: raw, reason: `Plan limit reached (${plan.maxDomains} domains).` });
        continue;
      }
      try {
        const hostname = normalizeDomain(raw);
        if (db.domains.findByUserAndHostname(user.id, hostname)) {
          skipped.push({ input: raw, reason: 'Already monitored.' });
          continue;
        }
        db.domains.addDomain({
          userId: user.id,
          hostname,
          customDkimSelectors: [],
          checkIntervalMinutes: plan.checkIntervalMinutes,
        });
        currentCount += 1;
        added.push(hostname);
      } catch (err) {
        skipped.push({
          input: raw,
          reason: err instanceof Error ? err.message : 'Invalid domain.',
        });
      }
    }

    res.status(201).json({ added, skipped, totalMonitored: currentCount });
  });

  router.patch('/domains/:id', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id ?? '');
    const patch: { customDkimSelectors?: string[]; paused?: boolean } = {};
    if (Array.isArray(req.body?.customDkimSelectors)) {
      patch.customDkimSelectors = sanitizeDkimSelectors(
        req.body.customDkimSelectors.filter((s: unknown): s is string => typeof s === 'string'),
      );
    }
    if (typeof req.body?.paused === 'boolean') {
      patch.paused = req.body.paused;
    }
    const updated = db.domains.updateDomain(id, req.user!.id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Domain not found.' });
      return;
    }
    res.json({ domain: updated });
  });

  router.delete('/domains/:id', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id ?? '');
    const removed = db.domains.deleteDomain(id, req.user!.id);
    if (!removed) {
      res.status(404).json({ error: 'Domain not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  router.post('/domains/:id/scan', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id ?? '');
    const domain = db.domains.findByIdForUser(id, req.user!.id);
    if (!domain) {
      res.status(404).json({ error: 'Domain not found.' });
      return;
    }
    const outcome = await monitor.scanMonitoredDomain(domain, 'manual');
    const updated = db.domains.findByIdForUser(domain.id, req.user!.id)!;
    res.json({
      domain: updated,
      snapshot: outcome.snapshot,
      alertsSent: outcome.alertsSent,
      alertsSkipped: outcome.alertsSkipped,
      alertsFailed: outcome.alertsFailed,
    });
  });

  router.get('/domains/:id/snapshots', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id ?? '');
    const domain = db.domains.findByIdForUser(id, req.user!.id);
    if (!domain) {
      res.status(404).json({ error: 'Domain not found.' });
      return;
    }
    const snapshots = db.domains.listSnapshotsForDomain(domain.id, 30);
    res.json({ domain, snapshots });
  });

  router.get('/domains/:id/export', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id ?? '');
    const domain = db.domains.findByIdForUser(id, req.user!.id);
    if (!domain) {
      res.status(404).json({ error: 'Domain not found.' });
      return;
    }
    const snapshots = db.domains.listSnapshotsForDomain(domain.id, 50);
    const format = req.query.format === 'csv' ? 'csv' : 'json';

    if (format === 'csv') {
      const header = 'scanned_at,hostname,score,grade,mail_provider,diffs_count,summary';
      const rows = snapshots.map((s) =>
        [
          csvEscape(s.createdAt),
          csvEscape(s.hostname),
          s.score,
          csvEscape(s.grade),
          csvEscape(s.mailProvider),
          s.diffs.length,
          csvEscape(s.summary),
        ].join(','),
      );
      res.setHeader('content-type', 'text/csv; charset=utf-8');
      res.setHeader(
        'content-disposition',
        `attachment; filename="deliverpulse-${domain.hostname}.csv"`,
      );
      res.send([header, ...rows].join('\n'));
      return;
    }

    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader(
      'content-disposition',
      `attachment; filename="deliverpulse-${domain.hostname}.json"`,
    );
    res.json({ domain, exportedAt: new Date().toISOString(), snapshots });
  });

  return router;
}
