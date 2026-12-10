import type { CheckResult, DnsFixRecommendation, ScannerResolvers } from './types.js';

export function detectMailProvider(mxHosts: string[]): string {
  const joined = mxHosts.join(' ').toLowerCase();
  if (!joined) return 'None detected';
  if (joined.includes('google.com') || joined.includes('googlemail.com')) return 'Google Workspace';
  if (joined.includes('outlook.com') || joined.includes('protection.outlook.com')) {
    return 'Microsoft 365';
  }
  if (joined.includes('protonmail.ch')) return 'Proton Mail';
  if (joined.includes('messagingengine.com')) return 'Fastmail';
  if (joined.includes('mx.cloudflare.net')) return 'Cloudflare Email Routing';
  if (joined.includes('zoho.com') || joined.includes('zoho.eu')) return 'Zoho Mail';
  if (joined.includes('mimecast.com')) return 'Mimecast';
  if (joined.includes('pphosted.com')) return 'Proofpoint';
  if (joined.includes('amazonses.com')) return 'Amazon SES';
  if (joined.includes('mailgun.org')) return 'Mailgun';
  return 'Custom / Self-hosted MX';
}

export async function analyzeMx(
  domain: string,
  resolvers: ScannerResolvers,
): Promise<{ check: CheckResult; provider: string; fixes: DnsFixRecommendation[] }> {
  const records = await resolvers.resolveMx(domain);
  const sorted = [...records].sort((a, b) => a.priority - b.priority);
  const fixes: DnsFixRecommendation[] = [];

  if (sorted.length === 0) {
    fixes.push({
      check: 'mx',
      priority: 'recommended',
      title: 'Publish MX records if this domain receives mail',
      recordType: 'MX',
      host: domain,
      value: '10 smtp.google.com',
      explanation:
        'No MX records exist. If this domain sends email, receiving bounces and replies requires valid MX records.',
    });
    return {
      provider: 'None detected',
      check: {
        key: 'mx',
        label: 'MX (Mail Exchange)',
        status: 'fail',
        score: 0,
        maxScore: 15,
        summary: 'No MX records found. Domain cannot receive bounces or reply emails.',
        details: { records: [] },
      },
      fixes,
    };
  }

  const isNullMx = sorted.length === 1 && sorted[0]!.priority === 0 && sorted[0]!.exchange === '.';
  if (isNullMx) {
    return {
      provider: 'Null MX (No inbound mail)',
      check: {
        key: 'mx',
        label: 'MX (Mail Exchange)',
        status: 'warn',
        score: 10,
        maxScore: 15,
        summary: 'Null MX (0 .) configured: domain explicitly rejects inbound email.',
        rawRecord: '0 .',
        details: { records: sorted, nullMx: true },
      },
      fixes,
    };
  }

  const provider = detectMailProvider(sorted.map((r) => r.exchange));
  return {
    provider,
    check: {
      key: 'mx',
      label: 'MX (Mail Exchange)',
      status: 'pass',
      score: 15,
      maxScore: 15,
      summary: `${sorted.length} MX record${sorted.length > 1 ? 's' : ''} active (${provider}).`,
      rawRecord: sorted.map((r) => `${r.priority} ${r.exchange}`).join(', '),
      details: { provider, records: sorted },
    },
    fixes,
  };
}

export async function analyzeMtaStsAndBimi(
  domain: string,
  resolvers: ScannerResolvers,
): Promise<{
  mtaSts: CheckResult;
  bimi: CheckResult;
  fixes: DnsFixRecommendation[];
}> {
  const fixes: DnsFixRecommendation[] = [];
  const [stsRecords, bimiRecords] = await Promise.all([
    resolvers.resolveTxt(`_mta-sts.${domain}`),
    resolvers.resolveTxt(`default._bimi.${domain}`),
  ]);

  const stsTxt = stsRecords.find((r) => /^v=STSv1\b/i.test(r.trim()));
  let mtaSts: CheckResult;
  if (!stsTxt) {
    fixes.push({
      check: 'mta_sts',
      priority: 'optional',
      title: 'Add MTA-STS to enforce TLS for inbound mail',
      recordType: 'TXT',
      host: `_mta-sts.${domain}`,
      value: 'v=STSv1; id=2026121001',
      explanation:
        'MTA-STS prevents downgrade attacks on SMTP connections when paired with https://mta-sts.<domain>/.well-known/mta-sts.txt.',
    });
    mtaSts = {
      key: 'mta_sts',
      label: 'MTA-STS (SMTP TLS Policy)',
      status: 'warn',
      score: 0,
      maxScore: 5,
      summary: 'No _mta-sts TXT record published.',
      details: { configured: false },
    };
  } else {
    let policyMode = 'unknown';
    let policyReachable = false;
    try {
      const policyRes = await resolvers.fetchText(
        `https://mta-sts.${domain}/.well-known/mta-sts.txt`,
      );
      if (policyRes.ok) {
        policyReachable = true;
        const modeMatch = policyRes.text.match(/^mode:\s*(\w+)/im);
        policyMode = modeMatch?.[1]?.toLowerCase() ?? 'unknown';
      }
    } catch {
      policyReachable = false;
    }

    mtaSts = {
      key: 'mta_sts',
      label: 'MTA-STS (SMTP TLS Policy)',
      status: policyReachable ? 'pass' : 'warn',
      score: policyReachable ? 5 : 3,
      maxScore: 5,
      summary: policyReachable
        ? `MTA-STS active (mode: ${policyMode}).`
        : 'MTA-STS DNS record found, but policy file at mta-sts subdomain was unreachable.',
      rawRecord: stsTxt,
      details: { configured: true, policyReachable, policyMode },
    };
  }

  const bimiTxt = bimiRecords.find((r) => /^v=BIMI1\b/i.test(r.trim()));
  const bimi: CheckResult = bimiTxt
    ? {
        key: 'bimi',
        label: 'BIMI (Brand Logo Auth)',
        status: 'pass',
        score: 5,
        maxScore: 5,
        summary: 'BIMI TXT record published at default._bimi.',
        rawRecord: bimiTxt,
        details: { configured: true },
      }
    : {
        key: 'bimi',
        label: 'BIMI (Brand Logo Auth)',
        status: 'warn',
        score: 0,
        maxScore: 5,
        summary: 'No BIMI record published (optional brand logo in supported inboxes).',
        details: { configured: false },
      };

  return { mtaSts, bimi, fixes };
}
