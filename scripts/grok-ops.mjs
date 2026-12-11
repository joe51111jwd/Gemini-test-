#!/usr/bin/env node
/**
 * Grok Bot Ops CLI for DeliverPulse.
 * Usage:
 *   DELIVERPULSE_URL=https://yourdomain.com ADMIN_API_KEY=... node scripts/grok-ops.mjs metrics
 *   DELIVERPULSE_URL=https://yourdomain.com ADMIN_API_KEY=... node scripts/grok-ops.mjs audit acme.com example.io
 *   DELIVERPULSE_URL=https://yourdomain.com ADMIN_API_KEY=... node scripts/grok-ops.mjs outreach [--type=founder|agency|devops] [--max-score=75] domain1.com domain2.io
 *   DELIVERPULSE_URL=https://yourdomain.com ADMIN_API_KEY=... node scripts/grok-ops.mjs smoke [--allow-unconfigured]
 *   DELIVERPULSE_URL=https://yourdomain.com ADMIN_API_KEY=... node scripts/grok-ops.mjs run-monitors
 */

const baseUrl = (process.env.DELIVERPULSE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const adminKey = process.env.ADMIN_API_KEY || '';
const [command, ...rawArgs] = process.argv.slice(2);

if (!adminKey) {
  console.error('Error: set ADMIN_API_KEY in your environment (never commit it to git).');
  process.exit(1);
}

async function callAdmin(path, method = 'GET', body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-admin-key': adminKey,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`HTTP ${res.status}: ${text}`);
    process.exit(1);
  }
  return JSON.parse(text);
}

function parseFlagsAndPositionals(args) {
  const flags = {};
  const positionals = [];
  for (const arg of args) {
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq > 2) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        flags[arg.slice(2)] = true;
      }
    } else {
      positionals.push(arg);
    }
  }
  return { flags, positionals };
}

function buildOutreachDraft(audit, opts) {
  const { mode, sender, address } = opts;
  const issueSummaries = (audit.criticalChecks || []).map(
    (c) => `${c.key.toUpperCase()}: ${c.summary}`,
  );
  const primaryIssue =
    issueSummaries[0] ||
    (audit.topFix
      ? audit.topFix.title
      : `Deliverability score ${audit.score}/100 (${audit.grade})`);
  const footer = [
    'Best,',
    `${sender} | ${baseUrl}`,
    address,
    'Reply "stop" and we will never email you again.',
  ].join('\n');

  if (mode === 'agency') {
    const issueLine =
      issueSummaries.length > 0
        ? `Your own domain (${audit.domain}) currently scores ${audit.score}/100 (${audit.grade}) and flags: ${primaryIssue}.`
        : `We ran a live check on ${audit.domain} (${audit.score}/100, Grade ${audit.grade}) so you can see the exact report layout you can share with clients.`;
    return {
      domain: audit.domain,
      score: audit.score,
      grade: audit.grade,
      criticalCount: audit.criticalCount,
      reportUrl: audit.reportUrl,
      subject: `Monitor ${audit.domain} + up to 150 client domains from $2.66/domain`,
      body: [
        `Hi ${audit.domain} team,`,
        '',
        'Agencies managing 20 to 500 sending domains lose entire outbound campaigns when a single SPF include, DKIM selector, SSL cert, or SpamCop/Barracuda DNSBL listing breaks silently.',
        '',
        issueLine,
        '',
        `Live report (with 1-click "Print / Save Client PDF"): ${audit.reportUrl}`,
        `Free 5-client bulk checker: ${baseUrl}/bulk-check`,
        '',
        'DeliverPulse lets you bulk CSV-import up to 150 client domains (Agency, $399/mo, 15-min checks + API) or 500 domains (Scale, $799/mo) with instant Slack, Discord, and webhook drift alerts.',
        '',
        footer,
      ].join('\n'),
    };
  }

  if (mode === 'devops') {
    return {
      domain: audit.domain,
      score: audit.score,
      grade: audit.grade,
      criticalCount: audit.criticalCount,
      reportUrl: audit.reportUrl,
      subject: `DNS deliverability check on ${audit.domain} (${audit.score}/100, ${audit.grade})`,
      body: [
        `Hi ${audit.domain} engineering team,`,
        '',
        `A live DNS-over-HTTPS + TLS audit on ${audit.domain} scored ${audit.score}/100 (${audit.grade}) and flagged: ${primaryIssue}.`,
        '',
        `Full breakdown with copy-paste DNS fix records (no signup required): ${audit.reportUrl}`,
        '',
        'DeliverPulse monitors SPF (RFC 7208 10-lookup recursion), DMARC, DKIM, MX, MTA-STS, BIMI, DNSBL blacklists, and SSL expiry continuously, sending signed HMAC webhooks, Slack, or Discord diffs when any record mutates. Starts free (1 domain); paid plans from $149/mo self-serve.',
        '',
        footer,
      ].join('\n'),
    };
  }

  return {
    domain: audit.domain,
    score: audit.score,
    grade: audit.grade,
    criticalCount: audit.criticalCount,
    reportUrl: audit.reportUrl,
    subject: `Quick heads-up on ${audit.domain} email auth (${primaryIssue.slice(0, 64)})`,
    body: [
      `Hi ${audit.domain} team,`,
      '',
      `Ran a quick public DNS deliverability check on ${audit.domain} and noticed a real delivery risk (score ${audit.score}/100, Grade ${audit.grade}): ${primaryIssue}.`,
      '',
      `Here is the free live report with the exact copy-paste DNS fix (no signup needed): ${audit.reportUrl}`,
      '',
      'If you want automatic Slack or email alerts whenever SPF, DMARC, DKIM, blacklists, or SSL drift again, DeliverPulse monitors 1 domain free and up to 25 domains hourly for $149/mo.',
      '',
      footer,
    ].join('\n'),
  };
}

async function runSmoke(flags) {
  const allowUnconfigured = Boolean(flags['allow-unconfigured']);
  const checks = [];

  const healthRes = await fetch(`${baseUrl}/api/health`);
  const healthBody = await healthRes.json().catch(() => ({}));
  checks.push({
    name: 'GET /api/health',
    ok: healthRes.ok && healthBody.status === 'ok' && healthBody.service === 'deliverpulse',
    status: healthRes.status,
    stripeConfigured: Boolean(healthBody.stripeConfigured),
    resendConfigured: Boolean(healthBody.resendConfigured),
  });

  if (!allowUnconfigured) {
    checks.push({
      name: 'Production Stripe configured',
      ok: Boolean(healthBody.stripeConfigured),
      detail: healthBody.stripeConfigured ? 'ready' : 'Set STRIPE_SECRET_KEY + price IDs',
    });
    checks.push({
      name: 'Production Resend configured',
      ok: Boolean(healthBody.resendConfigured),
      detail: healthBody.resendConfigured ? 'ready' : 'Set RESEND_API_KEY',
    });
  }

  const publicPaths = [
    '/',
    '/bulk-check',
    '/benchmarks',
    '/alternatives/mxtoolbox',
    '/alternatives/easydmarc',
    '/guides/spf-10-lookup-limit',
    '/robots.txt',
    '/sitemap.xml',
  ];
  for (const p of publicPaths) {
    const res = await fetch(`${baseUrl}${p}`);
    checks.push({ name: `GET ${p}`, ok: res.status === 200, status: res.status });
  }

  const metrics = await callAdmin('/api/admin/metrics', 'GET');
  checks.push({
    name: 'GET /api/admin/metrics',
    ok: typeof metrics.mrrUsd === 'number' && typeof metrics.totalUsers === 'number',
    mrrUsd: metrics.mrrUsd,
    totalUsers: metrics.totalUsers,
  });

  let selfAudit = null;
  const host = new URL(baseUrl).hostname.toLowerCase();
  if (host !== 'localhost' && host !== '127.0.0.1' && !host.endsWith('.local')) {
    const batch = await callAdmin('/api/admin/audit-batch', 'POST', { domains: [host] });
    selfAudit = batch.audits?.[0] ?? null;
    checks.push({
      name: `Self-audit ${host}`,
      ok: Boolean(selfAudit && selfAudit.score >= 85),
      score: selfAudit?.score ?? null,
      grade: selfAudit?.grade ?? null,
    });
  }

  const ok = checks.every((c) => c.ok);
  console.log(JSON.stringify({ ok, baseUrl, checks, metrics, selfAudit }, null, 2));
  if (!ok) process.exit(1);
}

if (command === 'metrics') {
  const data = await callAdmin('/api/admin/metrics', 'GET');
  console.log(JSON.stringify(data, null, 2));
} else if (command === 'audit') {
  const { positionals } = parseFlagsAndPositionals(rawArgs);
  if (positionals.length === 0) {
    console.error('Usage: node scripts/grok-ops.mjs audit domain1.com domain2.io ...');
    process.exit(1);
  }
  const data = await callAdmin('/api/admin/audit-batch', 'POST', { domains: positionals });
  console.log(JSON.stringify(data, null, 2));
} else if (command === 'outreach') {
  const { flags, positionals } = parseFlagsAndPositionals(rawArgs);
  if (positionals.length === 0) {
    console.error(
      'Usage: node scripts/grok-ops.mjs outreach [--type=founder|agency|devops] [--max-score=75] domain1.com ...',
    );
    process.exit(1);
  }
  const mode = flags.type === 'agency' || flags.type === 'devops' ? String(flags.type) : 'founder';
  const maxScore = Number.isFinite(Number(flags['max-score'])) ? Number(flags['max-score']) : 75;
  const sender = typeof flags.sender === 'string' ? flags.sender : 'DeliverPulse Team';
  const address =
    typeof flags.address === 'string'
      ? flags.address
      : '[Insert business mailing address required by CAN-SPAM]';

  const batch = await callAdmin('/api/admin/audit-batch', 'POST', { domains: positionals });
  const qualified = (batch.audits || []).filter((a) =>
    mode === 'agency' ? true : a.score <= maxScore || a.criticalCount > 0,
  );
  const drafts = qualified.map((a) => buildOutreachDraft(a, { mode, sender, address }));

  console.log(
    JSON.stringify(
      {
        mode,
        baseUrl,
        auditedCount: batch.auditedCount,
        qualifiedCount: drafts.length,
        skippedHealthyCount: (batch.audits || []).length - drafts.length,
        invalid: batch.invalid || [],
        drafts,
      },
      null,
      2,
    ),
  );
} else if (command === 'smoke') {
  const { flags } = parseFlagsAndPositionals(rawArgs);
  await runSmoke(flags);
} else if (command === 'run-monitors') {
  const data = await callAdmin('/api/admin/run-monitors', 'POST');
  console.log(JSON.stringify(data, null, 2));
} else {
  console.error(
    'Commands: metrics | audit <domains...> | outreach <domains...> | smoke | run-monitors',
  );
  process.exit(1);
}
