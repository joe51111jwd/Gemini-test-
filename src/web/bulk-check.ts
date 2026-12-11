import type { AppConfig } from '../config.js';
import type { UserRecord } from '../db/types.js';
import { esc, renderLayout } from './html.js';

export function renderBulkCheckPage(config: AppConfig, user?: UserRecord): string {
  const growthHref = user ? '/dashboard' : '/signup?plan=growth';
  const agencyHref = user ? '/dashboard' : '/signup?plan=agency';

  const body = `
    <section class="hero" style="padding:48px 0 36px">
      <div class="container">
        <div class="hero-eyebrow">Free Multi-Domain Agency &amp; RevOps Triage</div>
        <h1 style="max-width:22ch">Audit up to 5 client sending domains in parallel.</h1>
        <p class="hero-lead">
          Paste up to 5 client or workspace domains to spot SPF 10-lookup cliffs, missing DMARC, SpamCop/Barracuda DNSBL blacklists, and expiring SSL certificates side by side in seconds.
        </p>

        <div class="scanner-box" style="max-width:760px">
          <form id="bulk-check-form">
            <label for="bulk-check-input" style="display:block;font-size:0.86rem;font-weight:600;margin-bottom:6px">
              Enter up to 5 domains (one per line or comma-separated)
            </label>
            <textarea
              id="bulk-check-input"
              class="form-control mono"
              rows="4"
              placeholder="client-one.com&#10;client-two.io&#10;outbound-domain.co"
              required
            ></textarea>
            <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-top:12px">
              <button id="bulk-check-submit" class="btn btn-primary" type="submit">Run 5-Domain Audit</button>
              <button id="bulk-sample-btn" class="sample-btn" type="button">Try 5 live SaaS domains</button>
            </div>
          </form>
        </div>

        <div id="bulk-results-mount" class="scan-results" aria-live="polite"></div>
      </div>
    </section>

    <section class="section" style="padding:44px 0">
      <div class="container">
        <div class="panel" style="display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between">
          <div style="max-width:60ch">
            <div class="step-num">AGENCY &amp; REVOPS MONITORING</div>
            <h2 style="margin:6px 0 8px;font-weight:500;letter-spacing:-0.025em;font-size:1.65rem">Managing 25 to 500 client domains?</h2>
            <p class="muted" style="margin:0">
              Bulk CSV import, custom DKIM selectors, printable client PDF audits, and automated 15-minute drift alerts to Slack, Discord, email, or HMAC webhooks from $1.60/domain/month.
            </p>
          </div>
          <div class="inline-actions">
            <a class="btn btn-primary" href="${esc(growthHref)}">Agency - $399/mo (150 domains)</a>
            <a class="btn btn-secondary" href="${esc(agencyHref)}">Scale - $799/mo (500 domains)</a>
          </div>
        </div>
      </div>
    </section>
  `;

  return renderLayout({
    title: 'Free 5-Domain Bulk Email Deliverability Checker for Agencies | DeliverPulse',
    description:
      'Audit up to 5 client domains simultaneously for SPF 10-lookup limits, DMARC enforcement, DKIM, DNSBL blacklists, and HTTPS SSL expiry with printable client PDFs.',
    canonicalUrl: `${config.baseUrl}/bulk-check`,
    ogImageUrl: `${config.baseUrl}/api/og/benchmarks.png`,
    user,
    scripts: ['/public/bulk-scanner.js'],
    body,
  });
}
