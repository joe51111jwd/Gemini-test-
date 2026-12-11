import dns from 'node:dns/promises';
import tls from 'node:tls';
import type { Grade, MxRecord, ScanReport, ScannerResolvers, TlsCertInfo } from './types.js';
import { isPrivateOrReservedIp, normalizeDomain, sanitizeDkimSelectors } from './validate.js';
import { analyzeSpf } from './spf-check.js';
import { analyzeDkim, analyzeDmarc } from './dmarc-dkim-check.js';
import { analyzeMtaStsAndBimi, analyzeMx } from './mx-transport-check.js';
import { analyzeSsl } from './ssl-check.js';
import { analyzeDnsbl } from './dnsbl-check.js';

const NETWORK_TIMEOUT_MS = 3000;

function raceTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('DNS timeout')), ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err: unknown) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

interface DohAnswer {
  type: number;
  data: string;
}

interface DohResponse {
  Status?: number;
  Answer?: DohAnswer[];
}

function unquoteDnsTxt(raw: string): string {
  // DoH returns RFC 1035 quoted strings like "\"v=spf1 \" \"include:...\""
  const trimmed = raw.trim();
  if (!trimmed.startsWith('"')) return trimmed;
  const parts: string[] = [];
  const regex = /"((?:\\.|[^"\\])*)"/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(trimmed)) !== null) {
    parts.push((match[1] ?? '').replace(/\\"/g, '"').replace(/\\\\/g, '\\'));
  }
  return parts.length > 0 ? parts.join('') : trimmed.replace(/^"|"$/g, '');
}

async function queryDoh(hostname: string, type: 'TXT' | 'MX' | 'A' | 'AAAA'): Promise<DohAnswer[]> {
  const endpoints = [
    `https://dns.google/resolve?name=${encodeURIComponent(hostname)}&type=${type}`,
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`,
  ];
  let lastError: unknown;
  for (const url of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { accept: 'application/dns-json' },
      });
      if (!res.ok) throw new Error(`DoH HTTP ${res.status}`);
      const json = (await res.json()) as DohResponse;
      return Array.isArray(json.Answer) ? json.Answer : [];
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('DoH resolution failed');
}

export function createLiveResolvers(): ScannerResolvers {
  const publicResolver = new dns.Resolver({ timeout: NETWORK_TIMEOUT_MS, tries: 1 });
  publicResolver.setServers(['1.1.1.1', '8.8.8.8']);

  async function resolveWithFallback<T>(
    primary: () => Promise<T>,
    secondary: () => Promise<T>,
    fallback: T,
  ): Promise<T> {
    try {
      return await raceTimeout(primary(), NETWORK_TIMEOUT_MS);
    } catch {
      try {
        return await raceTimeout(secondary(), NETWORK_TIMEOUT_MS);
      } catch {
        return fallback;
      }
    }
  }

  return {
    async resolveTxt(hostname: string): Promise<string[]> {
      return resolveWithFallback(
        async () => {
          const answers = await queryDoh(hostname, 'TXT');
          return answers.filter((a) => a.type === 16).map((a) => unquoteDnsTxt(a.data));
        },
        async () => {
          const rows = await publicResolver.resolveTxt(hostname);
          return rows.map((chunks) => chunks.join(''));
        },
        [],
      );
    },

    async resolveMx(hostname: string): Promise<MxRecord[]> {
      return resolveWithFallback(
        async () => {
          const answers = await queryDoh(hostname, 'MX');
          const parsed: MxRecord[] = [];
          for (const a of answers) {
            if (a.type !== 15) continue;
            const [prioStr, hostRaw] = a.data.trim().split(/\s+/);
            const priority = Number.parseInt(prioStr ?? '', 10);
            const exchange = (hostRaw ?? '').replace(/\.$/, '') || '.';
            if (!Number.isNaN(priority)) {
              parsed.push({ priority, exchange });
            }
          }
          return parsed;
        },
        () => publicResolver.resolveMx(hostname),
        [],
      );
    },

    async resolveAddresses(hostname: string): Promise<string[]> {
      const [v4, v6] = await Promise.all([
        resolveWithFallback(
          async () => {
            const answers = await queryDoh(hostname, 'A');
            return answers.filter((a) => a.type === 1).map((a) => a.data.trim());
          },
          () => publicResolver.resolve4(hostname),
          [],
        ),
        resolveWithFallback(
          async () => {
            const answers = await queryDoh(hostname, 'AAAA');
            return answers.filter((a) => a.type === 28).map((a) => a.data.trim());
          },
          () => publicResolver.resolve6(hostname),
          [],
        ),
      ]);
      return [...v4, ...v6];
    },

    async inspectTls(hostname: string, ip: string): Promise<TlsCertInfo> {
      return new Promise<TlsCertInfo>((resolve) => {
        let settled = false;
        const done = (result: TlsCertInfo) => {
          if (!settled) {
            settled = true;
            resolve(result);
          }
        };

        const socket = tls.connect({
          host: ip,
          port: 443,
          servername: hostname,
          rejectUnauthorized: false,
          timeout: NETWORK_TIMEOUT_MS,
        });

        socket.setTimeout(NETWORK_TIMEOUT_MS, () => {
          socket.destroy();
          done({ reachable: false, authorized: false, error: 'TLS handshake timeout' });
        });

        socket.once('secureConnect', () => {
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          const authErr = socket.authorizationError ? String(socket.authorizationError) : undefined;
          socket.end();

          if (!cert || !cert.valid_to) {
            done({ reachable: true, authorized: false, error: 'No peer certificate presented' });
            return;
          }

          const validToDate = new Date(cert.valid_to);
          const daysRemaining = Math.floor((validToDate.getTime() - Date.now()) / 86_400_000);
          const issuer =
            typeof cert.issuer?.O === 'string'
              ? cert.issuer.O
              : typeof cert.issuer?.CN === 'string'
                ? cert.issuer.CN
                : undefined;
          const subject = typeof cert.subject?.CN === 'string' ? cert.subject.CN : undefined;

          done({
            reachable: true,
            authorized,
            authorizationError: authErr,
            issuer,
            subject,
            validFrom: cert.valid_from,
            validTo: cert.valid_to,
            daysRemaining,
          });
        });

        socket.once('error', (err) => {
          socket.destroy();
          done({ reachable: false, authorized: false, error: err.message });
        });
      });
    },

    async fetchText(url: string): Promise<{ ok: boolean; status: number; text: string }> {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') {
        throw new Error('Only HTTPS URLs are permitted.');
      }
      const ips = await this.resolveAddresses(parsed.hostname);
      if (ips.length === 0 || ips.some((ip) => isPrivateOrReservedIp(ip))) {
        throw new Error('Target resolved to private or missing IP.');
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          redirect: 'error',
          headers: { 'user-agent': 'DeliverPulse-Scanner/1.0' },
        });
        const text = (await res.text()).slice(0, 8192);
        return { ok: res.ok, status: res.status, text };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export function scoreToGrade(score: number): Grade {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

export async function scanDomain(
  rawDomain: string,
  options: {
    customSelectors?: string[];
    resolvers?: ScannerResolvers;
  } = {},
): Promise<ScanReport> {
  const startedAt = Date.now();
  const domain = normalizeDomain(rawDomain);
  const customSelectors = sanitizeDkimSelectors(options.customSelectors ?? []);
  const resolvers = options.resolvers ?? createLiveResolvers();

  const [spfRes, dmarcRes, dkimRes, mxRes, tlsPolicyRes, sslRes] = await Promise.all([
    analyzeSpf(domain, resolvers),
    analyzeDmarc(domain, resolvers),
    analyzeDkim(domain, resolvers, customSelectors),
    analyzeMx(domain, resolvers),
    analyzeMtaStsAndBimi(domain, resolvers),
    analyzeSsl(domain, resolvers),
  ]);

  const mxRecords = Array.isArray(mxRes.check.details.records)
    ? (mxRes.check.details.records as MxRecord[])
    : [];
  const dnsblRes = await analyzeDnsbl(domain, mxRecords, resolvers);

  const checks = [
    spfRes.check,
    dmarcRes.check,
    dkimRes.check,
    mxRes.check,
    sslRes.check,
    tlsPolicyRes.mtaSts,
    tlsPolicyRes.bimi,
    dnsblRes.check,
  ];

  const score = Math.min(
    100,
    Math.max(
      0,
      checks.reduce((acc, item) => acc + item.score, 0),
    ),
  );
  const grade = scoreToGrade(score);

  const priorityRank = { critical: 0, recommended: 1, optional: 2 };
  const fixes = [
    ...spfRes.fixes,
    ...dmarcRes.fixes,
    ...dkimRes.fixes,
    ...mxRes.fixes,
    ...sslRes.fixes,
    ...tlsPolicyRes.fixes,
    ...dnsblRes.fixes,
  ].sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  const failCount = checks.filter((c) => c.status === 'fail').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const summary =
    failCount > 0
      ? `${failCount} critical issue${failCount > 1 ? 's' : ''} found that can block inbox delivery.`
      : warnCount > 0
        ? `Core mail auth works, with ${warnCount} hardening improvement${warnCount > 1 ? 's' : ''} recommended.`
        : 'All email authentication, transport security, and SSL checks passed.';

  return {
    domain,
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    score,
    grade,
    mailProvider: mxRes.provider,
    summary,
    checks,
    fixes,
  };
}
