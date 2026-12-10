import type { CheckResult, DnsFixRecommendation, ScannerResolvers } from './types.js';
import { isPrivateOrReservedIp } from './validate.js';

export async function analyzeSsl(
  domain: string,
  resolvers: ScannerResolvers,
): Promise<{ check: CheckResult; fixes: DnsFixRecommendation[] }> {
  const fixes: DnsFixRecommendation[] = [];
  const addresses = await resolvers.resolveAddresses(domain);
  const publicIp = addresses.find((ip) => !isPrivateOrReservedIp(ip));

  if (!publicIp) {
    return {
      check: {
        key: 'ssl',
        label: 'HTTPS SSL/TLS Certificate',
        status: 'warn',
        score: 4,
        maxScore: 10,
        summary:
          addresses.length === 0
            ? 'No public A/AAAA web record resolved for apex domain (HTTPS check skipped).'
            : 'Resolved address is private/reserved; HTTPS probe blocked for SSRF safety.',
        details: { reachable: false, addressesCount: addresses.length },
      },
      fixes,
    };
  }

  const cert = await resolvers.inspectTls(domain, publicIp);
  if (!cert.reachable) {
    return {
      check: {
        key: 'ssl',
        label: 'HTTPS SSL/TLS Certificate',
        status: 'warn',
        score: 3,
        maxScore: 10,
        summary: `Could not connect on HTTPS port 443 (${cert.error ?? 'timeout or refused'}).`,
        details: { reachable: false, error: cert.error ?? 'unreachable' },
      },
      fixes,
    };
  }

  const days = cert.daysRemaining ?? -1;
  if (!cert.authorized || days <= 0) {
    fixes.push({
      check: 'ssl',
      priority: 'critical',
      title: 'Renew or fix your HTTPS SSL certificate immediately',
      recordType: 'TLS',
      host: `${domain}:443`,
      value: 'Renew TLS certificate via Let’s Encrypt, Cloudflare, or your hosting provider.',
      explanation: !cert.authorized
        ? `TLS certificate failed trust verification (${cert.authorizationError ?? 'untrusted'}).`
        : 'TLS certificate has expired, breaking HTTPS links and MTA-STS/BIMI trust.',
    });
    return {
      check: {
        key: 'ssl',
        label: 'HTTPS SSL/TLS Certificate',
        status: 'fail',
        score: 0,
        maxScore: 10,
        summary:
          days <= 0
            ? 'SSL certificate is expired.'
            : `SSL certificate is untrusted (${cert.authorizationError ?? 'verification failed'}).`,
        details: { ...cert },
      },
      fixes,
    };
  }

  if (days <= 14) {
    fixes.push({
      check: 'ssl',
      priority: 'recommended',
      title: `Renew SSL certificate (expires in ${days} days)`,
      recordType: 'TLS',
      host: `${domain}:443`,
      value: 'Verify automatic ACME/Let’s Encrypt renewal before expiry.',
      explanation: `Certificate expires on ${cert.validTo}.`,
    });
    return {
      check: {
        key: 'ssl',
        label: 'HTTPS SSL/TLS Certificate',
        status: 'warn',
        score: 6,
        maxScore: 10,
        summary: `Valid SSL certificate, but expiring soon (${days} days remaining).`,
        details: { ...cert },
      },
      fixes,
    };
  }

  return {
    check: {
      key: 'ssl',
      label: 'HTTPS SSL/TLS Certificate',
      status: 'pass',
      score: 10,
      maxScore: 10,
      summary: `Valid trusted TLS certificate (${days} days remaining${cert.issuer ? `, issuer: ${cert.issuer}` : ''}).`,
      details: { ...cert },
    },
    fixes,
  };
}
