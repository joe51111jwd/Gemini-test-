import type { UserRecord } from '../db/types.js';

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface LayoutOptions {
  title: string;
  description: string;
  canonicalUrl: string;
  user?: UserRecord;
  jsonLd?: Record<string, unknown>;
  scripts?: string[];
  body: string;
}

export function renderLayout(opts: LayoutOptions): string {
  const jsonLdTag = opts.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(opts.jsonLd).replace(/</g, '\\u003c')}</script>`
    : '';
  const scriptTags = (opts.scripts ?? [])
    .map((src) => `<script src="${esc(src)}" defer></script>`)
    .join('\n');

  const navCta = opts.user
    ? `<a class="btn btn-primary btn-sm" href="/dashboard">Dashboard</a>`
    : `<a class="btn btn-secondary btn-sm" href="/login">Log in</a>
       <a class="btn btn-primary btn-sm" href="/signup">Start free</a>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(opts.title)}</title>
  <meta name="description" content="${esc(opts.description)}" />
  <link rel="canonical" href="${esc(opts.canonicalUrl)}" />
  <meta property="og:title" content="${esc(opts.title)}" />
  <meta property="og:description" content="${esc(opts.description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${esc(opts.canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230d6b5e'/%3E%3Ctext x='16' y='21' text-anchor='middle' fill='%23ffffff' font-family='monospace' font-size='14' font-weight='700'%3EDP%3C/text%3E%3C/svg%3E" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=JetBrains+Mono:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/public/styles.css" />
  ${jsonLdTag}
</head>
<body>
  <header class="site-header">
    <div class="container nav-row">
      <a class="brand" href="/">
        <span class="brand-mark">DP</span>
        <span>DeliverPulse</span>
      </a>
      <nav class="nav-links" aria-label="Main navigation">
        <a href="/#scanner">Live Scanner</a>
        <a href="/bulk-check">Bulk Check</a>
        <a href="/benchmarks">2026 Benchmark</a>
        <a href="/#pricing">Pricing</a>
        <a href="/guides/spf-10-lookup-limit">SPF Guide</a>
      </nav>
      <div class="nav-actions">${navCta}</div>
    </div>
  </header>
  <main>${opts.body}</main>
  <footer class="site-footer">
    <div class="container footer-row">
      <div>
        <strong>DeliverPulse</strong>: Automated SPF, DKIM, DMARC, MX, MTA-STS, BIMI, DNSBL, and SSL monitoring for B2B email teams.
      </div>
      <div class="footer-links">
        <a href="/bulk-check">Bulk Check</a>
        <a href="/benchmarks">2026 Benchmark</a>
        <a href="/#pricing">Pricing</a>
        <a href="/alternatives/mxtoolbox">vs MXToolbox</a>
        <a href="/alternatives/easydmarc">vs EasyDMARC</a>
        <a href="/guides/spf-10-lookup-limit">SPF Guide</a>
        <a href="/guides/dmarc-setup">DMARC Guide</a>
        <a href="/guides/dkim-verification">DKIM Guide</a>
      </div>
    </div>
  </footer>
  ${scriptTags}
</body>
</html>`;
}
