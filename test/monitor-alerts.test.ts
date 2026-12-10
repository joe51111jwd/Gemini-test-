import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import type { ScannerResolvers } from '../src/scanner/types.js';

describe('Monitoring, snapshot diffing, quotas, and multi-channel alerting', () => {
  it('enforces plan quotas, detects SPF drift on re-scan, dispatches HMAC webhooks, and logs delivery failures explicitly', async () => {
    let spfBroken = false;
    const resolvers: ScannerResolvers = {
      async resolveTxt(host) {
        if (host === 'acme.com') {
          return spfBroken ? ['v=spf1 +all'] : ['v=spf1 include:_spf.google.com -all'];
        }
        if (host === '_spf.google.com') return ['v=spf1 ip4:209.85.128.0/17 ~all'];
        if (host === '_dmarc.acme.com') {
          return ['v=DMARC1; p=reject; rua=mailto:dmarc@acme.com'];
        }
        if (host === 'google._domainkey.acme.com') {
          return ['v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA'];
        }
        return [];
      },
      async resolveMx() {
        return [{ priority: 10, exchange: 'smtp.google.com' }];
      },
      async resolveAddresses() {
        return ['93.184.216.34'];
      },
      async inspectTls() {
        return {
          reachable: true,
          authorized: true,
          issuer: "Let's Encrypt",
          daysRemaining: 60,
        };
      },
      async fetchText() {
        return { ok: false, status: 404, text: '' };
      },
    };

    const webhookCalls: Array<{ url: string; headers: Record<string, string>; body: string }> = [];
    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const body = String(init?.body ?? '');
      webhookCalls.push({ url, headers, body });
      if (url.includes('fail-endpoint')) {
        return new Response('Upstream error', { status: 502 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    const config = loadConfig({
      NODE_ENV: 'test',
      PORT: '0',
      DATABASE_PATH: ':memory:',
      SESSION_SECRET: 'test-session-secret-0123456789abcdef',
      RESEND_API_KEY: '', // intentionally empty to verify honest 'skipped' logging
      ENABLE_MONITOR_WORKER: 'false',
    });

    const instance = createApp(config, {
      scannerResolvers: resolvers,
      alertFetchFn: mockFetch,
      skipWebhookDnsValidation: true,
    });
    const server = instance.app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${port}`;

      // 1. Public scan works without auth and rejects SSRF host
      const badScan = await fetch(`${base}/api/scan`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ domain: '127.0.0.1' }),
      });
      assert.equal(badScan.status, 400);

      const pubScan = await fetch(`${base}/api/scan`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ domain: 'acme.com' }),
      });
      assert.equal(pubScan.status, 200);
      const pubBody = (await pubScan.json()) as { report: { score: number }; reportUrl: string };
      assert.equal(pubBody.report.score, 90);
      assert.ok(pubBody.reportUrl.endsWith('/report/acme.com'));

      // 2. Signup and test Free plan 1-domain quota
      const signup = await fetch(`${base}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'ops@acme.com', password: 'StrongPassword123!' }),
      });
      const cookie = signup.headers.get('set-cookie')?.split(';')[0] ?? '';
      const { user } = (await signup.json()) as { user: { id: string } };

      const add1 = await fetch(`${base}/api/domains`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify({ domain: 'acme.com' }),
      });
      assert.equal(add1.status, 201);
      const added1 = (await add1.json()) as { domain: { id: string } };

      const add2Blocked = await fetch(`${base}/api/domains`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify({ domain: 'second.com' }),
      });
      assert.equal(add2Blocked.status, 403);

      // 3. Upgrade user to Growth in DB -> bulk CSV import + webhook channels unlocked
      instance.db.users.syncSubscription({
        userId: user.id,
        plan: 'growth',
        stripeCustomerId: 'cus_1',
        stripeSubscriptionId: 'sub_1',
        subscriptionStatus: 'active',
        currentPeriodEnd: null,
      });

      const bulkRes = await fetch(`${base}/api/domains/bulk`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify({ domains: 'beta.io\ngamma.io\nlocalhost' }),
      });
      assert.equal(bulkRes.status, 201);
      const bulkData = (await bulkRes.json()) as { added: string[]; skipped: unknown[] };
      assert.deepEqual(bulkData.added, ['beta.io', 'gamma.io']);
      assert.equal(bulkData.skipped.length, 1);

      // 4. Add signed webhook channel + failing webhook channel
      const secret = 'wh_test_secret_abc';
      const chOk = await fetch(`${base}/api/channels`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify({
          type: 'webhook',
          label: 'Ops Webhook',
          target: 'https://hooks.example.com/ok',
          secret,
        }),
      });
      assert.equal(chOk.status, 201);

      const chFail = await fetch(`${base}/api/channels`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify({
          type: 'webhook',
          label: 'Broken Endpoint',
          target: 'https://hooks.example.com/fail-endpoint',
        }),
      });
      assert.equal(chFail.status, 201);

      // 5. Mutate DNS (SPF breaks to +all) and run manual re-scan -> diffs + alerts dispatched!
      spfBroken = true;
      const rescan = await fetch(`${base}/api/domains/${added1.domain.id}/scan`, {
        method: 'POST',
        headers: { cookie },
      });
      assert.equal(rescan.status, 200);
      const rescanBody = (await rescan.json()) as {
        snapshot: { score: number; diffs: Array<{ kind: string; severity: string }> };
        alertsSent: number;
        alertsSkipped: number;
        alertsFailed: number;
      };
      assert.equal(rescanBody.snapshot.score, 65);
      assert.ok(rescanBody.snapshot.diffs.some((d) => d.kind === 'status_regression'));
      assert.equal(rescanBody.alertsSent, 1);
      assert.equal(rescanBody.alertsSkipped, 1); // account email skipped honestly without RESEND_API_KEY
      assert.equal(rescanBody.alertsFailed, 1); // 502 endpoint explicitly recorded as failed

      // Verify HMAC-SHA256 webhook signature
      const okCall = webhookCalls.find((c) => c.url.includes('/ok'));
      assert.ok(okCall);
      const expectedSig = `sha256=${crypto.createHmac('sha256', secret).update(okCall.body).digest('hex')}`;
      assert.equal(okCall.headers['x-deliverpulse-signature'], expectedSig);

      // 6. Export CSV and JSON audit reports
      const csvRes = await fetch(`${base}/api/domains/${added1.domain.id}/export?format=csv`, {
        headers: { cookie },
      });
      assert.equal(csvRes.status, 200);
      const csvText = await csvRes.text();
      assert.ok(csvText.includes('scanned_at,hostname,score,grade'));
      assert.ok(csvText.includes('acme.com'));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      instance.close();
    }
  });
});
