import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scanDomain } from '../src/scanner/index.js';
import {
  InvalidDomainError,
  isPrivateOrReservedIp,
  normalizeDomain,
} from '../src/scanner/validate.js';
import type { ScannerResolvers } from '../src/scanner/types.js';

function makeResolvers(overrides: Partial<ScannerResolvers> = {}): ScannerResolvers {
  return {
    async resolveTxt() {
      return [];
    },
    async resolveMx() {
      return [];
    },
    async resolveAddresses() {
      return ['93.184.216.34'];
    },
    async inspectTls() {
      return {
        reachable: true,
        authorized: true,
        issuer: "Let's Encrypt",
        subject: 'acme.com',
        validFrom: '2026-10-01T00:00:00Z',
        validTo: '2027-03-01T00:00:00Z',
        daysRemaining: 80,
      };
    },
    async fetchText() {
      return { ok: false, status: 404, text: '' };
    },
    ...overrides,
  };
}

describe('Domain validation and SSRF protection', () => {
  it('normalizes URLs and emails to clean lowercase FQDNs', () => {
    assert.equal(normalizeDomain('  HTTPS://Acme.COM/pricing?x=1 '), 'acme.com');
    assert.equal(normalizeDomain('founder@sub.acme.io'), 'sub.acme.io');
    assert.equal(normalizeDomain('stripe.com.'), 'stripe.com');
  });

  it('rejects localhost, internal TLDs, IP literals, and malformed inputs', () => {
    for (const bad of [
      '',
      'localhost',
      'api.localhost',
      'db.internal',
      'printer.local',
      '127.0.0.1',
      '169.254.169.254',
      '::1',
      'notadomain',
      '-bad.com',
      'bad..com',
    ]) {
      assert.throws(() => normalizeDomain(bad), InvalidDomainError, `Expected reject for ${bad}`);
    }
  });

  it('detects private and cloud metadata IP ranges accurately', () => {
    assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
    assert.equal(isPrivateOrReservedIp('10.0.1.5'), true);
    assert.equal(isPrivateOrReservedIp('172.16.0.1'), true);
    assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
    assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
    assert.equal(isPrivateOrReservedIp('::1'), true);
    assert.equal(isPrivateOrReservedIp('93.184.216.34'), false);
    assert.equal(isPrivateOrReservedIp('1.1.1.1'), false);
  });
});

describe('DeliverPulse DNS and SSL scanner engine', () => {
  it('scores a fully hardened domain 100 (A+) with zero fixes', async () => {
    const resolvers = makeResolvers({
      async resolveTxt(host) {
        if (host === 'acme.com') return ['v=spf1 include:_spf.google.com -all'];
        if (host === '_spf.google.com') return ['v=spf1 ip4:209.85.128.0/17 ~all'];
        if (host === '_dmarc.acme.com') {
          return ['v=DMARC1; p=reject; pct=100; rua=mailto:dmarc@acme.com'];
        }
        if (host === 'google._domainkey.acme.com') {
          return ['v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA'];
        }
        if (host === '_mta-sts.acme.com') return ['v=STSv1; id=20261201'];
        if (host === 'default._bimi.acme.com') {
          return ['v=BIMI1; l=https://acme.com/logo.svg'];
        }
        return [];
      },
      async resolveMx() {
        return [{ priority: 10, exchange: 'smtp.google.com' }];
      },
      async fetchText() {
        return { ok: true, status: 200, text: 'version: STSv1\nmode: enforce\nmax_age: 86400' };
      },
    });

    const report = await scanDomain('acme.com', { resolvers });
    assert.equal(report.score, 100);
    assert.equal(report.grade, 'A+');
    assert.equal(report.mailProvider, 'Google Workspace');
    assert.equal(report.fixes.length, 0);
  });

  it('detects RFC 7208 SPF >10 recursive DNS lookup violation and generates critical fix', async () => {
    const resolvers = makeResolvers({
      async resolveTxt(host) {
        if (host === 'overlimit.com') {
          return [
            'v=spf1 include:s1.example.net include:s2.example.net include:s3.example.net include:s4.example.net include:s5.example.net include:s6.example.net -all',
          ];
        }
        if (host.endsWith('.example.net')) {
          return ['v=spf1 a mx ~all'];
        }
        return [];
      },
      async resolveMx() {
        return [{ priority: 10, exchange: 'mail.protection.outlook.com' }];
      },
    });

    const report = await scanDomain('overlimit.com', { resolvers });
    const spf = report.checks.find((c) => c.key === 'spf');
    assert.equal(spf?.status, 'fail');
    assert.ok(Number(spf?.details.dnsLookups) > 10);
    assert.ok(report.fixes.some((f) => f.check === 'spf' && f.priority === 'critical'));
    assert.equal(report.mailProvider, 'Microsoft 365');
  });

  it('flags missing SPF, missing DMARC, +all spoofing risk, and expired SSL', async () => {
    const resolvers = makeResolvers({
      async resolveTxt(host) {
        if (host === 'risky.com') return ['v=spf1 +all'];
        return [];
      },
      async inspectTls() {
        return {
          reachable: true,
          authorized: false,
          authorizationError: 'CERT_HAS_EXPIRED',
          daysRemaining: -3,
        };
      },
    });

    const report = await scanDomain('risky.com', { resolvers });
    assert.equal(report.grade, 'F');
    assert.equal(report.checks.find((c) => c.key === 'spf')?.status, 'fail');
    assert.equal(report.checks.find((c) => c.key === 'dmarc')?.status, 'fail');
    assert.equal(report.checks.find((c) => c.key === 'ssl')?.status, 'fail');
    assert.ok(report.fixes.length >= 3);
  });

  it('blocks SSL probe cleanly if DNS resolves to private metadata IP', async () => {
    let tlsCalled = false;
    const resolvers = makeResolvers({
      async resolveAddresses() {
        return ['169.254.169.254'];
      },
      async inspectTls() {
        tlsCalled = true;
        return { reachable: true, authorized: true, daysRemaining: 90 };
      },
    });

    const report = await scanDomain('ssrf-check.com', { resolvers });
    assert.equal(tlsCalled, false);
    assert.equal(report.checks.find((c) => c.key === 'ssl')?.status, 'warn');
  });

  it('supports custom DKIM selectors supplied by customer monitoring config', async () => {
    const resolvers = makeResolvers({
      async resolveTxt(host) {
        if (host === 'custom2026._domainkey.agency.io') {
          return ['v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA'];
        }
        return [];
      },
    });

    const report = await scanDomain('agency.io', {
      customSelectors: ['custom2026'],
      resolvers,
    });
    const dkim = report.checks.find((c) => c.key === 'dkim');
    assert.equal(dkim?.status, 'pass');
    assert.deepEqual(dkim?.details.foundSelectors, ['custom2026']);
  });

  it('flags listed DNSBL IPs with critical penalty while ignoring resolver query-refused codes (127.255.255.254)', async () => {
    const resolvers = makeResolvers({
      async resolveMx() {
        return [{ priority: 10, exchange: 'mail.badrep.io' }];
      },
      async resolveAddresses(host) {
        if (host === 'mail.badrep.io' || host === 'badrep.io') return ['198.51.100.7'];
        // Real SpamCop listing
        if (host === '7.100.51.198.bl.spamcop.net') return ['127.0.0.2'];
        // Query-refused error code on Barracuda (must NOT cause false positive)
        if (host === '7.100.51.198.b.barracudacentral.org') return ['127.255.255.254'];
        return [];
      },
    });

    const report = await scanDomain('badrep.io', { resolvers });
    const dnsbl = report.checks.find((c) => c.key === 'dnsbl');
    assert.equal(dnsbl?.status, 'fail');
    assert.equal(dnsbl?.score, -25);
    const listings = dnsbl?.details.listings as Array<{ name: string }>;
    assert.equal(listings.length, 1);
    assert.equal(listings[0]?.name, 'SpamCop');
    assert.ok(report.fixes.some((f) => f.check === 'dnsbl' && f.priority === 'critical'));
  });

  it('counts SPF macro includes cleanly without triggering false void lookups', async () => {
    const queried: string[] = [];
    const resolvers = makeResolvers({
      async resolveTxt(host) {
        queried.push(host);
        if (host === 'macro.io') {
          return ['v=spf1 include:%{i}._ip.%{h}._ehlo.%{d}._spf.vali.email ~all'];
        }
        return [];
      },
    });

    const report = await scanDomain('macro.io', { resolvers });
    const spf = report.checks.find((c) => c.key === 'spf');
    assert.equal(spf?.status, 'pass');
    assert.equal(spf?.details.dnsLookups, 1);
    assert.equal(spf?.details.voidLookups, 0);
    assert.equal(
      queried.some((q) => q.includes('%{')),
      false,
    );
  });
});
