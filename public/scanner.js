(function () {
  const form = document.getElementById('live-scanner-form');
  const input = document.getElementById('scanner-domain-input');
  const submitBtn = document.getElementById('scanner-submit-btn');
  const mount = document.getElementById('scan-results-mount');

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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
    const r = data.report;
    const tone = r.score >= 85 ? 'pass' : r.score >= 65 ? 'warn' : 'fail';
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
            <div class="score-badge ${tone}">
              <span class="score-num">${esc(r.score)}</span>
              <span class="score-grade">Grade ${esc(r.grade)}</span>
            </div>
            <div>
              <h2 class="report-title">${esc(r.domain)}</h2>
              <div class="meta-line">Mail provider: <strong>${esc(r.mailProvider)}</strong> | Scanned in ${esc(r.durationMs)} ms</div>
              <div style="margin-top:4px">${esc(r.summary)}</div>
            </div>
          </div>
          <div class="inline-actions">
            <a class="btn btn-secondary btn-sm" href="${esc(data.reportUrl)}">Shareable report</a>
            <a class="btn btn-primary btn-sm" href="/signup?domain=${encodeURIComponent(r.domain)}">Monitor this domain</a>
          </div>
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
    submitBtn.textContent = 'Scanning DNS...';
    mount.innerHTML =
      '<div class="panel"><p class="muted" style="margin:0">Querying live SPF, DMARC, DKIM, MX, MTA-STS, BIMI, and TLS certificates...</p></div>';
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
