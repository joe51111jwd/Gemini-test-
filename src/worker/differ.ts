import type { CheckStatus, ScanReport } from '../scanner/types.js';
import type { SnapshotDiffItem, SnapshotRecord } from '../db/types.js';

const STATUS_RANK: Record<CheckStatus, number> = {
  pass: 2,
  warn: 1,
  fail: 0,
};

export function diffSnapshots(
  previous: SnapshotRecord | null,
  current: ScanReport,
): SnapshotDiffItem[] {
  if (!previous) return [];

  const diffs: SnapshotDiffItem[] = [];

  if (current.score <= previous.score - 5) {
    const drop = previous.score - current.score;
    diffs.push({
      check: 'overall',
      kind: 'score_drop',
      severity: current.score < 70 || drop >= 20 ? 'critical' : 'warning',
      message: `Deliverability score dropped by ${drop} points (${previous.score} -> ${current.score}, grade ${current.grade}).`,
      previous: String(previous.score),
      current: String(current.score),
    });
  }

  const prevChecks = new Map(previous.checks.map((c) => [c.key, c]));

  for (const curr of current.checks) {
    const prev = prevChecks.get(curr.key);
    if (!prev) continue;

    if (STATUS_RANK[curr.status] < STATUS_RANK[prev.status]) {
      diffs.push({
        check: curr.key,
        kind: 'status_regression',
        severity: curr.status === 'fail' ? 'critical' : 'warning',
        message: `${curr.label} regressed from ${prev.status.toUpperCase()} to ${curr.status.toUpperCase()}: ${curr.summary}`,
        previous: prev.rawRecord ?? prev.status,
        current: curr.rawRecord ?? curr.status,
      });
    } else if (STATUS_RANK[curr.status] > STATUS_RANK[prev.status] && prev.status === 'fail') {
      diffs.push({
        check: curr.key,
        kind: 'recovered',
        severity: 'info',
        message: `${curr.label} recovered from FAIL to ${curr.status.toUpperCase()}.`,
        previous: prev.rawRecord ?? prev.status,
        current: curr.rawRecord ?? curr.status,
      });
    } else if (
      prev.rawRecord &&
      curr.rawRecord &&
      prev.rawRecord.trim() !== curr.rawRecord.trim()
    ) {
      diffs.push({
        check: curr.key,
        kind: 'record_changed',
        severity: 'warning',
        message: `${curr.label} DNS record changed.`,
        previous: prev.rawRecord,
        current: curr.rawRecord,
      });
    }

    if (curr.key === 'ssl') {
      const prevDays =
        typeof prev.details?.daysRemaining === 'number' ? prev.details.daysRemaining : null;
      const currDays =
        typeof curr.details?.daysRemaining === 'number' ? curr.details.daysRemaining : null;
      if (currDays !== null && prevDays !== null) {
        for (const threshold of [14, 7, 0]) {
          if (prevDays > threshold && currDays <= threshold) {
            diffs.push({
              check: 'ssl',
              kind: 'ssl_expiring',
              severity: threshold <= 7 ? 'critical' : 'warning',
              message:
                currDays <= 0
                  ? 'SSL certificate has expired.'
                  : `SSL certificate crossed the ${threshold}-day threshold (${currDays} days remaining).`,
              previous: `${prevDays} days`,
              current: `${currDays} days`,
            });
            break;
          }
        }
      }
    }
  }

  return diffs;
}
