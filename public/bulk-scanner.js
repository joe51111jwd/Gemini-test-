(function () {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const form = document.getElementById('bulk-check-form');
  const input = document.getElementById('bulk-check-input');
  const submitBtn = document.getElementById('bulk-check-submit');
  const sampleBtn = document.getElementById('bulk-sample-btn');
  const mount = document.getElementById('bulk-results-mount');
  if (!form || !input || !submitBtn || !mount) return;

  async function runBulkScan(rawText) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Auditing domains...';
    mount.innerHTML =
      '<div class="panel"><p class="muted" style="margin:0">Running parallel live DNS-over-HTTPS, DNSBL blacklist, and TLS checks...</p></div>';

    try {
      const res = await fetch('/api/scan/bulk', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ domains: rawText }),
      });
      const data = await res.json();
      if (!res.ok) {
        mount.innerHTML = `<div class="error-banner">${esc(data.error || 'Bulk scan failed.')}</div>`;
        return;
      }

      const criticalDomains = data.results.filter(
        (r) => r.criticalCount > 0 || r.score < 75,
      ).length;
      const spfCliff = data.results.filter((r) => r.spfLookups >= 9).length;
      const truncatedNote = data.truncated
        ? `<div class="success-banner" style="margin-bottom:14px">Free bulk triage scans up to ${esc(data.maxFreeDomains)} domains at once. <a href="/signup?plan=growth"><strong>Upgrade to Agency ($399/mo)</strong></a> to CSV-import and monitor up to 150 client domains every 15 minutes.</div>`
        : '';
      const invalidNote =
        Array.isArray(data.invalid) && data.invalid.length > 0
          ? `<p class="muted" style="font-size:0.84rem;margin:0 0 12px">Skipped invalid entries: ${data.invalid.map((i) => esc(i.input)).join(', ')}</p>`
          : '';

      const rows = data.results
        .map((r) => {
          const scoreCls = r.score >= 85 ? 'pass' : r.score >= 70 ? 'warn' : 'fail';
          const spfCls = r.spfLookups > 10 ? 'fail' : r.spfLookups >= 9 ? 'warn' : 'pass';
          const dnsblLabel = r.dnsblClean
            ? '<span class="status-tag status-pass">Clean</span>'
            : '<span class="status-tag status-fail">Listed</span>';
          const sslLabel = r.sslDaysRemaining === null ? 'N/A' : `${esc(r.sslDaysRemaining)}d`;
          return `
            <tr>
              <td>
                <a class="mono" href="/report/${encodeURIComponent(r.domain)}"><strong>${esc(r.domain)}</strong></a><br/>
                <span class="muted" style="font-size:0.78rem">${esc(r.mailProvider)}</span>
              </td>
              <td><span class="status-tag status-${scoreCls}">${esc(r.score)} (${esc(r.grade)})</span></td>
              <td><span class="status-tag status-${spfCls}">${esc(r.spfLookups)}/10</span></td>
              <td class="mono">${esc(r.dmarcPolicy)}</td>
              <td>${dnsblLabel}</td>
              <td class="mono">${sslLabel}</td>
              <td style="font-size:0.84rem">${r.topFix ? esc(r.topFix) : '<span class="muted">No urgent fixes</span>'}</td>
              <td>
                <a class="btn btn-secondary btn-sm" href="/report/${encodeURIComponent(r.domain)}">Report / PDF</a>
              </td>
            </tr>
          `;
        })
        .join('');

      mount.innerHTML = `
        <div class="panel">
          ${truncatedNote}
          ${invalidNote}
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:14px">
            <h2 style="margin:0;font-size:1.2rem">Client Portfolio Scorecard (Worst Score First)</h2>
            <span class="muted" style="font-size:0.86rem">
              Scanned <strong>${esc(data.scannedCount)}</strong> | Avg score <strong>${esc(data.avgScore)}/100</strong> | Needs attention: <strong>${esc(criticalDomains)}</strong> | At 9+ SPF cliff: <strong>${esc(spfCliff)}</strong>
            </span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Score</th>
                  <th>SPF</th>
                  <th>DMARC</th>
                  <th>DNSBL</th>
                  <th>SSL</th>
                  <th>Top Priority Fix</th>
                  <th>Client Report</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `;
    } catch {
      mount.innerHTML =
        '<div class="error-banner">Network error while running bulk audit. Please try again.</div>';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Run 5-Domain Audit';
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = input.value.trim();
    if (raw) runBulkScan(raw);
  });

  if (sampleBtn) {
    sampleBtn.addEventListener('click', () => {
      input.value = 'github.com\nvercel.com\nstripe.com\nframer.com\nrender.com';
      runBulkScan(input.value);
    });
  }
})();
