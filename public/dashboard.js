(function () {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function api(path, options = {}) {
    const res = await fetch(path, {
      headers: { 'content-type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function showStatus(el, msg, isError = false) {
    if (!el) return;
    el.innerHTML = msg
      ? `<div class="${isError ? 'error-banner' : 'success-banner'}">${esc(msg)}</div>`
      : '';
  }

  // Auth forms (/signup and /login)
  const authForm = document.getElementById('auth-form');
  if (authForm) {
    const mode = authForm.getAttribute('data-auth-mode');
    const feedback = document.getElementById('auth-feedback');
    const emailParam = new URLSearchParams(window.location.search).get('email');
    if (emailParam) {
      const emailInput = document.getElementById('auth-email');
      if (emailInput) emailInput.value = emailParam;
    }
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      showStatus(feedback, '');
      const email = document.getElementById('auth-email').value.trim();
      const password = document.getElementById('auth-password').value;
      const btn = authForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await api(mode === 'signup' ? '/api/auth/signup' : '/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        const params = new URLSearchParams(window.location.search);
        const domain = (params.get('domain') || '').trim();
        const plan = (params.get('plan') || '').trim().toLowerCase();

        let autoAdded = false;
        if (mode === 'signup' && domain) {
          try {
            await api('/api/domains', {
              method: 'POST',
              body: JSON.stringify({ domain }),
            });
            autoAdded = true;
          } catch {
            autoAdded = false;
          }
        }

        if (mode === 'signup' && (plan === 'starter' || plan === 'growth' || plan === 'agency')) {
          try {
            const checkout = await api('/api/billing/checkout', {
              method: 'POST',
              body: JSON.stringify({ plan }),
            });
            if (checkout && checkout.url) {
              window.location.href = checkout.url;
              return;
            }
          } catch {
            window.location.href = `/dashboard?checkout_plan=${encodeURIComponent(plan)}${autoAdded ? `&added=${encodeURIComponent(domain)}` : ''}`;
            return;
          }
        }

        if (autoAdded) {
          window.location.href = `/dashboard?added=${encodeURIComponent(domain)}`;
        } else if (domain) {
          window.location.href = `/dashboard?add=${encodeURIComponent(domain)}`;
        } else {
          window.location.href = '/dashboard';
        }
      } catch (err) {
        showStatus(feedback, err.message, true);
        btn.disabled = false;
      }
    });
    return;
  }

  // Dashboard workspace
  const dashRoot = document.getElementById('dashboard-root');
  if (!dashRoot) return;

  const feedback = document.getElementById('dash-feedback');
  const domainsTbody = document.getElementById('domains-tbody');
  const channelsList = document.getElementById('channels-list');
  const alertsList = document.getElementById('alerts-list');
  const historyMount = document.getElementById('history-mount');
  const quotaLabel = document.getElementById('quota-label');
  const planBadge = document.getElementById('plan-badge');

  async function loadDashboard() {
    try {
      const [meRes, domRes, chRes, alRes] = await Promise.all([
        api('/api/auth/me'),
        api('/api/domains'),
        api('/api/channels'),
        api('/api/alerts'),
      ]);
      const user = meRes.user;
      planBadge.textContent = `${user.planName} (${user.monthlyUsd} USD/mo, ${user.checkIntervalLabel})`;
      quotaLabel.textContent = `${domRes.quota.used} / ${domRes.quota.max} domains used`;
      renderDomains(domRes.domains);
      renderChannels(chRes.channels);
      renderAlerts(alRes.alerts);
    } catch (err) {
      showStatus(feedback, err.message, true);
    }
  }

  function renderDomains(domains) {
    if (!domains.length) {
      domainsTbody.innerHTML =
        '<tr><td colspan="5" class="muted">No domains monitored yet. Add your primary sending domain above.</td></tr>';
      return;
    }
    domainsTbody.innerHTML = domains
      .map((d) => {
        const statusCls =
          d.lastScore === null
            ? 'warn'
            : d.lastScore >= 85
              ? 'pass'
              : d.lastScore >= 65
                ? 'warn'
                : 'fail';
        const scoreLabel = d.lastScore === null ? 'Pending' : `${d.lastScore}/100 (${d.lastGrade})`;
        return `
          <tr>
            <td>
              <strong class="mono">${esc(d.hostname)}</strong><br/>
              <span class="muted" style="font-size:0.8rem">${esc(d.lastMailProvider || 'Awaiting scan')}</span>
            </td>
            <td><span class="status-tag status-${statusCls}">${esc(scoreLabel)}</span></td>
            <td style="font-size:0.84rem">${esc(d.checkIntervalMinutes)} min</td>
            <td style="font-size:0.82rem" class="muted">${d.lastCheckedAt ? esc(new Date(d.lastCheckedAt).toLocaleString()) : 'Never'}</td>
            <td>
              <div class="inline-actions">
                <button class="btn btn-secondary btn-sm" data-scan-id="${esc(d.id)}">Scan</button>
                <button class="btn btn-secondary btn-sm" data-history-id="${esc(d.id)}">History</button>
                <a class="btn btn-secondary btn-sm" href="/report/${encodeURIComponent(d.hostname)}" target="_blank">Report</a>
                <a class="btn btn-secondary btn-sm" href="/api/domains/${encodeURIComponent(d.id)}/export?format=csv">CSV</a>
                <button class="btn btn-danger btn-sm" data-del-domain="${esc(d.id)}">Remove</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderChannels(channels) {
    if (!channels.length) {
      channelsList.innerHTML = '<p class="muted">No alert channels configured.</p>';
      return;
    }
    channelsList.innerHTML = channels
      .map(
        (c) => `
      <div class="fix-item" style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <strong>${esc(c.label)}</strong> <span class="status-tag status-pass">${esc(c.type)}</span>
          <div class="mono muted" style="font-size:0.8rem;word-break:break-all">${esc(c.target)}</div>
        </div>
        <div class="inline-actions">
          <button class="btn btn-secondary btn-sm" data-test-channel="${esc(c.id)}">Test</button>
          <button class="btn btn-danger btn-sm" data-del-channel="${esc(c.id)}">Delete</button>
        </div>
      </div>
    `,
      )
      .join('');
  }

  function renderAlerts(alerts) {
    if (!alerts.length) {
      alertsList.innerHTML =
        '<p class="muted" style="margin:0">No drift alerts fired yet. DeliverPulse notifies your channels automatically whenever SPF, DMARC, DKIM, MX, or SSL changes.</p>';
      return;
    }
    alertsList.innerHTML = alerts
      .slice(0, 10)
      .map(
        (a) => `
      <div class="fix-item">
        <div class="fix-head">
          <strong>${esc(a.title)}</strong>
          <span class="status-tag status-${a.status === 'sent' ? 'pass' : a.status === 'failed' ? 'fail' : 'warn'}">${esc(a.status)}</span>
        </div>
        <div class="muted" style="font-size:0.8rem">${esc(new Date(a.createdAt).toLocaleString())}${a.errorMessage ? ' | ' + esc(a.errorMessage) : ''}</div>
      </div>
    `,
      )
      .join('');
  }

  // Event delegation for domain & channel actions
  dashRoot.addEventListener('click', async (e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;

    const scanId = target.getAttribute('data-scan-id');
    if (scanId) {
      target.setAttribute('disabled', 'true');
      try {
        const res = await api(`/api/domains/${encodeURIComponent(scanId)}/scan`, {
          method: 'POST',
        });
        showStatus(
          feedback,
          `Scanned ${res.domain.hostname}: ${res.snapshot.score}/100 (${res.snapshot.grade}), ${res.snapshot.diffs.length} change(s) detected.`,
        );
        await loadDashboard();
      } catch (err) {
        showStatus(feedback, err.message, true);
      } finally {
        target.removeAttribute('disabled');
      }
      return;
    }

    const histId = target.getAttribute('data-history-id');
    if (histId) {
      try {
        const res = await api(`/api/domains/${encodeURIComponent(histId)}/snapshots`);
        const rows = res.snapshots
          .map((s) => {
            const diffText =
              s.diffs.length > 0
                ? s.diffs.map((d) => `[${d.severity}] ${d.message}`).join(' ; ')
                : 'No drift from previous scan';
            return `<tr><td class="mono" style="font-size:0.8rem">${esc(new Date(s.createdAt).toLocaleString())}</td><td><strong>${esc(s.score)}</strong> (${esc(s.grade)})</td><td>${esc(diffText)}</td></tr>`;
          })
          .join('');
        historyMount.innerHTML = `
          <div class="panel">
            <h3 style="margin-top:0">Snapshot History & Diffs: <span class="mono">${esc(res.domain.hostname)}</span></h3>
            <div class="table-wrap"><table><thead><tr><th>Time</th><th>Score</th><th>Detected Changes</th></tr></thead><tbody>${rows}</tbody></table></div>
          </div>
        `;
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
      return;
    }

    const delDom = target.getAttribute('data-del-domain');
    if (delDom) {
      try {
        await api(`/api/domains/${encodeURIComponent(delDom)}`, { method: 'DELETE' });
        showStatus(feedback, 'Domain removed.');
        await loadDashboard();
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
      return;
    }

    const testCh = target.getAttribute('data-test-channel');
    if (testCh) {
      try {
        const res = await api(`/api/channels/${encodeURIComponent(testCh)}/test`, {
          method: 'POST',
        });
        showStatus(
          feedback,
          `Test alert status: ${res.status}${res.errorMessage ? ' (' + res.errorMessage + ')' : ''}`,
          res.status === 'failed',
        );
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
      return;
    }

    const delCh = target.getAttribute('data-del-channel');
    if (delCh) {
      try {
        await api(`/api/channels/${encodeURIComponent(delCh)}`, { method: 'DELETE' });
        showStatus(feedback, 'Alert channel deleted.');
        await loadDashboard();
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
      return;
    }

    const upgradePlan = target.getAttribute('data-upgrade-plan');
    if (upgradePlan) {
      try {
        const res = await api('/api/billing/checkout', {
          method: 'POST',
          body: JSON.stringify({ plan: upgradePlan }),
        });
        window.location.href = res.url;
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
    }
  });

  // Add domain form
  const addForm = document.getElementById('add-domain-form');
  if (addForm) {
    const prefill = new URLSearchParams(window.location.search).get('add');
    if (prefill) {
      document.getElementById('new-domain-input').value = prefill;
    }
    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const domain = document.getElementById('new-domain-input').value.trim();
      const customDkimSelectors = document.getElementById('new-domain-dkim').value.trim();
      try {
        const res = await api('/api/domains', {
          method: 'POST',
          body: JSON.stringify({ domain, customDkimSelectors }),
        });
        document.getElementById('new-domain-input').value = '';
        document.getElementById('new-domain-dkim').value = '';
        showStatus(
          feedback,
          `Added ${res.domain.hostname} (initial score ${res.latestSnapshot.score}/100).`,
        );
        await loadDashboard();
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
    });
  }

  // Bulk CSV form
  const bulkForm = document.getElementById('bulk-domain-form');
  if (bulkForm) {
    bulkForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const domains = document.getElementById('bulk-domains-input').value;
      try {
        const res = await api('/api/domains/bulk', {
          method: 'POST',
          body: JSON.stringify({ domains }),
        });
        document.getElementById('bulk-domains-input').value = '';
        showStatus(
          feedback,
          `Bulk import complete: added ${res.added.length}, skipped ${res.skipped.length}.`,
        );
        await loadDashboard();
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
    });
  }

  // Add channel form
  const chForm = document.getElementById('add-channel-form');
  if (chForm) {
    chForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = document.getElementById('channel-type').value;
      const label = document.getElementById('channel-label').value.trim();
      const target = document.getElementById('channel-target').value.trim();
      const secret = document.getElementById('channel-secret').value.trim();
      try {
        await api('/api/channels', {
          method: 'POST',
          body: JSON.stringify({ type, label, target, secret }),
        });
        document.getElementById('channel-label').value = '';
        document.getElementById('channel-target').value = '';
        document.getElementById('channel-secret').value = '';
        showStatus(feedback, 'Alert channel added.');
        await loadDashboard();
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
    });
  }

  // Billing portal, API key, logout
  const portalBtn = document.getElementById('billing-portal-btn');
  if (portalBtn) {
    portalBtn.addEventListener('click', async () => {
      try {
        const res = await api('/api/billing/portal', { method: 'POST' });
        window.location.href = res.url;
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
    });
  }

  const apiKeyBtn = document.getElementById('generate-apikey-btn');
  if (apiKeyBtn) {
    apiKeyBtn.addEventListener('click', async () => {
      try {
        const res = await api('/api/auth/api-key', { method: 'POST' });
        const box = document.getElementById('apikey-output');
        box.innerHTML = `<div class="raw-record">New API Key (copy now): <strong>${esc(res.apiKey)}</strong></div>`;
      } catch (err) {
        showStatus(feedback, err.message, true);
      }
    });
  }

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await api('/api/auth/logout', { method: 'POST' });
      window.location.href = '/';
    });
  }

  loadDashboard();
})();
