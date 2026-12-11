import type { AppConfig } from '../config.js';
import type { UserRecord } from '../db/types.js';
import { getPlan } from '../plans.js';
import { esc, renderLayout } from './html.js';

export function renderAuthPage(
  mode: 'login' | 'signup',
  config: AppConfig,
  user?: UserRecord,
): string {
  const isSignup = mode === 'signup';
  const title = isSignup ? 'Create your DeliverPulse account' : 'Log in to DeliverPulse';
  const subtitle = isSignup
    ? 'Start monitoring your first domain for free. Upgrade to Pro, Agency, or Scale anytime.'
    : 'Access your monitored domains, drift history, alert channels, and billing settings.';

  const body = `
    <section class="container">
      <div class="auth-wrap panel">
        <h1 style="font-family:var(--font-serif);margin:0 0 8px;font-size:1.75rem">${esc(title)}</h1>
        <p class="muted" style="margin:0 0 20px;font-size:0.94rem">${esc(subtitle)}</p>
        <div id="auth-feedback"></div>
        <form id="auth-form" data-auth-mode="${mode}">
          <div class="form-group">
            <label for="auth-email">Work email</label>
            <input id="auth-email" class="form-control" type="email" required autocomplete="email" placeholder="you@company.com" />
          </div>
          <div class="form-group">
            <label for="auth-password">Password ${isSignup ? '(8+ characters)' : ''}</label>
            <input id="auth-password" class="form-control" type="password" required minlength="8" autocomplete="${isSignup ? 'new-password' : 'current-password'}" />
          </div>
          <button class="btn btn-primary" type="submit" style="width:100%">${isSignup ? 'Create Free Account' : 'Log In'}</button>
        </form>
        <p class="muted" style="margin:18px 0 0;font-size:0.88rem;text-align:center">
          ${
            isSignup
              ? 'Already have an account? <a href="/login">Log in</a>'
              : 'Need an account? <a href="/signup">Start free</a>'
          }
        </p>
      </div>
    </section>
  `;

  return renderLayout({
    title: `${title} | DeliverPulse`,
    description: subtitle,
    canonicalUrl: `${config.baseUrl}/${mode}`,
    user,
    scripts: ['/public/dashboard.js'],
    body,
  });
}

export function renderDashboardPage(user: UserRecord, config: AppConfig, notice?: string): string {
  const plan = getPlan(user.plan);
  const body = `
    <section class="container" id="dashboard-root">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;padding-top:28px">
        <div>
          <h1 style="font-family:var(--font-serif);margin:0 0 4px;font-size:1.9rem">Monitoring Workspace</h1>
          <div class="muted" style="font-size:0.9rem">
            Signed in as <strong class="mono">${esc(user.email)}</strong> |
            Plan: <strong id="plan-badge">${esc(plan.name)}</strong> |
            <span id="quota-label">Loading quota...</span>
          </div>
        </div>
        <div class="inline-actions">
          ${
            user.stripeCustomerId
              ? '<button id="billing-portal-btn" class="btn btn-secondary btn-sm" type="button">Manage Billing</button>'
              : ''
          }
          <button id="logout-btn" class="btn btn-secondary btn-sm" type="button">Log out</button>
        </div>
      </div>

      ${notice ? `<div class="success-banner" style="margin-top:16px">${esc(notice)}</div>` : ''}
      <div id="dash-feedback" style="margin-top:16px"></div>

      <div class="dash-grid">
        <div class="stack">
          <div class="panel">
            <h2 style="margin:0 0 12px;font-size:1.12rem">Add Monitored Domain</h2>
            <form id="add-domain-form" style="display:grid;grid-template-columns:1.2fr 1fr auto;gap:10px;align-items:end">
              <div>
                <label for="new-domain-input" style="display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px">Domain</label>
                <input id="new-domain-input" class="form-control mono" type="text" placeholder="acme.com" required />
              </div>
              <div>
                <label for="new-domain-dkim" style="display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px">Custom DKIM selectors (optional)</label>
                <input id="new-domain-dkim" class="form-control mono" type="text" placeholder="k1, mail2026" />
              </div>
              <button class="btn btn-primary" type="submit">Add &amp; Scan</button>
            </form>
          </div>

          <div class="panel">
            <h2 style="margin:0 0 12px;font-size:1.12rem">Monitored Domains</h2>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Domain</th>
                    <th>Health</th>
                    <th>Cadence</th>
                    <th>Last Checked</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="domains-tbody">
                  <tr><td colspan="5" class="muted">Loading domains...</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div id="history-mount"></div>

          <div class="panel">
            <h2 style="margin:0 0 8px;font-size:1.12rem">Bulk CSV / List Import (Pro, Agency &amp; Scale)</h2>
            <p class="muted" style="margin:0 0 10px;font-size:0.86rem">Paste one domain per line or comma-separated to onboard client portfolios fast.</p>
            <form id="bulk-domain-form">
              <textarea id="bulk-domains-input" class="form-control mono" rows="3" placeholder="client1.com&#10;client2.io"></textarea>
              <button class="btn btn-secondary btn-sm" type="submit" style="margin-top:10px">Import Domains</button>
            </form>
          </div>
        </div>

        <aside class="stack">
          <div class="panel">
            <h2 style="margin:0 0 8px;font-size:1.12rem">Upgrade Plan (Stripe)</h2>
            <p class="muted" style="margin:0 0 12px;font-size:0.86rem">Unlock faster checks, higher domain limits, Slack/Discord/webhooks, bulk import, and API access.</p>
            <div class="stack" style="gap:8px">
              <button class="btn btn-secondary btn-sm" type="button" data-upgrade-plan="starter">Pro - $149/mo (25 domains, hourly)</button>
              <button class="btn btn-primary btn-sm" type="button" data-upgrade-plan="growth">Agency - $399/mo (150 domains, 15-min, white-label) - Recommended</button>
              <button class="btn btn-secondary btn-sm" type="button" data-upgrade-plan="agency">Scale - $799/mo (500 domains, client portal)</button>
            </div>
          </div>

          <div class="panel">
            <h2 style="margin:0 0 10px;font-size:1.12rem">Alert Channels</h2>
            <div id="channels-list" style="margin-bottom:14px"></div>
            <form id="add-channel-form">
              <div class="form-group">
                <label for="channel-type">Type</label>
                <select id="channel-type" class="form-control">
                  <option value="email">Email (Resend)</option>
                  <option value="slack">Slack Incoming Webhook (Pro+)</option>
                  <option value="discord">Discord Webhook (Pro+)</option>
                  <option value="webhook">HMAC JSON Webhook (Pro+)</option>
                </select>
              </div>
              <div class="form-group">
                <label for="channel-label">Label</label>
                <input id="channel-label" class="form-control" type="text" placeholder="Ops Slack #alerts" />
              </div>
              <div class="form-group">
                <label for="channel-target">Email or HTTPS Webhook URL</label>
                <input id="channel-target" class="form-control mono" type="text" required placeholder="https://hooks.slack.com/services/..." />
              </div>
              <div class="form-group">
                <label for="channel-secret">Signing secret (optional, JSON webhook)</label>
                <input id="channel-secret" class="form-control mono" type="text" placeholder="optional-hmac-secret" />
              </div>
              <button class="btn btn-secondary btn-sm" type="submit">Add Channel</button>
            </form>
          </div>

          <div class="panel">
            <h2 style="margin:0 0 8px;font-size:1.12rem">REST API Key (Agency &amp; Scale)</h2>
            <p class="muted" style="margin:0 0 10px;font-size:0.84rem">Authenticate automated CI/CD or agency scripts with <code>Authorization: Bearer dp_live_...</code>.</p>
            <button id="generate-apikey-btn" class="btn btn-secondary btn-sm" type="button">Generate / Rotate API Key</button>
            <div id="apikey-output" style="margin-top:10px"></div>
          </div>

          <div class="panel">
            <h2 style="margin:0 0 10px;font-size:1.12rem">Recent Drift Alerts</h2>
            <div id="alerts-list"></div>
          </div>
        </aside>
      </div>
    </section>
  `;

  return renderLayout({
    title: 'Workspace Dashboard | DeliverPulse',
    description: 'Manage monitored domains, DNS diffs, alert channels, and Stripe billing.',
    canonicalUrl: `${config.baseUrl}/dashboard`,
    user,
    scripts: ['/public/dashboard.js'],
    body,
  });
}
