import type { CheckResult, DnsFixRecommendation, ScannerResolvers } from './types.js';

const SPF_MAX_LOOKUPS = 10;

interface SpfWalkState {
  lookups: number;
  visited: Set<string>;
  includes: string[];
  voidLookups: number;
  limitExceeded: boolean;
}

async function countSpfLookups(
  record: string,
  resolvers: ScannerResolvers,
  state: SpfWalkState,
  depth: number,
): Promise<void> {
  if (depth > 5 || state.lookups > 20) return;

  const tokens = record.trim().split(/\s+/).slice(1);
  for (const rawToken of tokens) {
    const token = rawToken.toLowerCase();
    const clean = token.replace(/^[+\-~?]/, '');

    if (clean.startsWith('include:')) {
      state.lookups += 1;
      const target = clean.slice('include:'.length);
      state.includes.push(target);
      if (state.lookups > SPF_MAX_LOOKUPS) state.limitExceeded = true;
      if (target && !target.includes('%{') && !state.visited.has(target)) {
        state.visited.add(target);
        const childTxt = await resolvers.resolveTxt(target);
        const childSpf = childTxt.find((t) => /^v=spf1(\s|$)/i.test(t.trim()));
        if (!childSpf) {
          state.voidLookups += 1;
        } else {
          await countSpfLookups(childSpf, resolvers, state, depth + 1);
        }
      }
    } else if (clean.startsWith('redirect=')) {
      state.lookups += 1;
      const target = clean.slice('redirect='.length);
      if (state.lookups > SPF_MAX_LOOKUPS) state.limitExceeded = true;
      if (target && !target.includes('%{') && !state.visited.has(target)) {
        state.visited.add(target);
        const childTxt = await resolvers.resolveTxt(target);
        const childSpf = childTxt.find((t) => /^v=spf1(\s|$)/i.test(t.trim()));
        if (!childSpf) {
          state.voidLookups += 1;
        } else {
          await countSpfLookups(childSpf, resolvers, state, depth + 1);
        }
      }
    } else if (
      clean === 'a' ||
      clean.startsWith('a:') ||
      clean.startsWith('a/') ||
      clean === 'mx' ||
      clean.startsWith('mx:') ||
      clean.startsWith('mx/') ||
      clean === 'ptr' ||
      clean.startsWith('ptr:') ||
      clean.startsWith('exists:')
    ) {
      state.lookups += 1;
      if (state.lookups > SPF_MAX_LOOKUPS) state.limitExceeded = true;
    }
  }
}

export async function analyzeSpf(
  domain: string,
  resolvers: ScannerResolvers,
): Promise<{ check: CheckResult; fixes: DnsFixRecommendation[] }> {
  const txtRecords = await resolvers.resolveTxt(domain);
  const spfRecords = txtRecords.filter((r) => /^v=spf1(\s|$)/i.test(r.trim()));
  const fixes: DnsFixRecommendation[] = [];

  if (spfRecords.length === 0) {
    fixes.push({
      check: 'spf',
      priority: 'critical',
      title: 'Publish an SPF TXT record',
      recordType: 'TXT',
      host: domain,
      value: 'v=spf1 include:_spf.google.com ~all',
      explanation:
        'Without SPF, receiving mail servers cannot verify which IPs may send for your domain. Replace the include with your actual mail provider (e.g. spf.protection.outlook.com or amazonses.com).',
    });
    return {
      check: {
        key: 'spf',
        label: 'SPF (Sender Policy Framework)',
        status: 'fail',
        score: 0,
        maxScore: 25,
        summary: 'No SPF record found. Outbound mail is vulnerable to spoofing and spam filtering.',
        details: { recordCount: 0, dnsLookups: 0, maxLookups: SPF_MAX_LOOKUPS },
      },
      fixes,
    };
  }

  if (spfRecords.length > 1) {
    fixes.push({
      check: 'spf',
      priority: 'critical',
      title: 'Merge duplicate SPF records into one TXT record',
      recordType: 'TXT',
      host: domain,
      value: spfRecords[0] ?? 'v=spf1 ~all',
      explanation:
        'RFC 7208 forbids multiple SPF records on the same host and causes an immediate SPF permerror.',
    });
    return {
      check: {
        key: 'spf',
        label: 'SPF (Sender Policy Framework)',
        status: 'fail',
        score: 5,
        maxScore: 25,
        summary: `Found ${spfRecords.length} SPF records. RFC 7208 requires exactly one; multiple records trigger permerror.`,
        rawRecord: spfRecords.join(' | '),
        details: { recordCount: spfRecords.length, records: spfRecords },
      },
      fixes,
    };
  }

  const record = spfRecords[0]!;
  const state: SpfWalkState = {
    lookups: 0,
    visited: new Set([domain]),
    includes: [],
    voidLookups: 0,
    limitExceeded: false,
  };
  await countSpfLookups(record, resolvers, state, 0);

  const hasPlusAll = /(?:^|\s)\+all(?:\s|$)/i.test(record);
  const hasHardFail = /(?:^|\s)-all(?:\s|$)/i.test(record);
  const hasSoftFail = /(?:^|\s)~all(?:\s|$)/i.test(record);
  const hasNeutralAll = /(?:^|\s)\?all(?:\s|$)/i.test(record);
  const hasRedirect = /(?:^|\s)redirect=/i.test(record);

  if (hasPlusAll) {
    fixes.push({
      check: 'spf',
      priority: 'critical',
      title: 'Replace unsafe +all with ~all or -all',
      recordType: 'TXT',
      host: domain,
      value: record.replace(/\+all/gi, '~all'),
      explanation: '+all allows any server on the internet to send email as your domain.',
    });
    return {
      check: {
        key: 'spf',
        label: 'SPF (Sender Policy Framework)',
        status: 'fail',
        score: 0,
        maxScore: 25,
        summary: 'SPF uses "+all", which permits any host on the internet to spoof your domain.',
        rawRecord: record,
        details: { dnsLookups: state.lookups, maxLookups: SPF_MAX_LOOKUPS, allPolicy: '+all' },
      },
      fixes,
    };
  }

  if (state.lookups > SPF_MAX_LOOKUPS) {
    fixes.push({
      check: 'spf',
      priority: 'critical',
      title: 'Reduce SPF DNS lookups to 10 or fewer',
      recordType: 'TXT',
      host: domain,
      value: record,
      explanation: `Current SPF requires ${state.lookups} DNS lookups (RFC 7208 max is 10). Remove unused include: mechanisms or flatten static provider IPs to prevent SPF permerror.`,
    });
    return {
      check: {
        key: 'spf',
        label: 'SPF (Sender Policy Framework)',
        status: 'fail',
        score: 8,
        maxScore: 25,
        summary: `SPF exceeds RFC 7208 limit: ${state.lookups}/10 DNS lookups (causes permerror).`,
        rawRecord: record,
        details: {
          dnsLookups: state.lookups,
          maxLookups: SPF_MAX_LOOKUPS,
          includes: state.includes,
          voidLookups: state.voidLookups,
        },
      },
      fixes,
    };
  }

  if (!hasHardFail && !hasSoftFail && !hasRedirect) {
    fixes.push({
      check: 'spf',
      priority: 'recommended',
      title: 'Tighten SPF default policy to ~all or -all',
      recordType: 'TXT',
      host: domain,
      value: hasNeutralAll ? record.replace(/\?all/gi, '~all') : `${record.trim()} ~all`,
      explanation: 'End your SPF record with ~all (softfail) or -all (hardfail) for enforcement.',
    });
    return {
      check: {
        key: 'spf',
        label: 'SPF (Sender Policy Framework)',
        status: 'warn',
        score: 18,
        maxScore: 25,
        summary: `SPF valid (${state.lookups}/10 lookups), but policy is neutral or missing -all/~all.`,
        rawRecord: record,
        details: {
          dnsLookups: state.lookups,
          maxLookups: SPF_MAX_LOOKUPS,
          includes: state.includes,
          allPolicy: hasNeutralAll ? '?all' : 'missing',
        },
      },
      fixes,
    };
  }

  const nearLimit = state.lookups >= 9;
  return {
    check: {
      key: 'spf',
      label: 'SPF (Sender Policy Framework)',
      status: nearLimit ? 'warn' : 'pass',
      score: nearLimit ? 22 : 25,
      maxScore: 25,
      summary: nearLimit
        ? `SPF valid (${state.lookups}/10 lookups), approaching the 10-lookup RFC limit.`
        : `Valid SPF with ${state.lookups}/10 DNS lookups and ${hasHardFail ? '-all' : hasSoftFail ? '~all' : 'redirect'} enforcement.`,
      rawRecord: record,
      details: {
        dnsLookups: state.lookups,
        maxLookups: SPF_MAX_LOOKUPS,
        includes: state.includes,
        voidLookups: state.voidLookups,
        allPolicy: hasHardFail ? '-all' : hasSoftFail ? '~all' : 'redirect',
      },
    },
    fixes,
  };
}
