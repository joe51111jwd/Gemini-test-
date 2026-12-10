import express from 'express';
import type { AppConfig } from '../config.js';
import type { AppDatabase } from '../db/index.js';
import { timingSafeEqualStr } from '../auth/crypto.js';
import { scanDomain } from '../scanner/index.js';
import type { ScannerResolvers } from '../scanner/types.js';
import { normalizeDomain } from '../scanner/validate.js';
import type { StripeBillingService } from '../billing/stripe-service.js';
import type { MonitorRunner } from '../worker/monitor-runner.js';

export function createAdminRouter(
  db: AppDatabase,
  config: AppConfig,
  billing: StripeBillingService,
  monitor: MonitorRunner,
  resolvers?: ScannerResolvers,
): express.Router {
  const router = express.Router();

  router.use((req, res, next) => {
    if (!config.adminApiKey || config.adminApiKey.length < 16) {
      res.status(503).json({
        error: 'ADMIN_API_KEY is not configured on this server.',
      });
      return;
    }
    const provided = req.header('x-admin-key') ?? '';
    if (!provided || !timingSafeEqualStr(provided, config.adminApiKey)) {
      res.status(401).json({ error: 'Invalid or missing X-Admin-Key header.' });
      return;
    }
    next();
  });

  router.get('/metrics', (_req, res) => {
    const metrics = db.alerts.getBusinessMetrics();
    res.json({
      ...metrics,
      integrations: {
        stripeConfigured: billing.isConfigured(),
        resendConfigured: Boolean(config.resendApiKey),
        baseUrl: config.baseUrl,
      },
    });
  });

  router.post('/audit-batch', async (req, res) => {
    const rawDomains = Array.isArray(req.body?.domains)
      ? req.body.domains.filter((d: unknown): d is string => typeof d === 'string')
      : [];

    if (rawDomains.length === 0) {
      res.status(400).json({ error: 'Provide a non-empty JSON array of domains.' });
      return;
    }

    const unique: string[] = [];
    const invalid: Array<{ input: string; error: string }> = [];
    const seen = new Set<string>();

    for (const raw of rawDomains.slice(0, 20)) {
      try {
        const clean = normalizeDomain(raw);
        if (!seen.has(clean)) {
          seen.add(clean);
          unique.push(clean);
        }
      } catch (err) {
        invalid.push({
          input: raw,
          error: err instanceof Error ? err.message : 'Invalid domain',
        });
      }
    }

    const audits = await Promise.all(
      unique.map(async (domain) => {
        const report = await scanDomain(domain, { resolvers });
        db.domains.recordSnapshot({
          domainId: null,
          report,
          diffs: [],
          triggeredBy: 'batch',
        });
        const criticalChecks = report.checks
          .filter((c) => c.status === 'fail')
          .map((c) => ({ key: c.key, summary: c.summary }));
        return {
          domain: report.domain,
          score: report.score,
          grade: report.grade,
          mailProvider: report.mailProvider,
          criticalCount: criticalChecks.length,
          criticalChecks,
          topFix: report.fixes[0] ?? null,
          reportUrl: `${config.baseUrl}/report/${encodeURIComponent(report.domain)}`,
          badgeUrl: `${config.baseUrl}/api/badge/${encodeURIComponent(report.domain)}.svg`,
        };
      }),
    );

    // Sort lowest health score first so Grok bot spots highest-urgency prospects immediately
    audits.sort((a, b) => a.score - b.score);

    res.json({
      auditedCount: audits.length,
      invalid,
      audits,
    });
  });

  router.post('/run-monitors', async (_req, res) => {
    const summary = await monitor.runDueDomains(50);
    res.json(summary);
  });

  return router;
}
