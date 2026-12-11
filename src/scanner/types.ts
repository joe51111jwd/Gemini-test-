export type CheckStatus = 'pass' | 'warn' | 'fail';

export type CheckKey = 'spf' | 'dmarc' | 'dkim' | 'mx' | 'ssl' | 'mta_sts' | 'bimi' | 'dnsbl';

export type Grade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';

export interface MxRecord {
  exchange: string;
  priority: number;
}

export interface TlsCertInfo {
  reachable: boolean;
  authorized: boolean;
  authorizationError?: string;
  issuer?: string;
  subject?: string;
  validFrom?: string;
  validTo?: string;
  daysRemaining?: number;
  error?: string;
}

export interface DnsFixRecommendation {
  check: CheckKey;
  priority: 'critical' | 'recommended' | 'optional';
  title: string;
  recordType: 'TXT' | 'MX' | 'TLS' | 'HTTPS';
  host: string;
  value: string;
  explanation: string;
}

export interface CheckResult {
  key: CheckKey;
  label: string;
  status: CheckStatus;
  score: number;
  maxScore: number;
  summary: string;
  rawRecord?: string;
  details: Record<string, unknown>;
}

export interface ScanReport {
  domain: string;
  scannedAt: string;
  durationMs: number;
  score: number;
  grade: Grade;
  mailProvider: string;
  summary: string;
  checks: CheckResult[];
  fixes: DnsFixRecommendation[];
}

export interface ScannerResolvers {
  resolveTxt(hostname: string): Promise<string[]>;
  resolveMx(hostname: string): Promise<MxRecord[]>;
  resolveAddresses(hostname: string): Promise<string[]>;
  inspectTls(hostname: string, ip: string): Promise<TlsCertInfo>;
  fetchText(url: string): Promise<{ ok: boolean; status: number; text: string }>;
}
