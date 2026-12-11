import type { AppConfig } from '../config.js';
import type { UserRecord } from '../db/types.js';
import benchmarkData from './benchmark-data.json' with { type: 'json' };
import { esc, renderLayout } from './html.js';
import { renderBenchmarkOpsBand } from './ui-components.js';

interface BenchmarkRow {
  domain: string;
  score: number;
  grade: string;
  mailProvider: string;
  spfStatus: string;
  spfLookups: number;
  dmarcPolicy: string;
  dmarcStatus: string;
  dkimFound: boolean;
  mtaStsActive: boolean;
  bimiActive: boolean;
  sslDaysRemaining: number | null;
  dnsblClean: boolean;
  criticalIssuesCount: number;
}

export function renderBenchmarksPage(config: AppConfig, user?: UserRecord): string {
  const s = benchmarkData.summary;
  const total = benchmarkData.totalDomains;
  const rows = benchmarkData.domains as BenchmarkRow[];
  const mtaStsMissingPct = Math.round(((total - s.mtaStsActive) / total) * 100);
  const spfCliffPct = Math.round((s.spfNearOrOverLimit / total) * 100);

  const tableRows = rows
    .map((r) => {
      const scoreCls = r.score >= 85 ? 'pass' : r.score >= 70 ? 'warn' : 'fail';
      const spfCls = r.spfLookups > 10 ? 'fail' : r.spfLookups >= 9 ? 'warn' : 'pass';
      return `
        <tr>
          <td><a class="mono" href="/report/${encodeURIComponent(r.domain)}"><strong>${esc(r.domain)}</strong></a></td>
          <td><span class="status-tag status-${scoreCls}">${esc(r.score)} (${esc(r.grade)})</span></td>
          <td><span class="status-tag status-${spfCls}">${esc(r.spfLookups)}/10</span></td>
          <td class="mono">${esc(r.dmarcPolicy)}</td>
          <td>${r.dkimFound ? 'Yes' : 'Custom'}</td>
          <td>${r.mtaStsActive ? 'Active' : 'Missing'}</td>
          <td>${r.bimiActive ? 'Active' : 'No'}</td>
          <td class="muted">${esc(r.mailProvider)}</td>
        </tr>
      `;
    })
    .join('');

  const body = `
    ${renderBenchmarkOpsBand({ standalone: true })}

    <section class="section" style="padding:36px 0 56px" id="benchmark-scanner">
      <div class="container">
        <div class="scanner-box" style="max-width:740px;margin-bottom:24px">
          <div class="mono-label" style="margin-bottom:8px">BENCHMARK YOUR DOMAIN</div>
          <form id="live-scanner-form" class="scanner-form">
            <input id="scanner-domain-input" class="scanner-input" type="text" placeholder="yourdomain.com" required />
            <button id="scanner-submit-btn" class="btn btn-primary" type="submit">Run Free Audit</button>
          </form>
        </div>
        <div id="scan-results-mount" class="scan-results" aria-live="polite"></div>

        <div class="panel" style="margin-top:24px">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:14px">
            <h2 style="margin:0;font-size:1.25rem;font-weight:500;letter-spacing:-0.02em">Full 50-Domain Live Audit Table (Lowest Score First)</h2>
            <span class="mono-label">CLICK ANY DOMAIN FOR FULL DNS REPORT</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Score</th>
                  <th>SPF Lookups</th>
                  <th>DMARC</th>
                  <th>DKIM</th>
                  <th>MTA-STS</th>
                  <th>BIMI</th>
                  <th>Mail Provider</th>
                </tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  `;

  return renderLayout({
    title: '2026 B2B SaaS Email Deliverability Benchmark (50 Live Domains) | DeliverPulse',
    description: `Live SPF, DMARC, DKIM, MTA-STS, BIMI, DNSBL, and SSL audit of 50 top B2B SaaS domains. ${spfCliffPct}% sit at the 9-10 SPF lookup cliff and ${mtaStsMissingPct}% lack MTA-STS.`,
    canonicalUrl: `${config.baseUrl}/benchmarks`,
    ogImageUrl: `${config.baseUrl}/api/og/benchmarks.png`,
    user,
    scripts: ['/public/scanner.js'],
    body,
  });
}

interface AlternativeDef {
  slug: string;
  competitor: string;
  title: string;
  description: string;
  lead: string;
  rows: Array<{ feature: string; deliverpulse: string; competitor: string }>;
  reasons: Array<{ index: string; heading: string; text: string }>;
}

export const ALTERNATIVE_PAGES: Record<string, AlternativeDef> = {
  mxtoolbox: {
    slug: 'mxtoolbox',
    competitor: 'MXToolbox',
    title: 'DeliverPulse vs MXToolbox: Modern SPF, DMARC, DNSBL & SSL Drift Monitoring',
    description:
      'Compare DeliverPulse vs MXToolbox for B2B SaaS teams and agencies. Get recursive SPF 10-lookup drift alerts, Slack/Discord/HMAC webhooks, bulk CSV import, and transparent $149-$799/mo pricing.',
    lead: 'MXToolbox pioneered one-off DNS lookups, but modern SaaS and agency teams need automated multi-domain drift monitoring, Slack/Discord/webhook alerts, and clean client PDF reports without legacy UI friction.',
    rows: [
      {
        feature: 'Instant 8-protocol scan (SPF, DMARC, DKIM, MX, MTA-STS, BIMI, DNSBL, SSL)',
        deliverpulse: 'Free, single view in < 2s',
        competitor: 'Split across separate lookup tabs',
      },
      {
        feature: 'Recursive RFC 7208 SPF 10-lookup counter & drift alert',
        deliverpulse: 'Included on all plans (alerts at 9+ lookups)',
        competitor: 'Requires paid Delivery Center tiers',
      },
      {
        feature: 'Slack, Discord & HMAC-signed JSON webhooks',
        deliverpulse: 'Included from Pro ($149/mo)',
        competitor: 'Email-first / enterprise add-ons',
      },
      {
        feature: 'Agency 150 to 500 domain portfolio pricing',
        deliverpulse: '$399/mo (150 domains) / $799/mo (500 domains)',
        competitor: 'Higher per-domain tier jumps ($129-$399+/mo)',
      },
      {
        feature: 'Shareable client report links, print PDF & live SVG badges',
        deliverpulse: 'Built in on every plan',
        competitor: 'Not included as embeddable badges',
      },
    ],
    reasons: [
      {
        index: '01 / CONTINUOUS DRIFT',
        heading: 'Built for continuous drift detection, not manual lookup tabs',
        text: 'Instead of pasting your domain into five separate diagnostic tabs, DeliverPulse snapshots all 8 deliverability and TLS signals on a fixed schedule (down to 15-minute cadence on Agency and Scale) and diffs every DNS mutation.',
      },
      {
        index: '02 / AGENCY ECONOMICS',
        heading: 'Predictable agency economics ($1.60/domain/mo at 500 domains)',
        text: 'Import client domains via CSV, track custom DKIM selectors per domain, export CSV/JSON histories, and hand prospects clean print-ready PDF audit reports.',
      },
    ],
  },
  easydmarc: {
    slug: 'easydmarc',
    competitor: 'EasyDMARC',
    title: 'DeliverPulse vs EasyDMARC: Fast Self-Serve Deliverability & DNS Monitoring',
    description:
      'Compare DeliverPulse vs EasyDMARC. Transparent self-serve pricing ($0-$799/mo), zero sales calls, instant copy-paste DNS fixes, SSL expiry + DNSBL monitoring, and REST API keys.',
    lead: 'Need fast, self-serve SPF, DMARC, DKIM, DNSBL, and SSL monitoring across 25 to 500 domains without enterprise sales calls or complex per-email-volume pricing?',
    rows: [
      {
        feature: 'Pricing model',
        deliverpulse: 'Flat domain tiers ($0 / $149 / $399 / $799)',
        competitor: 'Volume-based + custom enterprise quotes',
      },
      {
        feature: 'HTTPS SSL expiry + DNSBL blacklist checks included',
        deliverpulse: 'Yes, alongside SPF/DKIM/DMARC/MX/MTA-STS/BIMI',
        competitor: 'Primarily focused on DMARC reporting',
      },
      {
        feature: 'Self-serve Stripe checkout & instant cancellation',
        deliverpulse: '100% self-serve, zero sales calls',
        competitor: 'Higher tiers require contacting sales',
      },
      {
        feature: 'REST API keys & HMAC webhooks for DevOps/RevOps',
        deliverpulse: 'Included from Agency ($399/mo)',
        competitor: 'Enterprise plans',
      },
    ],
    reasons: [
      {
        index: '01 / FULL STACK',
        heading: 'All-in-one external DNS, blacklist, and SSL posture monitor',
        text: 'DeliverPulse protects more than DMARC: it catches accidental SPF lookup overflows, deleted DKIM keys, DNSBL IP listings, and expiring HTTPS certificates in one clean dashboard.',
      },
      {
        index: '02 / SELF-SERVE',
        heading: 'Start auditing in 2 seconds with zero credit card required',
        text: 'Test any domain live right below, copy the exact TXT fixes, and monitor your first domain free before upgrading via Stripe.',
      },
    ],
  },
};

export function renderAlternativePage(
  slug: string,
  config: AppConfig,
  user?: UserRecord,
): string | null {
  const alt = ALTERNATIVE_PAGES[slug];
  if (!alt) return null;

  const compRows = alt.rows
    .map(
      (r) => `
      <tr>
        <td><strong>${esc(r.feature)}</strong></td>
        <td style="color:var(--pass);font-weight:600">${esc(r.deliverpulse)}</td>
        <td class="muted">${esc(r.competitor)}</td>
      </tr>
    `,
    )
    .join('');

  const body = `
    <article class="section prose" style="padding-top:44px">
      <div class="container">
        <div class="hero-eyebrow">Comparison / DeliverPulse vs ${esc(alt.competitor)}</div>
        <h1 style="max-width:24ch">${esc(alt.title)}</h1>
        <p class="hero-lead">${esc(alt.lead)}</p>

        <div class="panel" style="margin:26px 0">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Capability</th>
                  <th>DeliverPulse</th>
                  <th>${esc(alt.competitor)}</th>
                </tr>
              </thead>
              <tbody>${compRows}</tbody>
            </table>
          </div>
        </div>

        <div class="hairline-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:32px">
          ${alt.reasons
            .map(
              (rs) => `
            <div class="hairline-cell">
              <div class="step-num">${esc(rs.index)}</div>
              <h3>${esc(rs.heading)}</h3>
              <p>${esc(rs.text)}</p>
            </div>
          `,
            )
            .join('')}
        </div>

        <div class="scanner-box">
          <div class="mono-label" style="margin-bottom:8px">TEST LIVE ON YOUR DOMAIN</div>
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
    title: `${alt.title} | DeliverPulse`,
    description: alt.description,
    canonicalUrl: `${config.baseUrl}/alternatives/${alt.slug}`,
    ogImageUrl: `${config.baseUrl}/api/og/benchmarks.png`,
    user,
    scripts: ['/public/scanner.js'],
    body,
  });
}
