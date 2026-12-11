import net from 'node:net';
import type { CheckResult, DnsFixRecommendation, MxRecord, ScannerResolvers } from './types.js';
import { isPrivateOrReservedIp } from './validate.js';

export const DNSBL_ZONES = [
  { zone: 'bl.spamcop.net', name: 'SpamCop' },
  { zone: 'b.barracudacentral.org', name: 'Barracuda' },
  { zone: 'dnsbl.sorbs.net', name: 'SORBS' },
] as const;

export function isValidDnsblListingCode(ip: string): boolean {
  if (!net.isIPv4(ip)) return false;
  // Reject Spamhaus/open-resolver query-refused codes (127.255.255.x) and non-127.0.x.x responses
  if (!ip.startsWith('127.0.')) return false;
  if (ip === '127.0.1.255' || ip === '127.0.0.255') return false;
  return true;
}

export function reverseIpv4(ip: string): string {
  return ip.split('.').reverse().join('.');
}

export async function analyzeDnsbl(
  domain: string,
  mxRecords: MxRecord[],
  resolvers: ScannerResolvers,
): Promise<{ check: CheckResult; fixes: DnsFixRecommendation[] }> {
  const hostsToCheck = mxRecords
    .filter((r) => r.exchange && r.exchange !== '.')
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 2)
    .map((r) => r.exchange);

  if (hostsToCheck.length === 0) {
    hostsToCheck.push(domain);
  }

  const resolvedLists = await Promise.all(hostsToCheck.map((h) => resolvers.resolveAddresses(h)));
  const publicIpv4s = Array.from(
    new Set(resolvedLists.flat().filter((ip) => net.isIPv4(ip) && !isPrivateOrReservedIp(ip))),
  ).slice(0, 3);

  if (publicIpv4s.length === 0) {
    return {
      check: {
        key: 'dnsbl',
        label: 'DNSBL / IP Blacklist Reputation',
        status: 'pass',
        score: 0,
        maxScore: 0,
        summary: 'No public IPv4 mail hosts resolved to check against DNS blacklists.',
        details: { ipsChecked: [], zonesChecked: DNSBL_ZONES.map((z) => z.zone), listings: [] },
      },
      fixes: [],
    };
  }

  const listings: Array<{ ip: string; zone: string; name: string; code: string }> = [];

  await Promise.all(
    publicIpv4s.flatMap((ip) => {
      const reversed = reverseIpv4(ip);
      return DNSBL_ZONES.map(async ({ zone, name }) => {
        const queryHost = `${reversed}.${zone}`;
        const answers = await resolvers.resolveAddresses(queryHost);
        const listingCode = answers.find((ans) => isValidDnsblListingCode(ans));
        if (listingCode) {
          listings.push({ ip, zone, name, code: listingCode });
        }
      });
    }),
  );

  if (listings.length > 0) {
    const summaryList = listings.map((l) => `${l.ip} on ${l.name} (${l.zone})`).join(', ');
    const fixes: DnsFixRecommendation[] = [
      {
        check: 'dnsbl',
        priority: 'critical',
        title: 'Request delisting for blacklisted mail IP(s)',
        recordType: 'MX',
        host: domain,
        value: summaryList,
        explanation:
          'One or more resolved mail IPs appear on a public DNSBL. Audit outbound accounts for compromised credentials or spam bursts, then request delisting directly from the listed RBL operator.',
      },
    ];

    return {
      check: {
        key: 'dnsbl',
        label: 'DNSBL / IP Blacklist Reputation',
        status: 'fail',
        score: -25,
        maxScore: 0,
        summary: `Blacklisted IP detected: ${summaryList}.`,
        rawRecord: summaryList,
        details: {
          ipsChecked: publicIpv4s,
          zonesChecked: DNSBL_ZONES.map((z) => z.zone),
          listings,
        },
      },
      fixes,
    };
  }

  return {
    check: {
      key: 'dnsbl',
      label: 'DNSBL / IP Blacklist Reputation',
      status: 'pass',
      score: 0,
      maxScore: 0,
      summary: `Clean across ${DNSBL_ZONES.length} DNSBL zones (${publicIpv4s.length} mail IP${publicIpv4s.length > 1 ? 's' : ''} checked).`,
      details: {
        ipsChecked: publicIpv4s,
        zonesChecked: DNSBL_ZONES.map((z) => z.zone),
        listings: [],
      },
    },
    fixes: [],
  };
}
