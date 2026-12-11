import path from 'node:path';
import express from 'express';
import type { AppConfig } from '../config.js';
import type { AppDatabase } from '../db/index.js';
import { scanDomain } from '../scanner/index.js';
import type { ScanReport, ScannerResolvers } from '../scanner/types.js';
import { InvalidDomainError, normalizeDomain } from '../scanner/validate.js';
import { requirePageAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { renderLandingPage } from '../web/landing.js';
import {
  SEO_GUIDES,
  renderGuidePage,
  renderHealthBadgeSvg,
  renderShareableReportPage,
} from '../web/report-and-guides.js';
import {
  ALTERNATIVE_PAGES,
  renderAlternativePage,
  renderBenchmarksPage,
} from '../web/benchmarks-and-alternatives.js';
import { renderBulkCheckPage } from '../web/bulk-check.js';
import { renderBenchmarksOgPng, renderReportOgPng } from '../web/og-image.js';
import { renderAuthPage, renderDashboardPage } from '../web/auth-dashboard.js';

export function createPagesRouter(
  db: AppDatabase,
  config: AppConfig,
  resolvers?: ScannerResolvers,
): express.Router {
  const router = express.Router();
  const publicDir = path.resolve(process.cwd(), 'public');
  router.use('/public', express.static(publicDir, { maxAge: '1h' }));

  router.get('/favicon.ico', (_req, res) => {
    res.status(204).end();
  });

  // RFC 8461 MTA-STS policy file (also served when mta-sts.getdeliverpulse.com points here)
  router.get('/.well-known/mta-sts.txt', (_req, res) => {
    res.setHeader('cache-control', 'public, max-age=3600');
    res
      .type('text/plain; charset=utf-8')
      .send(
        [
          'version: STSv1',
          'mode: testing',
          'mx: feedback-smtp.us-east-1.amazonses.com',
          'mx: *.amazonses.com',
          'max_age: 86400',
          '',
        ].join('\n'),
      );
  });

  router.get('/', (req: AuthenticatedRequest, res) => {
    res.type('html').send(renderLandingPage(config, req.user));
  });

  router.get('/signup', (req: AuthenticatedRequest, res) => {
    if (req.user) {
      res.redirect('/dashboard');
      return;
    }
    const plan = typeof req.query.plan === 'string' ? req.query.plan.trim().toLowerCase() : '';
    const domain = typeof req.query.domain === 'string' ? req.query.domain.trim() : '';
    const email = typeof req.query.email === 'string' ? req.query.email.trim() : '';
    res.type('html').send(renderAuthPage('signup', config, undefined, { plan, domain, email }));
  });

  router.get('/login', (req: AuthenticatedRequest, res) => {
    if (req.user) {
      res.redirect('/dashboard');
      return;
    }
    res.type('html').send(renderAuthPage('login', config));
  });

  router.get('/dashboard', requirePageAuth, (req: AuthenticatedRequest, res) => {
    let notice: string | undefined;
    if (typeof req.query.upgraded === 'string') {
      notice = `Checkout completed for ${req.query.upgraded}. Your subscription activates automatically as soon as Stripe confirms payment.`;
    } else if (typeof req.query.checkout_plan === 'string') {
      notice = `Account created. Click the ${req.query.checkout_plan} upgrade button on the right to finish Stripe Checkout.`;
    } else if (typeof req.query.added === 'string') {
      notice = `${req.query.added} has been added to your workspace and scanned automatically.`;
    } else if (req.query.canceled === '1') {
      notice = 'Checkout canceled. You remain on your current plan.';
    }
    res.type('html').send(renderDashboardPage(req.user!, config, notice));
  });

  router.get('/report/:domain', async (req: AuthenticatedRequest, res) => {
    let hostname: string;
    try {
      hostname = normalizeDomain(String(req.params.domain ?? ''));
    } catch (err) {
      res
        .status(400)
        .type('text/plain')
        .send(err instanceof InvalidDomainError ? err.message : 'Invalid domain.');
      return;
    }

    const forceFresh = req.query.fresh === '1';
    const cached = forceFresh ? null : db.domains.getLatestSnapshotByHostname(hostname);
    let report: ScanReport;
    if (cached && Date.now() - new Date(cached.createdAt).getTime() < 30 * 60_000) {
      report = {
        domain: cached.hostname,
        scannedAt: cached.createdAt,
        durationMs: 0,
        score: cached.score,
        grade: cached.grade,
        mailProvider: cached.mailProvider,
        summary: cached.summary,
        checks: cached.checks,
        fixes: cached.fixes,
      };
    } else {
      report = await scanDomain(hostname, { resolvers });
      db.domains.recordSnapshot({
        domainId: null,
        report,
        diffs: [],
        triggeredBy: 'public',
      });
    }

    res.type('html').send(renderShareableReportPage(report, config, req.user));
  });

  router.get('/api/og/benchmarks.png', (_req, res) => {
    const baseHost = config.baseUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    const png = renderBenchmarksOgPng(baseHost);
    res.setHeader('cache-control', 'public, max-age=3600');
    res.type('image/png').send(png);
  });

  router.get('/api/og/:domain.png', async (req, res) => {
    let hostname: string;
    try {
      hostname = normalizeDomain(String(req.params.domain ?? ''));
    } catch {
      res.status(400).type('text/plain').send('Invalid domain');
      return;
    }

    const cached = db.domains.getLatestSnapshotByHostname(hostname);
    let report: ScanReport;
    if (cached && Date.now() - new Date(cached.createdAt).getTime() < 60 * 60_000) {
      report = {
        domain: cached.hostname,
        scannedAt: cached.createdAt,
        durationMs: 0,
        score: cached.score,
        grade: cached.grade,
        mailProvider: cached.mailProvider,
        summary: cached.summary,
        checks: cached.checks,
        fixes: cached.fixes,
      };
    } else {
      report = await scanDomain(hostname, { resolvers });
      db.domains.recordSnapshot({ domainId: null, report, diffs: [], triggeredBy: 'public' });
    }

    const baseHost = config.baseUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    const png = renderReportOgPng(report, baseHost);
    res.setHeader('cache-control', 'public, max-age=1800');
    res.type('image/png').send(png);
  });

  router.get('/api/badge/:domain.svg', async (req, res) => {
    let hostname: string;
    try {
      hostname = normalizeDomain(String(req.params.domain ?? ''));
    } catch {
      res.status(400).type('text/plain').send('Invalid domain');
      return;
    }

    const cached = db.domains.getLatestSnapshotByHostname(hostname);
    let score: number;
    let grade: string;
    if (cached && Date.now() - new Date(cached.createdAt).getTime() < 60 * 60_000) {
      score = cached.score;
      grade = cached.grade;
    } else {
      const report = await scanDomain(hostname, { resolvers });
      db.domains.recordSnapshot({ domainId: null, report, diffs: [], triggeredBy: 'public' });
      score = report.score;
      grade = report.grade;
    }

    res.setHeader('cache-control', 'public, max-age=1800');
    res.type('image/svg+xml').send(renderHealthBadgeSvg(hostname, score, grade));
  });

  router.get('/benchmarks', (req: AuthenticatedRequest, res) => {
    res.type('html').send(renderBenchmarksPage(config, req.user));
  });

  router.get('/bulk-check', (req: AuthenticatedRequest, res) => {
    res.type('html').send(renderBulkCheckPage(config, req.user));
  });

  router.get('/alternatives/:slug', (req: AuthenticatedRequest, res) => {
    const html = renderAlternativePage(String(req.params.slug ?? ''), config, req.user);
    if (!html) {
      res.status(404).type('text/plain').send('Comparison page not found.');
      return;
    }
    res.type('html').send(html);
  });

  router.get('/guides/:slug', (req: AuthenticatedRequest, res) => {
    const html = renderGuidePage(String(req.params.slug ?? ''), config, req.user);
    if (!html) {
      res.status(404).type('text/plain').send('Guide not found.');
      return;
    }
    res.type('html').send(html);
  });

  router.get('/robots.txt', (_req, res) => {
    res
      .type('text/plain')
      .send(
        `User-agent: *\nAllow: /\nDisallow: /dashboard\nSitemap: ${config.baseUrl}/sitemap.xml\n`,
      );
  });

  router.get('/sitemap.xml', (_req, res) => {
    const urls = [
      `${config.baseUrl}/`,
      `${config.baseUrl}/bulk-check`,
      `${config.baseUrl}/benchmarks`,
      ...Object.keys(ALTERNATIVE_PAGES).map((slug) => `${config.baseUrl}/alternatives/${slug}`),
      ...Object.keys(SEO_GUIDES).map((slug) => `${config.baseUrl}/guides/${slug}`),
    ];
    const items = urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n');
    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`,
      );
  });

  return router;
}
