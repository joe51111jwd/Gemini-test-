import benchmarkData from './benchmark-data.json' with { type: 'json' };
import { esc } from './html.js';

export function renderPulseGlyphSvg(size = 18): string {
  return `<svg class="pulse-glyph" width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M1.5 10.5H5.2L7.4 4.2L10.6 15.8L13.1 8.4L14.8 10.5H18.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

export function renderScoreRingSvg(score: number, grade: string, size = 88): string {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const r = 42;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - clamped / 100);
  const strokeWidth = size >= 104 ? 6.5 : 7;

  return `<div class="score-ring" style="width:${size}px;height:${size}px" aria-label="Deliverability score ${esc(clamped)} out of 100, Grade ${esc(grade)}">
    <svg viewBox="0 0 100 100" width="${size}" height="${size}">
      <circle cx="50" cy="50" r="${r}" fill="none" stroke="rgba(0,0,0,0.08)" stroke-width="${strokeWidth}" />
      <circle
        cx="50"
        cy="50"
        r="${r}"
        fill="none"
        stroke="var(--accent)"
        stroke-width="${strokeWidth}"
        stroke-linecap="round"
        stroke-dasharray="${circ.toFixed(2)}"
        stroke-dashoffset="${dashOffset.toFixed(2)}"
        transform="rotate(-90 50 50)"
      />
    </svg>
    <div class="score-ring-inner">
      <span class="score-ring-num" style="font-size:${size >= 104 ? '1.9rem' : '1.45rem'}">${esc(clamped)}</span>
      <span class="score-ring-grade">GRADE ${esc(grade)}</span>
    </div>
  </div>`;
}

export function renderSpfLookupMeter(lookups: number, max = 10): string {
  const safeCount = Math.max(0, Math.round(lookups));
  const tone = safeCount > max ? 'fail' : safeCount >= max - 1 ? 'warn' : 'pass';
  const statusText =
    safeCount > max
      ? 'PERMERROR (>10)'
      : safeCount >= max - 1
        ? 'CLIFF WARNING'
        : safeCount === 0
          ? 'NO LOOKUPS'
          : 'WITHIN LIMIT';

  const segments = Array.from({ length: max }, (_, idx) => {
    const filled = idx < Math.min(safeCount, max);
    const segCls = filled ? `spf-seg filled ${tone}` : 'spf-seg';
    return `<span class="${segCls}"></span>`;
  }).join('');

  return `<div class="spf-meter" aria-label="SPF DNS lookups: ${esc(safeCount)} of ${esc(max)}">
    <div class="spf-meter-head">
      <span class="mono-label">SPF RECURSIVE LOOKUPS</span>
      <span class="spf-meter-val ${tone}">${esc(safeCount)} / ${esc(max)} · ${esc(statusText)}</span>
    </div>
    <div class="spf-meter-bars">${segments}</div>
  </div>`;
}

interface BenchmarkRow {
  domain: string;
  score: number;
  grade: string;
  spfLookups: number;
  mtaStsActive: boolean;
}

export function renderBenchmarkOpsBand(opts: { standalone?: boolean } = {}): string {
  const s = benchmarkData.summary;
  const total = benchmarkData.totalDomains;
  const rows = benchmarkData.domains as BenchmarkRow[];
  const cliffPct = Math.round((s.spfNearOrOverLimit / total) * 100);
  const mtaMissing = total - s.mtaStsActive;
  const mtaMissingPct = Math.round((mtaMissing / total) * 100);
  const perfectDomains = rows.filter((r) => r.score === 100);

  const tickerOrder = [
    ...rows.filter((r) => r.spfLookups >= 9),
    ...rows.filter((r) => r.domain === 'stripe.com' || r.domain === 'linear.app'),
    ...perfectDomains,
  ];
  const seen = new Set<string>();
  const tickerItems = tickerOrder
    .filter((r) => {
      if (seen.has(r.domain)) return false;
      seen.add(r.domain);
      return true;
    })
    .slice(0, 11)
    .map((r) => {
      const chipCls = r.spfLookups > 10 ? 'fail' : r.spfLookups >= 9 ? 'warn' : 'pass';
      return `<a class="ops-ticker-item" href="/report/${encodeURIComponent(r.domain)}">
        <span class="ops-ticker-dom">${esc(r.domain)}</span>
        <span class="ops-ticker-stat ${chipCls}">${esc(r.spfLookups)}/10 SPF</span>
        <span class="ops-ticker-score">${esc(r.score)} ${esc(r.grade)}</span>
      </a>`;
    })
    .join('');

  const dateStr = new Date(benchmarkData.generatedAt).toISOString().slice(0, 10);
  const headingTag = opts.standalone ? 'h1' : 'h2';
  const headingText = opts.standalone
    ? '2026 B2B SaaS Email Deliverability Benchmark'
    : 'Live telemetry from 50 B2B SaaS leaders.';

  return `<section class="ops-band-wrap">
    <div class="container">
      <div class="ops-band">
        <div class="ops-band-top">
          <div>
            <div class="mono-label ops-eyebrow">LIVE EMPIRICAL DATASET · ${esc(total)} DOMAINS · MEASURED ${esc(dateStr)}</div>
            <${headingTag} class="ops-heading">${esc(headingText)}</${headingTag}>
          </div>
          ${
            opts.standalone
              ? '<a class="btn btn-primary btn-sm" href="#benchmark-scanner">Audit your domain</a>'
              : '<a class="ops-link" href="/benchmarks">Inspect all 50 domains &rarr;</a>'
          }
        </div>

        <div class="ops-metrics-grid">
          <div class="ops-metric-cell">
            <div class="mono-label ops-metric-label">AT 9-10 SPF LOOKUP CLIFF</div>
            <div class="ops-metric-num">${esc(cliffPct)}%</div>
            <div class="ops-metric-sub">${esc(s.spfNearOrOverLimit)} of ${esc(total)} domains sit 1 include away from RFC 7208 permerror.</div>
          </div>
          <div class="ops-metric-cell">
            <div class="mono-label ops-metric-label">MISSING MTA-STS</div>
            <div class="ops-metric-num">${esc(mtaMissingPct)}%</div>
            <div class="ops-metric-sub">${esc(mtaMissing)} of ${esc(total)} still do not enforce inbound SMTP TLS via MTA-STS.</div>
          </div>
          <div class="ops-metric-cell">
            <div class="mono-label ops-metric-label">AVG DELIVERABILITY SCORE</div>
            <div class="ops-metric-num">${esc(s.avgScore)}</div>
            <div class="ops-metric-sub">100% enforce DMARC (${esc(s.dmarcReject)} reject, ${esc(s.dmarcQuarantine)} quarantine, 0 none).</div>
          </div>
          <div class="ops-metric-cell">
            <div class="mono-label ops-metric-label">PERFECT 100 / 100 A+</div>
            <div class="ops-metric-num">${esc(perfectDomains.length)} / ${esc(total)}</div>
            <div class="ops-metric-sub">${esc(perfectDomains.map((d) => d.domain).join(', '))}.</div>
          </div>
        </div>

        <div class="ops-ticker-wrap">
          <div class="mono-label ops-ticker-title">LIVE DOMAIN LOOKUP TELEMETRY</div>
          <div class="ops-ticker-row">${tickerItems}</div>
        </div>
      </div>
    </div>
  </section>`;
}
