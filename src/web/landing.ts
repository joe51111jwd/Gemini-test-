import type { AppConfig } from '../config.js';
import type { UserRecord } from '../db/types.js';
import { PLANS, type PlanId } from '../plans.js';
import { esc, renderLayout } from './html.js';
import {
  renderBenchmarkOpsBand,
  renderScoreRingSvg,
  renderSpfLookupMeter,
} from './ui-components.js';

const PLAN_ORDER: PlanId[] = ['free', 'starter', 'growth', 'agency'];

const INITIAL_HERO_CHECKS = [
  { key: 'SPF', detail: '1/10 · ~all', status: 'pass' },
  { key: 'DMARC', detail: 'p=quarantine', status: 'pass' },
  { key: 'DKIM', detail: 'resend', status: 'pass' },
  { key: 'MX', detail: 'Amazon SES', status: 'pass' },
  { key: 'DNSBL', detail: '0/3 listed', status: 'pass' },
  { key: 'SSL', detail: '59d valid', status: 'pass' },
  { key: 'MTA-STS', detail: 'not active', status: 'warn' },
  { key: 'BIMI', detail: 'optional', status: 'warn' },
];

export function renderLandingPage(config: AppConfig, user?: UserRecord): string {
  const pricingCards = PLAN_ORDER.map((id) => {
    const p = PLANS[id];
    const featured = id === 'growth' ? ' featured' : '';
    const ctaHref = user ? '/dashboard' : `/signup?plan=${id}`;
    const ctaLabel = id === 'free' ? 'Start free' : `Choose ${p.name}`;
    return `
      <article class="plan-card${featured}">
        <div>
          <div class="plan-head-row">
            <span class="plan-name">${esc(p.name)}</span>
            ${id === 'growth' ? '<span class="plan-badge">Recommended</span>' : ''}
          </div>
          <div class="plan-price">$${esc(p.monthlyUsd)} <span>/mo</span></div>
          <div class="plan-per-domain">${esc(p.perDomainLabel)}</div>
          <ul class="plan-list">
            ${p.features
              .slice(0, 5)
              .map((f) => `<li>${esc(f)}</li>`)
              .join('')}
          </ul>
        </div>
        <a class="btn ${id === 'growth' ? 'btn-primary' : 'btn-secondary'}" href="${esc(ctaHref)}">${esc(ctaLabel)}</a>
      </article>
    `;
  }).join('');

  const heroChecksHtml = INITIAL_HERO_CHECKS.map(
    (c) => `
      <div class="studio-check-item">
        <span class="studio-check-name">${esc(c.key)}</span>
        <span class="studio-check-detail">${esc(c.detail)}</span>
        <span class="status-tag status-${esc(c.status)}">${esc(c.status)}</span>
      </div>
    `,
  ).join('');

  const body = `
    <section class="hero" id="scanner">
      <div class="container">
        <div class="hero-split">
          <div>
            <div class="hero-eyebrow">Continuous Email Deliverability &amp; DNS Monitor</div>
            <h1>SPF, DMARC and SSL drift,<br />caught before spam.</h1>
            <p class="hero-lead">
              Run a live 8-protocol DNS-over-HTTPS audit on any domain in under 2 seconds, get exact copy-paste fixes, and alert Slack, Discord, email, or webhooks the moment records drift.
            </p>

            <div class="scanner-box">
              <form id="live-scanner-form" class="scanner-form">
                <label for="scanner-domain-input" class="muted" style="position:absolute;left:-9999px">Domain to audit</label>
                <input
                  id="scanner-domain-input"
                  class="scanner-input"
                  type="text"
                  name="domain"
                  placeholder="yourdomain.com"
                  autocomplete="off"
                  required
                />
                <button id="scanner-submit-btn" class="btn btn-primary" type="submit">Run Free Audit</button>
              </form>
              <div class="sample-row">
                <span class="mono-label">TRY LIVE</span>
                <button type="button" class="sample-btn" data-sample-domain="getdeliverpulse.com">getdeliverpulse.com</button>
                <button type="button" class="sample-btn" data-sample-domain="github.com">github.com</button>
                <button type="button" class="sample-btn" data-sample-domain="stripe.com">stripe.com</button>
              </div>
            </div>

            <div class="proof-strip">
              <span class="mono-label">8 LIVE CHECKS</span>
              <span class="mono-label">DNS-OVER-HTTPS</span>
              <span class="mono-label">ZERO DNS WRITE ACCESS</span>
            </div>
          </div>

          <div class="studio-surface">
            <div id="hero-studio-card" class="studio-card">
              <div class="studio-card-head">
                <div>
                  <div class="mono-label">LIVE TELEMETRY PREVIEW</div>
                  <div class="studio-domain-title">getdeliverpulse.com</div>
                  <div class="muted" style="font-size:0.82rem">Amazon SES · 6/8 checks passing</div>
                </div>
                ${renderScoreRingSvg(88, 'B', 84)}
              </div>
              ${renderSpfLookupMeter(1, 10)}
              <div class="studio-checks-grid">${heroChecksHtml}</div>
              <div class="studio-card-foot">
                <a class="mono" style="font-size:0.78rem;font-weight:600" href="/report/getdeliverpulse.com">Open full report &amp; fixes &rarr;</a>
                <a class="btn btn-secondary btn-sm" href="/signup?domain=getdeliverpulse.com">Monitor 24/7</a>
              </div>
            </div>
          </div>
        </div>

        <div id="scan-results-mount" class="scan-results" aria-live="polite"></div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <div class="mono-label">HOW IT WORKS</div>
          <h2>Built for SaaS teams and agencies managing critical sending domains.</h2>
          <p>One marketing include can push SPF past 10 DNS lookups and silently break invoices and password resets. DeliverPulse detects drift automatically.</p>
        </div>
        <div class="hairline-grid">
          <article class="hairline-cell">
            <div class="step-num">01 / AUDIT</div>
            <h3>RFC-accurate DoH diagnostics</h3>
            <p>Walks nested SPF includes recursively via DNS-over-HTTPS, verifies DMARC and 14+ DKIM selectors, checks SpamCop/Barracuda/SORBS DNSBLs, and inspects TLS expiry.</p>
          </article>
          <article class="hairline-cell">
            <div class="step-num">02 / MONITOR</div>
            <h3>Immutable snapshot diffs</h3>
            <p>Snapshots every sending domain on a fixed cadence (weekly, daily, hourly, or every 15 minutes) and pinpoints the exact record mutation that changed your grade.</p>
          </article>
          <article class="hairline-cell">
            <div class="step-num">03 / ALERT</div>
            <h3>Slack, Discord &amp; HMAC webhooks</h3>
            <p>Route drift alerts straight into engineering and revops channels via email, Slack, Discord, or HMAC-SHA256 signed JSON webhooks with zero noise.</p>
          </article>
          <article class="hairline-cell">
            <div class="step-num">04 / REPORT</div>
            <h3>Client PDFs &amp; 5-domain triage</h3>
            <p>Share permanent report URLs, export print-ready client PDF audits, embed live SVG status badges, or <a href="/bulk-check">audit 5 client domains side by side</a>.</p>
          </article>
        </div>
      </div>
    </section>

    ${renderBenchmarkOpsBand({ standalone: false })}

    <section class="section" id="pricing">
      <div class="container">
        <div class="section-head">
          <div class="mono-label">TRANSPARENT PRICING</div>
          <h2>Pricing that scales with your domain portfolio.</h2>
          <p>A single client domain landing in spam costs thousands in lost pipeline. Agency monitors 150 client domains every 15 minutes for $399/mo (about $2.66 per domain), less than one lost client retainer. Cancel anytime via the Stripe Billing Portal.</p>
        </div>
        <div class="grid-4">${pricingCards}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <div class="mono-label">QUESTIONS</div>
          <h2>Frequently asked questions.</h2>
        </div>
        <div class="faq-grid">
          <div class="faq-item">
            <h3>Why does the SPF 10-lookup limit matter?</h3>
            <p class="muted" style="margin:0">Under RFC 7208, receivers abort SPF verification with a permanent error if evaluating nested include:, a, mx, or redirect mechanisms exceeds 10 DNS lookups, pushing transactional mail and outreach into spam.</p>
          </div>
          <div class="faq-item">
            <h3>Do I need to give DeliverPulse DNS write access?</h3>
            <p class="muted" style="margin:0">No. DeliverPulse runs read-only external DNS-over-HTTPS and TLS checks and produces exact copy-paste records you apply in Cloudflare, Route 53, or Namecheap.</p>
          </div>
          <div class="faq-item">
            <h3>Can agencies import dozens of client domains at once?</h3>
            <p class="muted" style="margin:0">Yes. Pro (up to 25 domains), Agency (up to 150 domains) and Scale (up to 500 domains) include bulk CSV import, custom DKIM selector tracking and shareable report URLs. Agency and Scale add REST API keys. You can test 5 domains free on <a href="/bulk-check">/bulk-check</a>.</p>
          </div>
          <div class="faq-item">
            <h3>How does billing and cancellation work?</h3>
            <p class="muted" style="margin:0">All paid subscriptions run through Stripe Checkout and the Stripe Billing Portal. Quotas unlock immediately on payment and you can switch tiers or cancel anytime.</p>
          </div>
        </div>
      </div>
    </section>
  `;

  return renderLayout({
    title: 'DeliverPulse | Automated SPF, DKIM, DMARC & SSL Monitoring for B2B Email Teams',
    description:
      'Run a free instant email deliverability and DNS authentication audit (SPF 10-lookup check, DMARC, DKIM, MX, MTA-STS, BIMI, DNSBL, SSL) and monitor domain drift continuously.',
    canonicalUrl: `${config.baseUrl}/`,
    ogImageUrl: `${config.baseUrl}/api/og/benchmarks.png`,
    user,
    scripts: ['/public/scanner.js'],
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'DeliverPulse',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: config.baseUrl,
      offers: {
        '@type': 'AggregateOffer',
        lowPrice: '0',
        highPrice: '799',
        priceCurrency: 'USD',
      },
    },
    body,
  });
}
