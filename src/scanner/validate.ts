import net from 'node:net';

const BLOCKED_TLDS = new Set([
  'localhost',
  'local',
  'internal',
  'home',
  'lan',
  'corp',
  'arpa',
  'localdomain',
  'invalid',
  'test',
  'example',
]);

const LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export class InvalidDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidDomainError';
  }
}

export function normalizeDomain(input: string): string {
  if (typeof input !== 'string') {
    throw new InvalidDomainError('Domain must be a string.');
  }

  let cleaned = input.trim().toLowerCase();
  if (!cleaned) {
    throw new InvalidDomainError('Enter a domain name such as acme.com.');
  }

  // Strip protocol, path, query, fragment, email local-part, and port if user pasted URL or email
  if (cleaned.includes('@')) {
    const parts = cleaned.split('@');
    cleaned = parts[parts.length - 1] ?? '';
  }
  cleaned = cleaned.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  cleaned = cleaned.split(/[/?#]/)[0] ?? '';
  cleaned = cleaned.split(':')[0] ?? '';
  cleaned = cleaned.replace(/\.+$/, '');

  if (cleaned.length < 4 || cleaned.length > 253) {
    throw new InvalidDomainError('Domain length must be between 4 and 253 characters.');
  }

  if (net.isIP(cleaned) !== 0) {
    throw new InvalidDomainError('IP addresses are not allowed. Enter a public domain name.');
  }

  if (cleaned === 'localhost' || cleaned.endsWith('.localhost')) {
    throw new InvalidDomainError('Localhost and internal domains are not allowed.');
  }

  const labels = cleaned.split('.');
  if (labels.length < 2) {
    throw new InvalidDomainError('Enter a full domain with a top-level domain (e.g. stripe.com).');
  }

  const tld = labels[labels.length - 1] ?? '';
  if (BLOCKED_TLDS.has(tld) || !/^[a-z]{2,63}$|^xn--[a-z0-9-]{2,59}$/.test(tld)) {
    throw new InvalidDomainError(`Domain TLD ".${tld}" is reserved or invalid.`);
  }

  for (const label of labels) {
    if (!LABEL_RE.test(label)) {
      throw new InvalidDomainError(`Invalid domain label "${label}".`);
    }
  }

  return cleaned;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) {
    const octets = ip.split('.').map((part) => Number.parseInt(part, 10));
    if (octets.length !== 4 || octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = octets as [number, number, number, number];
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8 RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
    if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (version === 6) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9')) return true; // link-local
    if (normalized.startsWith('fea') || normalized.startsWith('feb')) return true;
    if (normalized.startsWith('ff')) return true; // multicast
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice('::ffff:'.length);
      return isPrivateOrReservedIp(mapped);
    }
    return false;
  }

  return true;
}

export function sanitizeDkimSelectors(rawSelectors: string[]): string[] {
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const raw of rawSelectors) {
    const cleaned = raw.trim().toLowerCase();
    if (cleaned && /^[a-z0-9._-]{1,63}$/.test(cleaned) && !seen.has(cleaned)) {
      seen.add(cleaned);
      valid.push(cleaned);
    }
  }
  return valid.slice(0, 12);
}
