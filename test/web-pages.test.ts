import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import type { ScannerResolvers } from '../src/scanner/types.js';

const MOCK_RESOLVERS: ScannerResolvers = {
  async resolveTxt(host) {
    if (host === 'acme.com') return ['v=spf1 include:_spf.google.com -all'];
    if (host === '_spf.google.com') return ['v=spf1 ip4:209.85.128.0/17 ~all'];
    if (host === '_dmarc.acme.com') return ['v=DMARC1; p=reject; rua=mailto:dmarc@acme.com'];
    return [];
  },
  async resolveMx() {
    return [{ priority: 10, exchange: 'smtp.google.com' }];
  },
  async resolveAddresses() {
    return ['93.184.216.34'];
  },
  async inspectTls() {
    return { reachable: true, authorized: true, issuer: "Let's Encrypt", daysRemaining: 75 };
  },
  async fetchText() {
    return { ok: false, status: 404, text: '' };
  },
};

describe('Public web UI, shareable reports, SVG badges, SEO guides, and auth redirects', () => {
  it('renders landing, report, SVG badge, guides, robots, sitemap, and auth-gated dashboard', async () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      PORT: '0',
      DATABASE_PATH: ':memory:',
      SESSION_SECRET: 'test-session-secret-0123456789abcdef',
      BASE_URL: 'https://deliverpulse.example',
      ENABLE_MONITOR_WORKER: 'false',
    });

    const instance = createApp(config, { scannerResolvers: MOCK_RESOLVERS });
    const server = instance.app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${port}`;

      // Landing page + size budget (< 150 KB constraint) + v1.2 taste checks
      const homeRes = await fetch(`${base}/`);
      assert.equal(homeRes.status, 200);
      const homeHtml = await homeRes.text();
      assert.ok(homeHtml.includes('DeliverPulse'));
      assert.ok(homeHtml.includes('Inter+Tight'));
      assert.ok(!homeHtml.includes('Fraunces'));
      assert.ok(!homeHtml.includes('high-margin'));
      assert.ok(homeHtml.includes('SPF, DMARC and SSL drift,'));
      assert.ok(homeHtml.includes('caught before spam.'));
      assert.ok(homeHtml.includes('hero-studio-card'));
      assert.ok(homeHtml.includes('spf-meter'));
      assert.ok(homeHtml.includes('ops-band'));
      assert.ok(homeHtml.includes('application/ld+json'));
      assert.ok(
        homeHtml.includes('$149') && homeHtml.includes('$399') && homeHtml.includes('$799'),
      );
      assert.ok(!homeHtml.includes('$29') && !homeHtml.includes('$199'));
      assert.ok(homeHtml.includes('Recommended'));
      assert.ok(homeHtml.includes('rel="icon"'));
      assert.ok(Buffer.byteLength(homeHtml, 'utf8') < 150_000);
      assert.equal((await fetch(`${base}/favicon.ico`)).status, 204);

      // RFC 8461 MTA-STS policy endpoint (mode: testing)
      const stsRes = await fetch(`${base}/.well-known/mta-sts.txt`);
      assert.equal(stsRes.status, 200);
      assert.ok(stsRes.headers.get('content-type')?.includes('text/plain'));
      const stsText = await stsRes.text();
      assert.ok(stsText.includes('version: STSv1'));
      assert.ok(stsText.includes('mode: testing'));
      assert.ok(stsText.includes('mx: feedback-smtp.us-east-1.amazonses.com'));

      // Shareable report + invalid host rejection + score ring + SPF meter + sticky CTA + OG meta
      const reportRes = await fetch(`${base}/report/acme.com`);
      assert.equal(reportRes.status, 200);
      const reportHtml = await reportRes.text();
      assert.ok(reportHtml.includes('acme.com Email Deliverability Report'));
      assert.ok(reportHtml.includes('/api/badge/acme.com.svg'));
      assert.ok(reportHtml.includes('/api/og/acme.com.png'));
      assert.ok(reportHtml.includes('twitter:card'));
      assert.ok(reportHtml.includes('spf-meter'));
      assert.ok(reportHtml.includes('sticky-monitor-bar'));
      assert.ok(reportHtml.includes('Print / Save Client PDF'));
      assert.ok(reportHtml.includes('Start Free Monitoring'));

      const badReport = await fetch(`${base}/report/localhost`);
      assert.equal(badReport.status, 400);

      // Real PNG Open Graph images (report + benchmark)
      for (const ogPath of ['/api/og/acme.com.png', '/api/og/benchmarks.png']) {
        const ogRes = await fetch(`${base}${ogPath}`);
        assert.equal(ogRes.status, 200);
        assert.ok(ogRes.headers.get('content-type')?.includes('image/png'));
        const buf = Buffer.from(await ogRes.arrayBuffer());
        assert.deepEqual(
          Array.from(buf.subarray(0, 8)),
          [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
        );
      }

      // SVG status badge
      const badgeRes = await fetch(`${base}/api/badge/acme.com.svg`);
      assert.equal(badgeRes.status, 200);
      assert.ok(badgeRes.headers.get('content-type')?.includes('image/svg+xml'));
      const svg = await badgeRes.text();
      assert.ok(svg.includes('<svg') && svg.includes('DeliverPulse'));

      // Benchmarks + competitor alternative SEO pages + guides + robots + sitemap
      const benchRes = await fetch(`${base}/benchmarks`);
      assert.equal(benchRes.status, 200);
      const benchHtml = await benchRes.text();
      assert.ok(benchHtml.includes('2026 B2B SaaS Email Deliverability Benchmark'));
      assert.ok(benchHtml.includes('ops-band'));
      assert.ok(benchHtml.includes('github.com'));

      for (const altSlug of ['mxtoolbox', 'easydmarc']) {
        const altRes = await fetch(`${base}/alternatives/${altSlug}`);
        assert.equal(altRes.status, 200);
      }
      assert.equal((await fetch(`${base}/alternatives/unknown-tool`)).status, 404);

      for (const slug of ['spf-10-lookup-limit', 'dmarc-setup', 'dkim-verification']) {
        const gRes = await fetch(`${base}/guides/${slug}`);
        assert.equal(gRes.status, 200);
      }
      assert.equal((await fetch(`${base}/guides/does-not-exist`)).status, 404);

      const robots = await (await fetch(`${base}/robots.txt`)).text();
      assert.ok(robots.includes('Sitemap: https://deliverpulse.example/sitemap.xml'));
      const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
      assert.ok(sitemap.includes('/bulk-check'));
      assert.ok(sitemap.includes('/benchmarks'));
      assert.ok(sitemap.includes('/alternatives/mxtoolbox'));
      assert.ok(sitemap.includes('/guides/spf-10-lookup-limit'));

      // Agency 5-domain bulk checker page + API (SSRF rejection, 5-domain cap, sorting)
      const bulkPageRes = await fetch(`${base}/bulk-check`);
      assert.equal(bulkPageRes.status, 200);
      const bulkPageHtml = await bulkPageRes.text();
      assert.ok(bulkPageHtml.includes('Audit up to 5 client sending domains in parallel.'));
      assert.ok(bulkPageHtml.includes('/signup?plan=agency'));

      const bulkBadRes = await fetch(`${base}/api/scan/bulk`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ domains: 'localhost\n127.0.0.1' }),
      });
      assert.equal(bulkBadRes.status, 400);

      const bulkOkRes = await fetch(`${base}/api/scan/bulk`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          domains: 'acme.com\nbroken.io\nlocalhost\nthree.io\nfour.io\nfive.io\nsix.io',
        }),
      });
      assert.equal(bulkOkRes.status, 200);
      const bulkData = (await bulkOkRes.json()) as {
        scannedCount: number;
        truncated: boolean;
        invalid: Array<{ input: string }>;
        results: Array<{ domain: string; score: number; spfLookups: number; dmarcPolicy: string }>;
      };
      assert.equal(bulkData.scannedCount, 5);
      assert.equal(bulkData.truncated, true);
      assert.equal(bulkData.invalid.length, 1);
      assert.equal(bulkData.invalid[0]!.input, 'localhost');
      // Sorted worst score first: broken.io has no SPF/DMARC in mock so scores lower than acme.com
      assert.ok(bulkData.results[0]!.score <= bulkData.results[bulkData.results.length - 1]!.score);
      const acmeBulk = bulkData.results[bulkData.results.length - 1]!;
      assert.equal(acmeBulk.domain, 'acme.com');
      assert.equal(acmeBulk.spfLookups, 1);
      assert.equal(acmeBulk.dmarcPolicy, 'reject');

      // Signup with paid plan + domain + email renders checkout handoff banner
      const signupPageRes = await fetch(
        `${base}/signup?plan=agency&domain=acme.com&email=ops@acme.com`,
      );
      assert.equal(signupPageRes.status, 200);
      const signupPageHtml = await signupPageRes.text();
      assert.ok(signupPageHtml.includes('Selected plan: Scale ($799/mo)'));
      assert.ok(signupPageHtml.includes('Create Account &amp; Checkout ($799/mo)'));
      assert.ok(signupPageHtml.includes('acme.com'));
      assert.ok(signupPageHtml.includes('value="ops@acme.com"'));

      // Dashboard redirects when unauthenticated, renders after signup
      const unauthDash = await fetch(`${base}/dashboard`, { redirect: 'manual' });
      assert.equal(unauthDash.status, 302);
      assert.ok(unauthDash.headers.get('location')?.startsWith('/login'));

      const signup = await fetch(`${base}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'ui@acme.com', password: 'StrongPassword123!' }),
      });
      const cookie = signup.headers.get('set-cookie')?.split(';')[0] ?? '';
      const authedDash = await fetch(`${base}/dashboard`, { headers: { cookie } });
      assert.equal(authedDash.status, 200);
      const dashHtml = await authedDash.text();
      assert.ok(dashHtml.includes('Monitoring Workspace'));
      assert.ok(dashHtml.includes('ui@acme.com'));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      instance.close();
    }
  });
});
