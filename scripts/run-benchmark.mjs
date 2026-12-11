#!/usr/bin/env node
/**
 * Runs a real live DeliverPulse DNS/SSL/DNSBL benchmark across 50 public B2B SaaS
 * and developer domains and writes empirical results to src/web/benchmark-data.json.
 * Zero mock data: every score, SPF lookup count, and DMARC policy comes from live DNS/TLS.
 */

import fs from 'node:fs';
import path from 'node:path';
import { scanDomain } from '../dist/scanner/index.js';

const SAAS_DOMAINS = [
  'stripe.com',
  'github.com',
  'linear.app',
  'vercel.com',
  'supabase.com',
  'posthog.com',
  'notion.so',
  'figma.com',
  'retool.com',
  'airtable.com',
  'zapier.com',
  'hubspot.com',
  'brex.com',
  'ramp.com',
  'plaid.com',
  'sentry.io',
  'datadoghq.com',
  'cloudflare.com',
  'render.com',
  'fly.io',
  'resend.com',
  'cal.com',
  'dub.co',
  'clerk.com',
  'neon.tech',
  'turso.tech',
  'planetscale.com',
  'railway.app',
  'loom.com',
  'intercom.com',
  'zendesk.com',
  'atlassian.com',
  'gitlab.com',
  'circleci.com',
  'hashicorp.com',
  'launchdarkly.com',
  'segment.com',
  'mixpanel.com',
  'amplitude.com',
  'algolia.com',
  'twilio.com',
  'sendgrid.com',
  'mailgun.com',
  'postmarkapp.com',
  'webflow.com',
  'framer.com',
  'gumroad.com',
  'lemonsqueezy.com',
  'paddle.com',
  'beehiiv.com',
];

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;

  async function next() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => next()));
  return results;
}

console.log(`Scanning ${SAAS_DOMAINS.length} real B2B SaaS domains live...`);
const started = Date.now();

const rows = await runWithConcurrency(SAAS_DOMAINS, 6, async (domain) => {
  const report = await scanDomain(domain);
  const spf = report.checks.find((c) => c.key === 'spf');
  const dmarc = report.checks.find((c) => c.key === 'dmarc');
  const dkim = report.checks.find((c) => c.key === 'dkim');
  const mtaSts = report.checks.find((c) => c.key === 'mta_sts');
  const bimi = report.checks.find((c) => c.key === 'bimi');
  const ssl = report.checks.find((c) => c.key === 'ssl');
  const dnsbl = report.checks.find((c) => c.key === 'dnsbl');

  return {
    domain: report.domain,
    score: report.score,
    grade: report.grade,
    mailProvider: report.mailProvider,
    spfStatus: spf?.status ?? 'fail',
    spfLookups: typeof spf?.details?.dnsLookups === 'number' ? spf.details.dnsLookups : 0,
    dmarcPolicy: typeof dmarc?.details?.policy === 'string' ? dmarc.details.policy : 'missing',
    dmarcStatus: dmarc?.status ?? 'fail',
    dkimFound: dkim?.status === 'pass',
    mtaStsActive: mtaSts?.status === 'pass',
    bimiActive: bimi?.status === 'pass',
    sslDaysRemaining:
      typeof ssl?.details?.daysRemaining === 'number' ? ssl.details.daysRemaining : null,
    dnsblClean: dnsbl?.status === 'pass',
    criticalIssuesCount: report.checks.filter((c) => c.status === 'fail').length,
  };
});

rows.sort((a, b) => a.score - b.score || a.domain.localeCompare(b.domain));

const total = rows.length;
const avgScore = Math.round((rows.reduce((s, r) => s + r.score, 0) / total) * 10) / 10;
const spfNearOrOverLimit = rows.filter((r) => r.spfLookups >= 9).length;
const spfOverLimit = rows.filter((r) => r.spfLookups > 10).length;
const spfMissing = rows.filter((r) => r.spfStatus === 'fail' && r.spfLookups === 0).length;
const dmarcReject = rows.filter((r) => r.dmarcPolicy === 'reject').length;
const dmarcQuarantine = rows.filter((r) => r.dmarcPolicy === 'quarantine').length;
const dmarcNone = rows.filter((r) => r.dmarcPolicy === 'none').length;
const dmarcMissing = rows.filter((r) => r.dmarcPolicy === 'missing').length;
const dkimDetected = rows.filter((r) => r.dkimFound).length;
const mtaStsActive = rows.filter((r) => r.mtaStsActive).length;
const bimiActive = rows.filter((r) => r.bimiActive).length;
const gradeA = rows.filter((r) => r.grade === 'A+' || r.grade === 'A').length;
const below80 = rows.filter((r) => r.score < 80).length;

const payload = {
  generatedAt: new Date().toISOString(),
  durationMs: Date.now() - started,
  totalDomains: total,
  summary: {
    avgScore,
    gradeACount: gradeA,
    below80Count: below80,
    spfNearOrOverLimit,
    spfOverLimit,
    spfMissing,
    dmarcReject,
    dmarcQuarantine,
    dmarcNone,
    dmarcMissing,
    dkimDetected,
    mtaStsActive,
    bimiActive,
  },
  domains: rows,
};

const outPath = path.resolve(process.cwd(), 'src', 'web', 'benchmark-data.json');
fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

console.log(`Completed in ${payload.durationMs} ms -> ${outPath}`);
console.log(JSON.stringify(payload.summary, null, 2));
console.log('\nLowest 10 scoring SaaS domains:');
for (const r of rows.slice(0, 10)) {
  console.log(
    `  ${r.domain.padEnd(20)} score=${String(r.score).padStart(3)} (${r.grade}) spf=${r.spfLookups}/10 (${r.spfStatus}) dmarc=${r.dmarcPolicy} provider=${r.mailProvider}`,
  );
}
