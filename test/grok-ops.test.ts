import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import type { ScannerResolvers } from '../src/scanner/types.js';

const execFileAsync = promisify(execFile);
const ADMIN_KEY = 'grok_cli_test_admin_key_1234567890';
const CLI_PATH = path.resolve(process.cwd(), 'scripts/grok-ops.mjs');

const MOCK_RESOLVERS: ScannerResolvers = {
  async resolveTxt(host) {
    if (host === 'healthy.com') return ['v=spf1 ip4:198.51.100.10 -all'];
    if (host === '_dmarc.healthy.com') return ['v=DMARC1; p=reject; rua=mailto:d@healthy.com'];
    if (host === 'google._domainkey.healthy.com') return ['v=DKIM1; k=rsa; p=MIIBIjAN'];
    if (host === '_mta-sts.healthy.com') return ['v=STSv1; id=2026'];
    if (host === 'default._bimi.healthy.com') return ['v=BIMI1; l=https://healthy.com/logo.svg'];
    if (host === 'broken-startup.io') return ['v=spf1 +all'];
    return [];
  },
  async resolveMx(host) {
    return [{ priority: 10, exchange: `mail.${host}` }];
  },
  async resolveAddresses() {
    return ['93.184.216.34'];
  },
  async inspectTls(host) {
    return {
      reachable: true,
      authorized: true,
      issuer: "Let's Encrypt",
      daysRemaining: host === 'broken-startup.io' ? 5 : 80,
    };
  },
  async fetchText(url) {
    if (url.includes('healthy.com/.well-known/mta-sts.txt')) {
      return { ok: true, status: 200, text: 'version: STSv1\nmode: enforce\nmax_age: 86400' };
    }
    return { ok: false, status: 404, text: '' };
  },
};

describe('Grok Ops CLI (scripts/grok-ops.mjs smoke and outreach)', () => {
  it('runs smoke --allow-unconfigured and generates compliant founder and agency outreach drafts', async () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      PORT: '0',
      DATABASE_PATH: ':memory:',
      SESSION_SECRET: 'test-session-secret-0123456789abcdef',
      ADMIN_API_KEY: ADMIN_KEY,
      ENABLE_MONITOR_WORKER: 'false',
    });

    const instance = createApp(config, { scannerResolvers: MOCK_RESOLVERS });
    const server = instance.app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${port}`;
      const env = { ...process.env, DELIVERPULSE_URL: base, ADMIN_API_KEY: ADMIN_KEY };

      // 1. smoke --allow-unconfigured succeeds across all public + admin endpoints
      const smokeOut = await execFileAsync('node', [CLI_PATH, 'smoke', '--allow-unconfigured'], {
        env,
      });
      const smokeJson = JSON.parse(smokeOut.stdout) as {
        ok: boolean;
        checks: Array<{ name: string; ok: boolean }>;
      };
      assert.equal(smokeJson.ok, true);
      assert.ok(smokeJson.checks.some((c) => c.name === 'GET /bulk-check' && c.ok));
      assert.ok(smokeJson.checks.some((c) => c.name === 'GET /benchmarks' && c.ok));
      assert.ok(smokeJson.checks.some((c) => c.name === 'GET /api/admin/metrics' && c.ok));

      // 2. outreach --type=founder filters out healthy.com and drafts only broken-startup.io
      const founderOut = await execFileAsync(
        'node',
        [
          CLI_PATH,
          'outreach',
          '--type=founder',
          '--address=123 Main St, Austin TX',
          'healthy.com',
          'broken-startup.io',
        ],
        { env },
      );
      const founderJson = JSON.parse(founderOut.stdout) as {
        auditedCount: number;
        qualifiedCount: number;
        skippedHealthyCount: number;
        drafts: Array<{ domain: string; subject: string; body: string }>;
      };
      assert.equal(founderJson.auditedCount, 2);
      assert.equal(founderJson.qualifiedCount, 1);
      assert.equal(founderJson.skippedHealthyCount, 1);
      assert.equal(founderJson.drafts[0]!.domain, 'broken-startup.io');
      assert.ok(founderJson.drafts[0]!.body.includes('Reply "stop"'));
      assert.ok(founderJson.drafts[0]!.body.includes('123 Main St, Austin TX'));
      assert.ok(founderJson.drafts[0]!.body.includes('/report/broken-startup.io'));

      // 3. outreach --type=agency includes /bulk-check pitch and printable PDF link
      const agencyOut = await execFileAsync(
        'node',
        [CLI_PATH, 'outreach', '--type=agency', 'healthy.com'],
        { env },
      );
      const agencyJson = JSON.parse(agencyOut.stdout) as {
        qualifiedCount: number;
        drafts: Array<{ domain: string; body: string }>;
      };
      assert.equal(agencyJson.qualifiedCount, 1);
      assert.ok(agencyJson.drafts[0]!.body.includes('/bulk-check'));
      assert.ok(agencyJson.drafts[0]!.body.includes('Print / Save Client PDF'));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      instance.close();
    }
  });
});
