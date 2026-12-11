import type { AppConfig } from '../config.js';
import type { UserRecord } from '../db/types.js';
import type { ScanReport } from '../scanner/types.js';
import { esc, renderLayout } from './html.js';
import { renderScoreRingSvg, renderSpfLookupMeter } from './ui-components.js';

export function renderShareableReportPage(
  report: ScanReport,
  config: AppConfig,
  user?: UserRecord,
): string {
  const badgeUrl = `${config.baseUrl}/api/badge/${encodeURIComponent(report.domain)}.svg`;
  const reportUrl = `${config.baseUrl}/report/${encodeURIComponent(report.domain)}`;
  const ogImageUrl = `${config.baseUrl}/api/og/${encodeURIComponent(report.domain)}.png`;
  const badgeMarkdown = `[![DeliverPulse Email Health](${badgeUrl})](${reportUrl})`;

  const spfCheck = report.checks.find((c) => c.key === 'spf');
  const spfLookups =
    typeof spfCheck?.details?.dnsLookups === 'number' ? spfCheck.details.dnsLookups : 0;

  const checksHtml = report.checks
    .map(
      (c) => `
      <div class="check-row">
        <span class="status-tag status-${esc(c.status)}">${esc(c.status)}</span>
        <div>
          <div class="check-label">${esc(c.label)}</div>
          <div class="check-summary">${esc(c.summary)}</div>
          ${c.rawRecord ? `<div class="raw-record">${esc(c.rawRecord)}</div>` : ''}
        </div>
        <div class="check-points">${esc(c.score)}/${esc(c.maxScore)}</div>
      </div>
    `,
    )
    .join('');

  const fixesHtml =
    report.fixes.length === 0
      ? '<p class="muted">All core authentication checks passed with no urgent fixes needed.</p>'
      : report.fixes
          .map(
            (f) => `
        <div class="fix-item">
          <div class="fix-head">
            <strong>${esc(f.title)}</strong>
            <span class="status-tag status-${f.priority === 'critical' ? 'fail' : 'warn'}">${esc(f.priority)}</span>
          </div>
          <div class="muted" style="font-size:0.88rem">${esc(f.explanation)}</div>
          <div class="fix-code">
            <code>${esc(f.recordType)} ${esc(f.host)}  ${esc(f.value)}</code>
            <button type="button" class="copy-btn" data-copy-value="${esc(f.value)}">Copy value</button>
          </div>
        </div>
      `,
          )
          .join('');

  const body = `
    <section class="section" style="padding:36px 0 48px">
      <div class="container">
        <div class="panel">
          <div class="report-header">
            <div class="score-cluster">
              ${renderScoreRingSvg(report.score, report.grade, 112)}
              <div>
                <div class="mono-label">LIVE DNS-OVER-HTTPS &amp; TLS AUDIT</div>
                <h1 class="report-title">${esc(report.domain)} Email Deliverability Report</h1>
                <div class="meta-line">Mail provider: <strong>${esc(report.mailProvider)}</strong> · Checked ${esc(new Date(report.scannedAt).toUTCString())}</div>
                <div style="margin-top:6px">${esc(report.summary)}</div>
              </div>
            </div>
            <div class="inline-actions no-print">
              <button class="btn btn-secondary btn-sm" type="button" onclick="window.print()">Print / Save Client PDF</button>
              <a class="btn btn-secondary btn-sm" href="/report/${encodeURIComponent(report.domain)}?fresh=1">Re-run live check</a>
              <a class="btn btn-primary btn-sm" href="/signup?domain=${encodeURIComponent(report.domain)}">Monitor ${esc(report.domain)}</a>
            </div>
          </div>

          <div style="margin-bottom:20px;padding:14px 16px;background:var(--bg);border:1px solid var(--hairline);border-radius:var(--radius-control)">
            ${renderSpfLookupMeter(spfLookups, 10)}
          </div>

          <div class="checks-list">${checksHtml}</div>

          <div class="fixes-section">
            <h3>Actionable DNS, Blacklist &amp; SSL Fixes</h3>
            ${fixesHtml}
          </div>

          <div class="fixes-section no-print">
            <h3>Get Alerted Automatically If ${esc(report.domain)} Breaks</h3>
            <p class="muted" style="margin-top:0">Receive instant alerts via email, Slack, Discord, or webhook the moment SPF lookups exceed 10, DMARC changes, an IP lands on a DNSBL, or SSL nears expiry.</p>
            <form action="/signup" method="GET" class="scanner-form" style="max-width:560px">
              <input type="hidden" name="domain" value="${esc(report.domain)}" />
              <input class="scanner-input" type="email" name="email" placeholder="you@company.com" required />
              <button class="btn btn-primary" type="submit">Start Free Monitoring</button>
            </form>
          </div>

          <div class="fixes-section no-print">
            <h3>Embed Live Status Badge</h3>
            <p class="muted" style="margin-top:0">Show your real-time email authentication grade in your GitHub README or status page:</p>
            <div style="margin-bottom:10px"><img src="${esc(badgeUrl)}" alt="DeliverPulse grade for ${esc(report.domain)}" /></div>
            <div class="fix-code">
              <code>${esc(badgeMarkdown)}</code>
              <button type="button" class="copy-btn" data-copy-value="${esc(badgeMarkdown)}">Copy Markdown</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="sticky-monitor-bar no-print">
      <div class="container sticky-monitor-inner">
        <div>
          <span class="mono-label" style="color:var(--accent)">24/7 DRIFT PROTECTION</span>
          <div style="font-weight:500;font-size:0.95rem">Monitor <span class="mono">${esc(report.domain)}</span> automatically: free for 1 domain, Slack/webhook alerts from $149/mo.</div>
        </div>
        <div class="inline-actions">
          <button class="btn btn-secondary btn-sm" type="button" onclick="window.print()">Print Client PDF</button>
          <a class="btn btn-primary btn-sm" href="/signup?domain=${encodeURIComponent(report.domain)}">Monitor ${esc(report.domain)} Free</a>
        </div>
      </div>
    </div>
  `;

  return renderLayout({
    title: `${report.domain} Email Deliverability & DNS Audit (${report.score}/100, Grade ${report.grade}) | DeliverPulse`,
    description: `Live SPF, DMARC, DKIM, MX, MTA-STS, BIMI, DNSBL, and SSL audit for ${report.domain}. Score: ${report.score}/100 (${report.grade}). ${report.summary}`,
    canonicalUrl: reportUrl,
    ogImageUrl,
    user,
    scripts: ['/public/scanner.js'],
    body,
  });
}

export function renderHealthBadgeSvg(domain: string, score: number, grade: string): string {
  const color = score >= 85 ? '#0d6b5e' : score >= 65 ? '#a16207' : '#b91c1c';
  const label = `DeliverPulse`;
  const value = `${score}/100 ${grade}`;
  const leftW = 92;
  const rightW = 78;
  const totalW = leftW + rightW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="22" role="img" aria-label="${esc(domain)} ${esc(label)}: ${esc(value)}">
  <rect width="${leftW}" height="22" rx="4" fill="#111111"/>
  <rect x="${leftW - 4}" width="${rightW + 4}" height="22" rx="4" fill="${color}"/>
  <rect x="${leftW - 4}" width="4" height="22" fill="${color}"/>
  <g fill="#ffffff" text-anchor="middle" font-family="Verdana,Geneva,sans-serif" font-size="11">
    <text x="${leftW / 2}" y="15">${label}</text>
    <text x="${leftW + rightW / 2}" y="15" font-weight="bold">${esc(value)}</text>
  </g>
</svg>`;
}

interface GuideDef {
  slug: string;
  title: string;
  description: string;
  eyebrow: string;
  sections: Array<{ heading: string; body: string; code?: string }>;
}

export const SEO_GUIDES: Record<string, GuideDef> = {
  'spf-10-lookup-limit': {
    slug: 'spf-10-lookup-limit',
    title: 'How to Fix the SPF 10 DNS Lookup Limit (RFC 7208 Permerror)',
    description:
      'Learn why exceeding 10 DNS lookups in your SPF record causes permerror and spam folder delivery, and how to count and fix nested includes.',
    eyebrow: 'Deliverability Guide / SPF',
    sections: [
      {
        heading: 'Why SPF breaks silently at 11 lookups',
        body: 'RFC 7208 caps SPF evaluation at 10 DNS-querying mechanisms (include, a, mx, ptr, exists, redirect). Every marketing CRM, helpdesk, or billing vendor you add via include: can trigger 2 to 4 nested lookups of its own. Once the total hits 11, Gmail and Outlook return SPF permerror.',
      },
      {
        heading: 'Safe SPF record example',
        body: 'Remove retired SaaS vendors, avoid redundant mx/a tags when IP ranges are already covered, and end with ~all or -all rather than +all.',
        code: 'v=spf1 include:_spf.google.com include:amazonses.com ~all',
      },
      {
        heading: 'Prevent future regressions automatically',
        body: 'Marketing teams frequently add new DNS includes without realizing they crossed 10 lookups. DeliverPulse walks every nested include recursively on a schedule and alerts Slack or email the moment you hit 9+ lookups.',
      },
    ],
  },
  'dmarc-setup': {
    slug: 'dmarc-setup',
    title: 'DMARC Setup Guide for Gmail, Yahoo, and Microsoft Compliance',
    description:
      'Step-by-step DMARC record configuration from p=none monitoring to p=quarantine and p=reject enforcement with aggregate reporting.',
    eyebrow: 'Deliverability Guide / DMARC',
    sections: [
      {
        heading: 'Why DMARC is mandatory for B2B senders',
        body: 'Major mailbox providers require a valid _dmarc TXT record for reliable inbox placement. Without DMARC, domain spoofers can send phishing emails pretending to be your company and tank your domain reputation.',
      },
      {
        heading: 'Recommended rollout progression',
        body: 'Start by publishing p=none with an rua= reporting mailbox, verify SPF and DKIM alignment across all legitimate sending tools, then tighten to p=quarantine and p=reject.',
        code: '_dmarc.yourdomain.com  TXT  "v=DMARC1; p=quarantine; pct=100; rua=mailto:dmarc@yourdomain.com"',
      },
      {
        heading: 'Catch accidental DMARC edits',
        body: 'Publishing a second _dmarc TXT record by mistake invalidates DMARC completely. Continuous monitoring alerts you immediately if a duplicate record appears or policy weakens.',
      },
    ],
  },
  'dkim-verification': {
    slug: 'dkim-verification',
    title: 'DKIM Verification and Selector Best Practices for Multi-Tool Teams',
    description:
      'How DKIM cryptographic signing protects email integrity, how selectors work across Google Workspace, Microsoft 365, and Resend, and how to verify keys.',
    eyebrow: 'Deliverability Guide / DKIM',
    sections: [
      {
        heading: 'How DKIM selectors work',
        body: 'Each email provider signs outgoing mail with a private key and publishes the matching public key at <selector>._domainkey.<yourdomain>. Multiple providers can sign for the same domain simultaneously using distinct selectors.',
      },
      {
        heading: 'Example DKIM TXT record structure',
        body: 'Prefer 2048-bit RSA keys where your DNS host supports 255+ character TXT records, and rotate keys cleanly without deleting the active selector prematurely.',
        code: 'google._domainkey.yourdomain.com  TXT  "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A..."',
      },
      {
        heading: 'Track custom selectors continuously',
        body: 'DeliverPulse probes 14 common selectors out of the box and lets paid workspaces register custom selectors so expired or deleted CNAME/TXT keys are flagged before mail bounces.',
      },
    ],
  },
};

export function renderGuidePage(slug: string, config: AppConfig, user?: UserRecord): string | null {
  const guide = SEO_GUIDES[slug];
  if (!guide) return null;

  const sectionsHtml = guide.sections
    .map(
      (s) => `
      <h2>${esc(s.heading)}</h2>
      <p>${esc(s.body)}</p>
      ${s.code ? `<pre><code>${esc(s.code)}</code></pre>` : ''}
    `,
    )
    .join('');

  const body = `
    <article class="section prose" style="padding-top:44px">
      <div class="container-narrow">
        <div class="hero-eyebrow">${esc(guide.eyebrow)}</div>
        <h1>${esc(guide.title)}</h1>
        <p class="hero-lead">${esc(guide.description)}</p>
        ${sectionsHtml}

        <div class="scanner-box" style="margin-top:34px">
          <div class="mono-label" style="margin-bottom:8px">CHECK YOUR DOMAIN RIGHT NOW</div>
          <form id="live-scanner-form" class="scanner-form">
            <input id="scanner-domain-input" class="scanner-input" type="text" placeholder="yourdomain.com" required />
            <button id="scanner-submit-btn" class="btn btn-primary" type="submit">Run Free Audit</button>
          </form>
        </div>
        <div id="scan-results-mount" class="scan-results" aria-live="polite"></div>
      </div>
    </article>
  `;

  return renderLayout({
    title: `${guide.title} | DeliverPulse`,
    description: guide.description,
    canonicalUrl: `${config.baseUrl}/guides/${guide.slug}`,
    ogImageUrl: `${config.baseUrl}/api/og/benchmarks.png`,
    user,
    scripts: ['/public/scanner.js'],
    body,
  });
}
