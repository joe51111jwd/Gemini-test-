import express from 'express';
import type { AppConfig } from '../config.js';
import type { AppDatabase } from '../db/index.js';
import { scanDomain } from '../scanner/index.js';
import type { ScannerResolvers } from '../scanner/types.js';
import { normalizeDomain } from '../scanner/validate.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rate-limit.js';

const MAX_PUBLIC_BULK_DOMAINS = 5;

function parseDomainInputs(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((v): v is string => typeof v === 'string').map((s) => s.trim());
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[\r\n,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function createBulkScanRouter(
  db: AppDatabase,
  config: AppConfig,
  resolvers?: ScannerResolvers,
): express.Router {
  const router = express.Router();
  const bulkLimiter = createRateLimiter({
    windowMs: 15 * 60_000,
    max: 10,
    keyPrefix: 'public-bulk-scan',
  });

  router.post('/scan/bulk', bulkLimiter, async (req: AuthenticatedRequest, res) => {
    const rawInputs = parseDomainInputs(req.body?.domains);
    if (rawInputs.length === 0) {
      res.status(400).json({ error: 'Enter 1 to 5 domains separated by commas or new lines.' });
      return;
    }

    const valid: string[] = [];
    const invalid: Array<{ input: string; error: string }> = [];
    const seen = new Set<string>();
    let truncated = false;

    for (const raw of rawInputs.slice(0, 25)) {
      try {
        const clean = normalizeDomain(raw);
        if (seen.has(clean)) continue;
        seen.add(clean);
        if (valid.length >= MAX_PUBLIC_BULK_DOMAINS) {
          truncated = true;
          continue;
        }
        valid.push(clean);
      } catch (err) {
        invalid.push({
          input: raw,
          error: err instanceof Error ? err.message : 'Invalid domain.',
        });
      }
    }

    if (valid.length === 0) {
      res.status(400).json({
        error: 'No valid public domains found in your input.',
        invalid,
      });
      return;
    }

    const results = await Promise.all(
      valid.map(async (domain) => {
        const report = await scanDomain(domain, { resolvers });
        db.domains.recordSnapshot({
          domainId: null,
          report,
          diffs: [],
          triggeredBy: 'public',
        });
        db.alerts.trackEvent('public_scan', {
          domain,
          userId: req.user?.id,
          metadata: { score: report.score, grade: report.grade, source: 'bulk' },
        });

        const spf = report.checks.find((c) => c.key === 'spf');
        const dmarc = report.checks.find((c) => c.key === 'dmarc');
        const dnsbl = report.checks.find((c) => c.key === 'dnsbl');
        const ssl = report.checks.find((c) => c.key === 'ssl');
        const criticalChecks = report.checks.filter((c) => c.status === 'fail');

        return {
          domain: report.domain,
          score: report.score,
          grade: report.grade,
          mailProvider: report.mailProvider,
          spfLookups: typeof spf?.details?.lookupCount === 'number' ? spf.details.lookupCount : 0,
          dmarcPolicy: typeof dmarc?.details?.policy === 'string' ? dmarc.details.policy : 'none',
          dnsblClean: dnsbl ? dnsbl.status === 'pass' : true,
          sslDaysRemaining:
            typeof ssl?.details?.daysRemaining === 'number' ? ssl.details.daysRemaining : null,
          criticalCount: criticalChecks.length,
          topFix: report.fixes[0]?.title ?? null,
          reportUrl: `${config.baseUrl}/report/${encodeURIComponent(report.domain)}`,
          badgeUrl: `${config.baseUrl}/api/badge/${encodeURIComponent(report.domain)}.svg`,
        };
      }),
    );

    results.sort((a, b) => a.score - b.score);

    const avgScore =
      Math.round((results.reduce((sum, r) => sum + r.score, 0) / results.length) * 10) / 10;

    res.json({
      scannedCount: results.length,
      avgScore,
      truncated,
      maxFreeDomains: MAX_PUBLIC_BULK_DOMAINS,
      invalid,
      results,
    });
  });

  return router;
}
