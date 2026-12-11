import type { AppConfig } from '../config.js';
import type { UserRecord } from '../db/types.js';
import { PLANS, type PlanId } from '../plans.js';
import { esc, renderLayout } from './html.js';

const PLAN_ORDER: PlanId[] = ['free', 'starter', 'growth', 'agency'];

export function renderLandingPage(config: AppConfig, user?: UserRecord): string {
  const pricingCards = PLAN_ORDER.map((id) => {
    const p = PLANS[id];
    const featured = id === 'growth' ? ' featured' : '';
    const badge = id === 'growth' ? '<div class="plan-badge">Recommended</div>' : '';
    const ctaHref = user ? '/dashboard' : `/signup?plan=${id}`;
    const ctaLabel = id === 'free' ? 'Start free' : `Choose ${p.name}`;
    return `
      <article class="plan-card${featured}">
        <div>
          ${badge}
          <div class="plan-name">${esc(p.name)}</div>
          <div class="plan-price">$${esc(p.monthlyUsd)} <span>/month</span></div>
          <p class="plan-tagline">${esc(p.tagline)}</p>
          <ul class="plan-list">
            ${p.features.map((f) => `<li>${esc(f)}</li>`).join('')}
          </ul>
        </div>
        <a class="btn ${id === 'growth' ? 'btn-primary' : 'btn-secondary'}" href="${esc(ctaHref)}">${esc(ctaLabel)}</a>
      </article>
    `;
  }).join('');

  const body = `
    <section class="hero" id="scanner">
      <div class="container">
        <div class="hero-eyebrow">Continuous Email Deliverability &amp; DNS Drift Monitoring</div>
        <h1>Catch broken SPF, DMARC, DKIM, and SSL before your emails hit spam.</h1>
        <p class="hero-lead">
          Gmail, Yahoo, and Microsoft enforce strict sender authentication. Run a free live audit on any domain in under 2 seconds, get exact copy-paste DNS fixes, and monitor all sending domains automatically.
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
            <span>Try live DNS scan:</span>
            <button type="button" class="sample-btn" data-sample-domain="stripe.com">stripe.com</button>
            <button type="button" class="sample-btn" data-sample-domain="github.com">github.com</button>
            <button type="button" class="sample-btn" data-sample-domain="google.com">google.com</button>
          </div>
        </div>

        <div class="proof-strip">
          <div><strong>8 live protocol checks:</strong> SPF (RFC 7208 recursive lookup count), DMARC, DKIM, MX, MTA-STS, BIMI, DNSBL IP blacklists, SSL</div>
          <div><strong>Zero agents to install:</strong> Pure external DoH DNS &amp; TLS verification</div>
          <div><strong>2026 live data:</strong> <a href="/benchmarks">12% of top SaaS leaders sit at 9-10 SPF lookups</a></div>
        </div>

        <div id="scan-results-mount" class="scan-results" aria-live="polite"></div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2>Built for SaaS teams and agencies managing critical sending domains</h2>
          <p>One accidental marketing tool include can push SPF past 10 DNS lookups and silently break transactional email. DeliverPulse catches drift within minutes.</p>
        </div>
        <div class="grid-3">
          <article class="feature-step">
            <div class="step-num">01 / AUDIT</div>
            <h3>RFC-accurate live diagnostics</h3>
            <p>Recursively resolves nested SPF includes via DNS-over-HTTPS, validates DMARC alignment, probes 14+ DKIM selectors, checks SpamCop/Barracuda/SORBS DNSBL blacklists, and inspects TLS expiry.</p>
          </article>
          <article class="feature-step">
            <div class="step-num">02 / MONITOR</div>
            <h3>Automated drift diffs</h3>
            <p>Stores immutable DNS and certificate snapshots on every run (weekly, daily, hourly, or every 15 minutes) and pinpoints the exact record change that dropped your score.</p>
          </article>
          <article class="feature-step">
            <div class="step-num">03 / ALERT</div>
            <h3>Self-serve alerts &amp; client PDF reports</h3>
            <p>Route alerts straight to Slack, Discord, email, or HMAC-signed webhooks. Export print-ready client audit PDFs, share live report URLs, or embed SVG badges in one click.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="pricing">
      <div class="container">
        <div class="section-head">
          <h2>Pricing that scales with your domain portfolio</h2>
          <p>A single client domain landing in spam costs thousands in lost pipeline. Agency monitors 150 client domains every 15 minutes for $399/mo (about $2.66 per domain), less than one lost client retainer. Cancel anytime via Stripe Billing Portal.</p>
        </div>
        <div class="grid-4">${pricingCards}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2>Frequently asked questions</h2>
        </div>
        <div class="faq-grid">
          <div class="panel">
            <h3 style="margin-top:0">Why does the SPF 10-lookup limit matter?</h3>
            <p class="muted" style="margin-bottom:0">Under RFC 7208, receivers abort SPF verification with a permanent error if evaluating nested include:, a, mx, or redirect mechanisms requires more than 10 DNS lookups, causing legitimate invoices and outreach to land in spam.</p>
          </div>
          <div class="panel">
            <h3 style="margin-top:0">Do I need to give DeliverPulse DNS write access?</h3>
            <p class="muted" style="margin-bottom:0">No. DeliverPulse performs read-only public DNS and TLS checks from outside your network and generates exact copy-paste records you apply in Cloudflare, Route 53, or Namecheap.</p>
          </div>
          <div class="panel">
            <h3 style="margin-top:0">Can agencies import dozens of client domains at once?</h3>
            <p class="muted" style="margin-bottom:0">Yes. Pro (up to 25 domains), Agency (up to 150 domains, Recommended), and Scale (up to 500 domains) include bulk CSV/newline domain import, custom DKIM selector tracking, REST API keys, and shareable report URLs.</p>
          </div>
          <div class="panel">
            <h3 style="margin-top:0">How does billing and cancellation work?</h3>
            <p class="muted" style="margin-bottom:0">All paid subscriptions run through Stripe Checkout and the Stripe Billing Portal. Upgrades unlock quotas and faster check intervals immediately via signed webhooks, and you can cancel anytime in two clicks.</p>
          </div>
        </div>
      </div>
    </section>
  `;

  return renderLayout({
    title: 'DeliverPulse | Automated SPF, DKIM, DMARC & SSL Monitoring for B2B Email Teams',
    description:
      'Run a free instant email deliverability and DNS authentication audit (SPF 10-lookup check, DMARC, DKIM, MX, MTA-STS, BIMI, SSL) and monitor domain drift continuously.',
    canonicalUrl: `${config.baseUrl}/`,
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
        highPrice: '199',
        priceCurrency: 'USD',
      },
    },
    body,
  });
}
