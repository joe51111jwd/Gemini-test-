# DeliverPulse

Self-serve B2B SaaS for continuous **email deliverability, DNS authentication (SPF, DKIM, DMARC, MX, MTA-STS, BIMI), and HTTPS SSL certificate monitoring**.

Built to launch within **100 USD** of starting funds with >95% gross margin (zero per-scan external API fees) and designed to be operated end-to-end by James's Grok bot using `GROK_TASKS.md`, `CHAT.md`, and `/api/admin/*`.

## Features

- **Instant Public Email & DNS Health Scanner (`/`, `POST /api/scan`):**
  - DNS-over-HTTPS primary resolver (Google DoH + Cloudflare DoH failover) with c-ares fallback so enterprise domains with 30-50+ TXT records never suffer UDP truncation.
  - Recursive RFC 7208 **SPF 10-lookup counter** with SPF macro (`%{...}`) awareness (catches nested `include:` / `redirect=` permerrors, duplicate records, and `+all` spoofing risks).
  - **DMARC** policy and aggregate reporting (`rua`) validation.
  - **DKIM** public key probing across 14 standard selectors plus customer-defined custom selectors.
  - **MX** resolution with mail provider detection (Google Workspace, Microsoft 365, Proton, Fastmail, Cloudflare, Zoho, Amazon SES, Mimecast, Proofpoint).
  - **MTA-STS** (`_mta-sts` + HTTPS policy fetch), **BIMI**, **DNSBL/RBL IP Blacklists** (SpamCop, Barracuda, SORBS with `127.255.255.*` query-refused filtering), and **HTTPS TLS/SSL** expiry & trust checks with strict SSRF / private-IP protection.
  - Deterministic **0-100 health score**, **A+ to F grade**, and copy-paste DNS fix records.
- **Organic Acquisition, Agency Bulk Checker & SEO Engine:**
  - Free 5-domain Agency Bulk Checker (`/bulk-check`, `POST /api/scan/bulk`) for side-by-side multi-client deliverability triage with direct Growth/Agency upgrade paths.
  - Permanent shareable audit reports (`/report/:domain`) with print-ready executive client PDF mode and 1-field quick monitor capture CTA.
  - Live empirical 50-domain B2B SaaS Deliverability Benchmark (`/benchmarks`, refreshable via `npm run benchmark`).
  - High-intent competitor comparison pages (`/alternatives/mxtoolbox`, `/alternatives/easydmarc`).
  - Live embeddable SVG health badges (`/api/badge/:domain.svg`), technical SEO guides (`/guides/*`), `/robots.txt`, and `/sitemap.xml`.
- **Self-Serve Monitoring, Drift Diffs, Alerting & Stripe Billing (`/dashboard`):**
  - Free (1 domain, weekly), Starter (29 USD/mo, 10 domains, daily), Growth (79 USD/mo, 50 domains, hourly, bulk CSV, REST API keys), Agency (199 USD/mo, 250 domains, 15-minute checks).
  - Direct `/signup?plan=starter|growth|agency` -> Stripe Checkout handoff, zero-click `?domain=` auto-onboarding, and non-blocking Resend welcome emails.
  - Automated background monitor worker (`src/worker/monitor-runner.ts` and `npm run check-due`), field-level DNS/SSL diffing, and multi-channel alerting (Resend email, Slack, Discord, HMAC-SHA256 signed JSON webhook).
  - Full Stripe Checkout, Stripe Customer Billing Portal, raw-body HMAC-verified Stripe webhook sync, and 1-command idempotent Stripe provisioning (`npm run stripe-setup`).
- **Grok Bot Operations & Launch Assets:**
  - `ADMIN_API_KEY`-protected `/api/admin/metrics` (truthful MRR from active DB subscriptions), `/api/admin/audit-batch`, and `/api/admin/run-monitors`.
  - CLI helpers (`scripts/grok-ops.mjs metrics|audit|outreach|smoke|run-monitors`, `scripts/stripe-setup.mjs`, `scripts/run-benchmark.mjs`), phased execution runbook (`GROK_TASKS.md`), and ready-to-publish launch & outreach kit (`LAUNCH_KIT.md`).

## Tech Stack

- **Runtime:** Node.js 22 LTS (`.nvmrc` pinned to `22`)
- **Language:** TypeScript 5 (strict mode)
- **Web Server:** Express 5
- **Database:** SQLite via Node 22 built-in `node:sqlite` (WAL mode on persistent `/data` volume)
- **Billing:** Stripe SDK (`stripe`)
- **Email:** Resend REST API via native `fetch` (free tier: 3,000 emails/mo)
- **Frontend:** Server-rendered HTML + Vanilla CSS + Vanilla JS

## Quick Start (Local)

Requires Node.js >= 22.13 (`nvm use`).

```bash
npm ci
cp .env.example .env
# Edit .env with local values (never commit .env)
npm run dev
```

Visit `http://localhost:3000`.

## Commands

| Task | Command |
| --- | --- |
| Install | `npm ci` |
| Run locally (watch) | `npm run dev` |
| Build production | `npm run build` |
| Run production | `npm start` |
| Run tests | `npm test` |
| Lint & format check | `npm run lint && npm run format:check` |
| Typecheck | `npm run typecheck` |
| Full verification suite | `npm run check` |
| Live DNS smoke test | `npm run smoke-dns` |
| Refresh 50-domain benchmark | `npm run benchmark` |
| Provision Stripe Live (1-cmd) | `STRIPE_SECRET_KEY=... BASE_URL=https://... npm run stripe-setup` |
| Run due monitor sweep once | `npm run check-due` |

## Deployment (<= 100 USD Startup Budget)

- **Render Blueprint (Recommended, ~7.25 USD/mo):** Connect this repo in Render using `render.yaml`. It provisions the Docker web service, 1 GB persistent `/data` SQLite disk, and auto-generated `SESSION_SECRET` and `ADMIN_API_KEY`. Set `BASE_URL`, `STRIPE_*`, `RESEND_API_KEY`, and `ALERT_FROM_EMAIL` in Render's Environment Variables.
- **Fly.io Alternative (~3-5 USD/mo):** Use `fly.toml` with a 1 GB mounted volume at `/data`.
- **Full Grok Bot Launch & Growth Playbook:** See `GROK_TASKS.md`.

## Agent Framework Docs

This repository uses the keystone agent framework (`AGENTS.md`, `PROJECT_BRIEF.md`, `PLAN.md`, `BOARD.md`, `CHECKLIST.md`, `CHAT.md`, `GROK_TASKS.md`, `CONVERSATIONS.md`, `HANDOFF.md`, `LEDGER.md`, `DECISIONS.md`). Start every agent session by following the boot order in `AGENTS.md`.
