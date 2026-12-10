import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import type { ScannerResolvers } from '../src/scanner/types.js';

const MOCK_RESOLVERS: ScannerResolvers = {
  async resolveTxt(host) {
    if (host === 'healthy.io') return ['v=spf1 include:_spf.google.com -all'];
    if (host === '_spf.google.com') return ['v=spf1 ip4:209.85.128.0/17 ~all'];
    if (host === '_dmarc.healthy.io') return ['v=DMARC1; p=reject; rua=mailto:dmarc@healthy.io'];
    return [];
  },
  async resolveMx(host) {
    if (host === 'healthy.io') return [{ priority: 10, exchange: 'smtp.google.com' }];
    return [];
  },
  async resolveAddresses() {
    return ['93.184.216.34'];
  },
  async inspectTls() {
    return { reachable: true, authorized: true, issuer: "Let's Encrypt", daysRemaining: 80 };
  },
  async fetchText() {
    return { ok: false, status: 404, text: '' };
  },
};

describe('Grok Bot Admin Ops API', () => {
  it('enforces X-Admin-Key auth, returns truthful MRR metrics, and sorts batch audits worst-first', async () => {
    const adminKey = 'admin-secret-key-0123456789abcdef';
    const config = loadConfig({
      NODE_ENV: 'test',
      PORT: '0',
      DATABASE_PATH: ':memory:',
      SESSION_SECRET: 'test-session-secret-0123456789abcdef',
      ADMIN_API_KEY: adminKey,
      BASE_URL: 'https://deliverpulse.example',
      ENABLE_MONITOR_WORKER: 'false',
    });

    const instance = createApp(config, { scannerResolvers: MOCK_RESOLVERS });
    const server = instance.app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${port}`;

      // Missing/wrong key rejected
      assert.equal((await fetch(`${base}/api/admin/metrics`)).status, 401);
      assert.equal(
        (await fetch(`${base}/api/admin/metrics`, { headers: { 'x-admin-key': 'wrong' } })).status,
        401,
      );

      // Valid metrics start at 0 MRR (never fake data)
      const m1 = await fetch(`${base}/api/admin/metrics`, {
        headers: { 'x-admin-key': adminKey },
      });
      assert.equal(m1.status, 200);
      const m1Data = (await m1.json()) as { mrrUsd: number; activePaidSubscribers: number };
      assert.equal(m1Data.mrrUsd, 0);
      assert.equal(m1Data.activePaidSubscribers, 0);

      // Batch audit scans domains and sorts lowest score first for value-first outreach
      const batchRes = await fetch(`${base}/api/admin/audit-batch`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-admin-key': adminKey },
        body: JSON.stringify({ domains: ['healthy.io', 'broken.io', 'localhost'] }),
      });
      assert.equal(batchRes.status, 200);
      const batch = (await batchRes.json()) as {
        auditedCount: number;
        invalid: unknown[];
        audits: Array<{ domain: string; score: number; reportUrl: string }>;
      };
      assert.equal(batch.auditedCount, 2);
      assert.equal(batch.invalid.length, 1);
      assert.equal(batch.audits[0]?.domain, 'broken.io');
      assert.equal(batch.audits[1]?.domain, 'healthy.io');
      assert.ok(batch.audits[0]?.reportUrl.endsWith('/report/broken.io'));

      // Run due monitors endpoint succeeds
      const runRes = await fetch(`${base}/api/admin/run-monitors`, {
        method: 'POST',
        headers: { 'x-admin-key': adminKey },
      });
      assert.equal(runRes.status, 200);
      const runData = (await runRes.json()) as { checked: number };
      assert.equal(runData.checked, 0);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      instance.close();
    }
  });

  it('returns 503 when ADMIN_API_KEY is not configured', async () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      PORT: '0',
      DATABASE_PATH: ':memory:',
      SESSION_SECRET: 'test-session-secret-0123456789abcdef',
      ADMIN_API_KEY: '',
      ENABLE_MONITOR_WORKER: 'false',
    });
    const instance = createApp(config);
    const server = instance.app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const res = await fetch(`http://127.0.0.1:${port}/api/admin/metrics`, {
        headers: { 'x-admin-key': 'anything' },
      });
      assert.equal(res.status, 503);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      instance.close();
    }
  });
});
