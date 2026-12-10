#!/usr/bin/env node
/**
 * Grok Bot Ops CLI for DeliverPulse.
 * Usage:
 *   DELIVERPULSE_URL=https://yourdomain.com ADMIN_API_KEY=... node scripts/grok-ops.mjs metrics
 *   DELIVERPULSE_URL=https://yourdomain.com ADMIN_API_KEY=... node scripts/grok-ops.mjs audit acme.com example.io
 *   DELIVERPULSE_URL=https://yourdomain.com ADMIN_API_KEY=... node scripts/grok-ops.mjs run-monitors
 */

const baseUrl = (process.env.DELIVERPULSE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const adminKey = process.env.ADMIN_API_KEY || '';
const [command, ...args] = process.argv.slice(2);

if (!adminKey) {
  console.error('Error: set ADMIN_API_KEY in your environment (never commit it to git).');
  process.exit(1);
}

async function callAdmin(path, method = 'GET', body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-admin-key': adminKey,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`HTTP ${res.status}: ${text}`);
    process.exit(1);
  }
  return JSON.parse(text);
}

if (command === 'metrics') {
  const data = await callAdmin('/api/admin/metrics', 'GET');
  console.log(JSON.stringify(data, null, 2));
} else if (command === 'audit') {
  if (args.length === 0) {
    console.error('Usage: node scripts/grok-ops.mjs audit domain1.com domain2.io ...');
    process.exit(1);
  }
  const data = await callAdmin('/api/admin/audit-batch', 'POST', { domains: args });
  console.log(JSON.stringify(data, null, 2));
} else if (command === 'run-monitors') {
  const data = await callAdmin('/api/admin/run-monitors', 'POST');
  console.log(JSON.stringify(data, null, 2));
} else {
  console.error('Commands: metrics | audit <domains...> | run-monitors');
  process.exit(1);
}
