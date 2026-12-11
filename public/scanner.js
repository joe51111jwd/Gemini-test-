(function () {
  const form = document.getElementById('live-scanner-form');
  const input = document.getElementById('scanner-domain-input');
  const submitBtn = document.getElementById('scanner-submit-btn');
  const mount = document.getElementById('scan-results-mount');
  const heroCard = document.getElementById('hero-studio-card');

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderScoreRing(score, grade, size) {
    const clamped = Math.max(0, Math.min(100, Math.round(score)));
    const r = 42;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - clamped / 100);
    const strokeW = size >= 104 ? 6.5 : 7;
    return `<div class="score-ring" style="width:${size}px;height:${size}px">
      <svg viewBox="0 0 100 100" width="${size}" height="${size}">
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="rgba(0,0,0,0.08)" stroke-width="${strokeW}" />
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--accent)" stroke-width="${strokeW}" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 50 50)" />
      </svg>
      <div class="score-ring-inner">
        <span class="score-ring-num" style="font-size:${size >= 104 ? '1.85rem' : '1.45rem'}">${esc(clamped)}</span>
        <span class="score-ring-grade">GRADE ${esc(grade)}</span>
      </div>
    </div>`;
  }

  function renderSpfMeter(lookups) {
    const safe = Math.max(0, Math.round(lookups));
    const tone = safe > 10 ? 'fail' : safe >= 9 ? 'warn' : 'pass';
    const statusText =
      safe > 10
        ? 'PERMERROR (>10)'
        : safe >= 9
          ? 'CLIFF WARNING'
          : safe === 0
            ? 'NO LOOKUPS'
            : 'WITHIN LIMIT';
    let segs = '';
    for (let i = 0; i < 10; i++) {
      segs += `<span class="${i < Math.min(safe, 10) ? `spf-seg filled ${tone}` : 'spf-seg'}"></span>`;
    }
    return `<div class="spf-meter">
      <div class="spf-meter-head">
        <span class="mono-label">SPF RECURSIVE LOOKUPS</span>
        <span class="spf-meter-val ${tone}">${esc(safe)} / 10 · ${esc(statusText)}</span>
      </div>
      <div class="spf-meter-bars">${segs}</div>
    </div>`;
  }

  function shortLabel(key) {
    const map = {
      spf: 'SPF',
      dmarc: 'DMARC',
      dkim: 'DKIM',
      mx: 'MX',
      mta_sts: 'MTA-STS',
      bimi: 'BIMI',
      dnsbl: 'DNSBL',
      ssl: 'SSL',
    };
    return map[key] || key.toUpperCase();
  }

  function shortDetail(check) {
    const d = check.details || {};
    if (check.key === 'spf') return `${typeof d.dnsLookups === 'number' ? d.dnsLookups : 0}/10`;
    if (check.key === 'dmarc') return d.policy ? `p=${d.policy}` : 'missing';
    if (check.key === 'dkim')
      return Array.isArray(d.foundSelectors) && d.foundSelectors[0] ? d.foundSelectors[0] : 'none';
    if (check.key === 'mx') return d.provider ? String(d.provider).slice(0, 14) : 'none';
    if (check.key === 'ssl')
      return typeof d.daysRemaining === 'number' ? `${d.daysRemaining}d` : 'n/a';
    if (check.key === 'dnsbl') return check.status === 'pass' ? 'clean' : 'listed';
    return check.status === 'pass' ? 'active' : 'missing';
  }

  function updateHeroStudioCard(data) {
    if (!heroCard) return;
    const r = data.report;
    const spf = r.checks.find((c) => c.key === 'spf');
    const spfLookups = typeof spf?.details?.dnsLookups === 'number' ? spf.details.dnsLookups : 0;
    const passing = r.checks.filter((c) => c.status === 'pass').length;
    const rowsHtml = r.checks
      .map(
        (c) => `
        <div class="studio-check-item">
          <span class="studio-check-name">${esc(shortLabel(c.key))}</span>
          <span class="studio-check-detail">${esc(shortDetail(c))}</span>
          <span class="status-tag status-${esc(c.status)}">${esc(c.status)}</span>
        </div>
      `,
      )
      .join('');

    heroCard.innerHTML = `
      <div class="studio-card-head">
        <div>
          <div class="mono-label">LIVE AUDIT · ${esc(r.durationMs)} MS</div>
          <div class="studio-domain-title">${esc(r.domain)}</div>
          <div class="muted" style="font-size:0.82rem">${esc(r.mailProvider)} · ${esc(passing)}/${esc(r.checks.length)} checks passing</div>
        </div>
        ${renderScoreRing(r.score, r.grade, 84)}
      </div>
      ${renderSpfMeter(spfLookups)}
      <div class="studio-checks-grid">${rowsHtml}</div>
      <div class="studio-card-foot">
        <a class="mono" style="font-size:0.78rem;font-weight:600" href="${esc(data.reportUrl)}">Open full report &amp; fixes &rarr;</a>
        <a class="btn btn-secondary btn-sm" href="/signup?domain=${encodeURIComponent(r.domain)}">Monitor 24/7</a>
      </div>
    `;
  }

  function bindCopyButtons(root) {
    root.querySelectorAll('[data-copy-value]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const value = btn.getAttribute('data-copy-value') || '';
        try {
          await navigator.clipboard.writeText(value);
          const original = btn.textContent;
          btn.textContent = 'Copied';
          setTimeout(() => {
            btn.textContent = original;
          }, 1500);
        } catch {
          btn.textContent = 'Select & copy';
        }
      });
    });
  }

  function renderReport(data) {
    updateHeroStudioCard(data);
    const r = data.report;
    const spf = r.checks.find((c) => c.key === 'spf');
    const spfLookups = typeof spf?.details?.dnsLookups === 'number' ? spf.details.dnsLookups : 0;
    const checksHtml = r.checks
      .map((c) => {
        const raw = c.rawRecord ? `<div class="raw-record">${esc(c.rawRecord)}</div>` : '';
        return `
          <div class="check-row">
            <span class="status-tag status-${esc(c.status)}">${esc(c.status)}</span>
            <div>
              <div class="check-label">${esc(c.label)}</div>
              <div class="check-summary">${esc(c.summary)}</div>
              ${raw}
            </div>
            <div class="check-points">${esc(c.score)}/${esc(c.maxScore)}</div>
          </div>
        `;
      })
      .join('');

    const fixesHtml =
      r.fixes.length === 0
        ? '<p class="muted">No critical or recommended fixes needed right now. Monitor this domain continuously to catch future DNS or SSL drift.</p>'
        : r.fixes
            .map(
              (f) => `
          <div class="fix-item">
            <div class="fix-head">
              <strong>${esc(f.title)}</strong>
              <span class="status-tag status-${f.priority === 'critical' ? 'fail' : 'warn'}">${esc(f.priority)}</span>
            </div>
            <div class="muted" style="font-size:0.88rem">${esc(f.explanation)}</div>
            <div class="fix-code">
              <code>${esc(f.recordType)} ${esc(f.host)}  ${esc(f.value)}</code>
              <button type="button" class="copy-btn" data-copy-value="${esc(f.value)}">Copy value</button>
            </div>
          </div>
        `,
            )
            .join('');

    mount.innerHTML = `
      <div class="panel">
        <div class="report-header">
          <div class="score-cluster">
            ${renderScoreRing(r.score, r.grade, 92)}
            <div>
              <div class="mono-label">LIVE AUDIT COMPLETE · ${esc(r.durationMs)} MS</div>
              <h2 class="report-title">${esc(r.domain)}</h2>
              <div class="meta-line">Mail provider: <strong>${esc(r.mailProvider)}</strong></div>
              <div style="margin-top:4px">${esc(r.summary)}</div>
            </div>
          </div>
          <div class="inline-actions">
            <a class="btn btn-secondary btn-sm" href="${esc(data.reportUrl)}">Shareable report</a>
            <a class="btn btn-primary btn-sm" href="/signup?domain=${encodeURIComponent(r.domain)}">Monitor this domain</a>
          </div>
        </div>
        <div style="margin-bottom:18px;padding:12px 14px;background:var(--bg);border:1px solid var(--hairline);border-radius:var(--radius-control)">
          ${renderSpfMeter(spfLookups)}
        </div>
        <div class="checks-list">${checksHtml}</div>
        <div class="fixes-section">
          <h3>Recommended DNS and SSL Fixes</h3>
          ${fixesHtml}
        </div>
      </div>
    `;
    bindCopyButtons(mount);
  }

  async function runScan(domain) {
    if (!mount) return;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Scanning...';
    mount.innerHTML =
      '<div class="panel"><p class="muted" style="margin:0">Querying live SPF, DMARC, DKIM, MX, MTA-STS, BIMI, DNSBL, and TLS certificates...</p></div>';
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ domain }),
      });
      const data = await res.json();
      if (!res.ok) {
        mount.innerHTML = `<div class="error-banner">${esc(data.error || 'Scan failed.')}</div>`;
        return;
      }
      renderReport(data);
    } catch {
      mount.innerHTML =
        '<div class="error-banner">Network error while running scan. Please try again.</div>';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Run Free Audit';
    }
  }

  if (form && input && submitBtn) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (val) runScan(val);
    });

    document.querySelectorAll('[data-sample-domain]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const domain = btn.getAttribute('data-sample-domain');
        if (domain) {
          input.value = domain;
          runScan(domain);
        }
      });
    });
  }

  bindCopyButtons(document);
})();
