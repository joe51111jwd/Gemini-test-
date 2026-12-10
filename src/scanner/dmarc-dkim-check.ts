import type { CheckResult, DnsFixRecommendation, ScannerResolvers } from './types.js';

export const DEFAULT_DKIM_SELECTORS = [
  'google',
  'selector1',
  'selector2',
  'default',
  'k1',
  's1',
  's2',
  'dkim',
  'mail',
  'resend',
  'postmark',
  'pm',
  'mandrill',
  'sig1',
];

export async function analyzeDmarc(
  domain: string,
  resolvers: ScannerResolvers,
): Promise<{ check: CheckResult; fixes: DnsFixRecommendation[] }> {
  const host = `_dmarc.${domain}`;
  const records = await resolvers.resolveTxt(host);
  const dmarcRecords = records.filter((r) => /^v=DMARC1\b/i.test(r.trim()));
  const fixes: DnsFixRecommendation[] = [];

  if (dmarcRecords.length === 0) {
    fixes.push({
      check: 'dmarc',
      priority: 'critical',
      title: 'Publish a DMARC TXT record',
      recordType: 'TXT',
      host,
      value: `v=DMARC1; p=quarantine; pct=100; rua=mailto:dmarc@${domain}`,
      explanation:
        'Google, Yahoo, and Microsoft require DMARC for reliable inbox delivery. Start with p=none if testing, then move to p=quarantine or p=reject.',
    });
    return {
      check: {
        key: 'dmarc',
        label: 'DMARC (Domain-based Auth)',
        status: 'fail',
        score: 0,
        maxScore: 25,
        summary: 'No DMARC record found at _dmarc. Required by Gmail, Yahoo, and Outlook.',
        details: { host, policy: null },
      },
      fixes,
    };
  }

  if (dmarcRecords.length > 1) {
    fixes.push({
      check: 'dmarc',
      priority: 'critical',
      title: 'Keep only one DMARC record',
      recordType: 'TXT',
      host,
      value: dmarcRecords[0]!,
      explanation: 'Multiple DMARC TXT records cause receivers to ignore DMARC evaluation.',
    });
    return {
      check: {
        key: 'dmarc',
        label: 'DMARC (Domain-based Auth)',
        status: 'fail',
        score: 5,
        maxScore: 25,
        summary: `Found ${dmarcRecords.length} DMARC records. Only one is allowed per domain.`,
        rawRecord: dmarcRecords.join(' | '),
        details: { host, recordCount: dmarcRecords.length },
      },
      fixes,
    };
  }

  const record = dmarcRecords[0]!;
  const tags = new Map<string, string>();
  for (const part of record.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k && rest.length > 0) {
      tags.set(k.trim().toLowerCase(), rest.join('=').trim());
    }
  }

  const policy = (tags.get('p') ?? '').toLowerCase();
  const rua = tags.get('rua') ?? null;
  const pct = tags.get('pct') ? Number.parseInt(tags.get('pct')!, 10) : 100;

  if (!['none', 'quarantine', 'reject'].includes(policy)) {
    fixes.push({
      check: 'dmarc',
      priority: 'critical',
      title: 'Fix invalid DMARC policy tag',
      recordType: 'TXT',
      host,
      value: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}`,
      explanation: 'DMARC requires a valid p= tag set to none, quarantine, or reject.',
    });
    return {
      check: {
        key: 'dmarc',
        label: 'DMARC (Domain-based Auth)',
        status: 'fail',
        score: 5,
        maxScore: 25,
        summary: 'DMARC record is malformed: missing valid p= policy tag.',
        rawRecord: record,
        details: { host, policy: policy || null, rua, pct },
      },
      fixes,
    };
  }

  if (policy === 'none') {
    fixes.push({
      check: 'dmarc',
      priority: 'recommended',
      title: 'Upgrade DMARC policy from p=none to p=quarantine or p=reject',
      recordType: 'TXT',
      host,
      value: record.replace(/p=none/i, 'p=quarantine'),
      explanation:
        'p=none monitors reports but does not block spoofed email. Move to p=quarantine or p=reject once legitimate senders align.',
    });
    return {
      check: {
        key: 'dmarc',
        label: 'DMARC (Domain-based Auth)',
        status: 'warn',
        score: rua ? 17 : 13,
        maxScore: 25,
        summary: rua
          ? 'DMARC present with reporting (rua), but p=none does not enforce against spoofing.'
          : 'DMARC set to p=none without rua reporting address.',
        rawRecord: record,
        details: { host, policy, rua, pct },
      },
      fixes,
    };
  }

  if (!rua) {
    fixes.push({
      check: 'dmarc',
      priority: 'recommended',
      title: 'Add rua= aggregate reporting address to DMARC',
      recordType: 'TXT',
      host,
      value: `${record.replace(/;\s*$/, '')}; rua=mailto:dmarc@${domain}`,
      explanation: 'Aggregate reports help you detect unauthorized senders and auth regressions.',
    });
  }

  const score = policy === 'reject' ? (rua ? 25 : 22) : rua ? 23 : 20;
  return {
    check: {
      key: 'dmarc',
      label: 'DMARC (Domain-based Auth)',
      status: 'pass',
      score,
      maxScore: 25,
      summary: `Enforced DMARC policy (p=${policy}, pct=${Number.isNaN(pct) ? 100 : pct}%)${rua ? ' with rua reporting' : ''}.`,
      rawRecord: record,
      details: { host, policy, rua, pct: Number.isNaN(pct) ? 100 : pct },
    },
    fixes,
  };
}

export async function analyzeDkim(
  domain: string,
  resolvers: ScannerResolvers,
  customSelectors: string[] = [],
): Promise<{ check: CheckResult; fixes: DnsFixRecommendation[] }> {
  const selectors = Array.from(new Set([...customSelectors, ...DEFAULT_DKIM_SELECTORS]));
  const probed = await Promise.all(
    selectors.map(async (selector) => {
      const host = `${selector}._domainkey.${domain}`;
      const records = await resolvers.resolveTxt(host);
      const dkim = records.find((r) => /v=DKIM1|p=[A-Za-z0-9+/=]{20,}/i.test(r));
      return dkim ? { selector, host, record: dkim } : null;
    }),
  );

  const found = probed.filter((item): item is { selector: string; host: string; record: string } =>
    Boolean(item),
  );
  const fixes: DnsFixRecommendation[] = [];

  if (found.length === 0) {
    fixes.push({
      check: 'dkim',
      priority: 'recommended',
      title: 'Enable DKIM signing or register custom selector',
      recordType: 'TXT',
      host: `google._domainkey.${domain}`,
      value: 'v=DKIM1; k=rsa; p=<PUBLIC_KEY_FROM_YOUR_MAIL_PROVIDER>',
      explanation:
        'No DKIM key was detected across 14 standard selectors. Enable DKIM in Google Workspace, Microsoft 365, or Resend, or add your custom selector in DeliverPulse monitoring.',
    });
    return {
      check: {
        key: 'dkim',
        label: 'DKIM (Cryptographic Signing)',
        status: 'warn',
        score: 5,
        maxScore: 15,
        summary: `No DKIM public key found on ${selectors.length} standard selectors.`,
        details: { selectorsChecked: selectors.length, foundSelectors: [] },
      },
      fixes,
    };
  }

  return {
    check: {
      key: 'dkim',
      label: 'DKIM (Cryptographic Signing)',
      status: 'pass',
      score: 15,
      maxScore: 15,
      summary: `Active DKIM key found on selector${found.length > 1 ? 's' : ''}: ${found.map((f) => f.selector).join(', ')}.`,
      rawRecord: found[0]!.record.slice(0, 180),
      details: {
        selectorsChecked: selectors.length,
        foundSelectors: found.map((f) => f.selector),
      },
    },
    fixes,
  };
}
