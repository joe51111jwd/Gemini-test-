import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { CheckResult, DnsFixRecommendation, Grade, ScanReport } from '../scanner/types.js';
import type { DomainRecord, SnapshotDiffItem, SnapshotRecord } from './types.js';

interface RawDomainRow {
  id: string;
  user_id: string;
  hostname: string;
  custom_dkim_selectors: string;
  check_interval_minutes: number;
  last_checked_at: string | null;
  next_check_at: string;
  last_score: number | null;
  last_grade: string | null;
  last_mail_provider: string | null;
  paused: number;
  created_at: string;
}

interface RawSnapshotRow {
  id: string;
  domain_id: string | null;
  hostname: string;
  score: number;
  grade: string;
  mail_provider: string;
  summary: string;
  checks_json: string;
  fixes_json: string;
  diff_json: string;
  triggered_by: string;
  created_at: string;
}

function mapDomain(row: RawDomainRow): DomainRecord {
  return {
    id: row.id,
    userId: row.user_id,
    hostname: row.hostname,
    customDkimSelectors: JSON.parse(row.custom_dkim_selectors) as string[],
    checkIntervalMinutes: row.check_interval_minutes,
    lastCheckedAt: row.last_checked_at,
    nextCheckAt: row.next_check_at,
    lastScore: row.last_score,
    lastGrade: row.last_grade as Grade | null,
    lastMailProvider: row.last_mail_provider,
    paused: row.paused === 1,
    createdAt: row.created_at,
  };
}

function mapSnapshot(row: RawSnapshotRow): SnapshotRecord {
  return {
    id: row.id,
    domainId: row.domain_id,
    hostname: row.hostname,
    score: row.score,
    grade: row.grade as Grade,
    mailProvider: row.mail_provider,
    summary: row.summary,
    checks: JSON.parse(row.checks_json) as CheckResult[],
    fixes: JSON.parse(row.fixes_json) as DnsFixRecommendation[],
    diffs: JSON.parse(row.diff_json) as SnapshotDiffItem[],
    triggeredBy: row.triggered_by as SnapshotRecord['triggeredBy'],
    createdAt: row.created_at,
  };
}

export class DomainsRepository {
  constructor(private readonly db: DatabaseSync) {}

  countByUser(userId: string): number {
    const row = this.db
      .prepare('SELECT COUNT(*) AS cnt FROM domains WHERE user_id = ?')
      .get(userId) as { cnt: number };
    return Number(row.cnt);
  }

  listByUser(userId: string): DomainRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM domains WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as unknown as RawDomainRow[];
    return rows.map(mapDomain);
  }

  findByIdForUser(domainId: string, userId: string): DomainRecord | null {
    const row = this.db
      .prepare('SELECT * FROM domains WHERE id = ? AND user_id = ?')
      .get(domainId, userId) as RawDomainRow | undefined;
    return row ? mapDomain(row) : null;
  }

  findByUserAndHostname(userId: string, hostname: string): DomainRecord | null {
    const row = this.db
      .prepare('SELECT * FROM domains WHERE user_id = ? AND hostname = ?')
      .get(userId, hostname) as RawDomainRow | undefined;
    return row ? mapDomain(row) : null;
  }

  addDomain(params: {
    userId: string;
    hostname: string;
    customDkimSelectors: string[];
    checkIntervalMinutes: number;
  }): DomainRecord {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO domains
          (id, user_id, hostname, custom_dkim_selectors, check_interval_minutes, next_check_at, paused, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
      )
      .run(
        id,
        params.userId,
        params.hostname,
        JSON.stringify(params.customDkimSelectors),
        params.checkIntervalMinutes,
        now,
        now,
      );
    return this.findByIdForUser(id, params.userId)!;
  }

  updateDomain(
    domainId: string,
    userId: string,
    patch: { customDkimSelectors?: string[]; paused?: boolean },
  ): DomainRecord | null {
    const existing = this.findByIdForUser(domainId, userId);
    if (!existing) return null;
    const selectors = patch.customDkimSelectors ?? existing.customDkimSelectors;
    const paused = patch.paused !== undefined ? (patch.paused ? 1 : 0) : existing.paused ? 1 : 0;
    this.db
      .prepare(
        'UPDATE domains SET custom_dkim_selectors = ?, paused = ? WHERE id = ? AND user_id = ?',
      )
      .run(JSON.stringify(selectors), paused, domainId, userId);
    return this.findByIdForUser(domainId, userId);
  }

  deleteDomain(domainId: string, userId: string): boolean {
    const result = this.db
      .prepare('DELETE FROM domains WHERE id = ? AND user_id = ?')
      .run(domainId, userId);
    return Number(result.changes) > 0;
  }

  listDueDomains(limit = 25, nowIso = new Date().toISOString()): DomainRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM domains
         WHERE paused = 0 AND next_check_at <= ?
         ORDER BY next_check_at ASC
         LIMIT ?`,
      )
      .all(nowIso, limit) as unknown as RawDomainRow[];
    return rows.map(mapDomain);
  }

  recordSnapshot(params: {
    domainId: string | null;
    report: ScanReport;
    diffs: SnapshotDiffItem[];
    triggeredBy: SnapshotRecord['triggeredBy'];
    checkIntervalMinutes?: number;
  }): SnapshotRecord {
    const id = crypto.randomUUID();
    const now = new Date();
    const nowIso = now.toISOString();

    this.db.exec('BEGIN;');
    try {
      this.db
        .prepare(
          `INSERT INTO scan_snapshots
            (id, domain_id, hostname, score, grade, mail_provider, summary, checks_json, fixes_json, diff_json, triggered_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          params.domainId,
          params.report.domain,
          params.report.score,
          params.report.grade,
          params.report.mailProvider,
          params.report.summary,
          JSON.stringify(params.report.checks),
          JSON.stringify(params.report.fixes),
          JSON.stringify(params.diffs),
          params.triggeredBy,
          nowIso,
        );

      if (params.domainId) {
        const interval = params.checkIntervalMinutes ?? 1440;
        const nextCheckAt = new Date(now.getTime() + interval * 60_000).toISOString();
        this.db
          .prepare(
            `UPDATE domains
             SET last_checked_at = ?, next_check_at = ?, last_score = ?, last_grade = ?, last_mail_provider = ?
             WHERE id = ?`,
          )
          .run(
            nowIso,
            nextCheckAt,
            params.report.score,
            params.report.grade,
            params.report.mailProvider,
            params.domainId,
          );
      }

      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }

    return this.getSnapshotById(id)!;
  }

  getSnapshotById(id: string): SnapshotRecord | null {
    const row = this.db.prepare('SELECT * FROM scan_snapshots WHERE id = ?').get(id) as
      RawSnapshotRow | undefined;
    return row ? mapSnapshot(row) : null;
  }

  getLatestSnapshotForDomain(domainId: string): SnapshotRecord | null {
    const row = this.db
      .prepare('SELECT * FROM scan_snapshots WHERE domain_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(domainId) as RawSnapshotRow | undefined;
    return row ? mapSnapshot(row) : null;
  }

  listSnapshotsForDomain(domainId: string, limit = 20): SnapshotRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM scan_snapshots WHERE domain_id = ? ORDER BY created_at DESC LIMIT ?')
      .all(domainId, limit) as unknown as RawSnapshotRow[];
    return rows.map(mapSnapshot);
  }

  getLatestSnapshotByHostname(hostname: string): SnapshotRecord | null {
    const row = this.db
      .prepare('SELECT * FROM scan_snapshots WHERE hostname = ? ORDER BY created_at DESC LIMIT 1')
      .get(hostname) as RawSnapshotRow | undefined;
    return row ? mapSnapshot(row) : null;
  }
}
