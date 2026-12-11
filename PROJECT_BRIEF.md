# PROJECT BRIEF

The single source of truth for this project. It must be clear, specific, and free of contradictions. Once LOCKED it does not change except through `BRIEF_CHANGES.md`.

## Status

Status: LOCKED
Version: 3
Locked on: 2026-12-10
Locked by: James (delegated to Antigravity on 2026-12-10: "dont require approval. remove that"; see `DECISIONS.md` D-002)

> Agents: this file is `Status: LOCKED`. Any change must first be recorded in `BRIEF_CHANGES.md` with conflicts checked, version bumped, and PR labeled `brief-change-approved`. If anything conflicts with this brief, the brief wins.

## 1. Goal

DeliverPulse is a self-serve B2B SaaS web application and autonomous operational playbook for continuous email deliverability, DNS authentication (SPF, DKIM, DMARC, MX, MTA-STS, BIMI), and SSL certificate monitoring. It launches within 100 USD of starting funds, requires zero manual customer fulfillment, is designed to be operated end-to-end by James's Grok bot via `GROK_TASKS.md` and `CHAT.md`, and targets a scalable recurring revenue path toward 10,000 USD MRR (~135 B2B paying accounts across 29 USD, 79 USD, and 199 USD monthly plans).

## 2. Users

1. **B2B SaaS Founders & Engineering Leads:** Send transactional and outbound email from 1 to 10 domains; need immediate detection when SPF (>10 DNS lookups), DKIM, DMARC, MX, or SSL breaks before invoices, password resets, or outreach land in spam.
2. **Marketing, Cold-Email, and Digital Agencies / MSPs:** Manage 10 to 250 client sending domains; need hourly/15-minute drift monitoring, bulk CSV import, instant Slack/Discord/webhook/email alerts, and shareable client audit reports.
3. **Grok Bot (Autonomous Operator):** Reads `GROK_TASKS.md` and `CHAT.md`, provisions domain/hosting/Stripe/Resend within the 100 USD budget, runs batch domain audits via `/api/admin/audit-batch`, publishes value-first growth content and compliant outreach, tracks real MRR via `/api/admin/metrics`, and logs blockers or feature requests back in `CHAT.md`.

## 3. Scope

**In scope**
- **Instant Public Email & DNS Health Scanner (`POST /api/scan`, `POST /api/scan/bulk`, `/` hero, `/bulk-check`, `/report/:domain`):** Real live checks for SPF (including recursive RFC 7208 DNS lookup count against the 10-lookup limit), DMARC (`_dmarc`), DKIM (probing standard + custom selectors), MX (with mail-provider detection), MTA-STS (`_mta-sts` + policy file), BIMI (`default._bimi`), DNSBL/RBL IP blacklist status (filtering resolver query-refused codes to prevent false positives), and HTTPS SSL/TLS certificate expiry and SAN validity. Produces a deterministic 0-100 score, A+ to F grade, copy-paste DNS fix records, and a free rate-limited 5-domain Agency Bulk Checker (`/bulk-check`) for multi-client portfolio triage.
- **Shareable Reports, Client PDFs, Benchmarks, SVG Badges & SEO Acquisition Pages:** Permanent shareable report URLs (`/report/:domain`) with print-ready executive client PDF styling and 1-field quick monitor CTA, embeddable live SVG score badges (`/api/badge/:domain.svg`), live empirical 50-domain B2B SaaS Deliverability Benchmark (`/benchmarks`), high-intent competitor comparison pages (`/alternatives/mxtoolbox`, `/alternatives/easydmarc`), `/robots.txt`, `/sitemap.xml`, and 3 technical SEO guides (`/guides/spf-10-lookup-limit`, `/guides/dmarc-setup`, `/guides/dkim-verification`) with embedded instant scanner.
- **Self-Serve Authentication, Welcome Activation & Direct Paid Checkout:** Email + password signup/login using scrypt salted hashes and HMAC-SHA256 HttpOnly session cookies, per-user API keys on Growth and Agency plans, non-blocking Resend welcome emails when configured, zero-click `?domain=` onboarding from reports, and direct `/signup?plan=starter|growth|agency` -> Stripe Checkout handoff.
- **Continuous Monitoring, Diffing & Alerting:** SQLite-backed scheduled monitor worker checking domains on plan cadence (Free: 7 days, Starter: 24 hours, Growth: 60 minutes, Agency: 15 minutes), computing exact field-level diffs between consecutive snapshots, and dispatching alerts via Resend email, Slack webhook, Discord webhook, or HMAC-SHA256 signed generic JSON webhook.
- **Stripe Self-Serve Billing & 1-Command Setup:** Plan enforcement (`free` 1 domain, `starter` 29 USD/mo 10 domains, `growth` 79 USD/mo 50 domains, `agency` 199 USD/mo 250 domains), Stripe Checkout Session creation, Stripe Customer Billing Portal, signature-verified Stripe Webhook syncing subscription lifecycle events (`checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`), and `scripts/stripe-setup.mjs` 1-command Stripe product/price/portal/webhook provisioner for the Grok bot.
- **Customer Dashboard (`/dashboard`):** Add/remove domains, bulk CSV import (Growth/Agency), custom DKIM selectors, manual re-scan, snapshot history & record diffs, alert channel setup + test delivery, JSON/CSV report export, API key rotation, and 1-click upgrade/billing management.
- **Grok Bot Ops API, CLI Automation, Runbook & Launch Kit:** `/api/admin/metrics`, `/api/admin/audit-batch`, `/api/admin/run-monitors` authenticated by `ADMIN_API_KEY`; `scripts/grok-ops.mjs` CLI (`metrics`, `audit`, `outreach`, `smoke`, `run-monitors`); deployment configs (`Dockerfile`, `render.yaml`, `fly.toml`); complete `GROK_TASKS.md` runbook with <= 100 USD budget ledger; and `LAUNCH_KIT.md` with ready-to-publish Show HN, Product Hunt, directory, 7-day benchmark X calendar, and compliant B2B outreach templates backed by real audited domains.

**Out of scope (explicitly not doing in v1/v2)**
- DMARC XML (`rua`) aggregate report email inbox ingestion and parser (deferred to Backlog `T-010`).
- Real-time SMTP inbox placement / seed-list email testing (requires paid seed inbox networks exceeding 100 USD budget).
- Multi-region PostgreSQL clustering or microservice architecture (single persistent SQLite volume handles well beyond 10k MRR).
- Unsolicited bulk spam, scraping behind authentication walls, or fabricating revenue/customer metrics.
- Human-in-the-loop manual onboarding or bespoke consulting services.

## 4. Stack

| Layer | Choice | Reason |
| --- | --- | --- |
| Runtime | Node.js 22 LTS (`.nvmrc` pinned to `22`) | Built-in `node:sqlite`, `node:test`, `node:dns/promises`, `node:tls`, and `fetch` with zero native addon builds |
| Language | TypeScript 5 (strict mode) | Static type safety across scanner, DB, billing, and API |
| Web Server | Express 5 | Minimal, standard HTTP routing with raw body support for Stripe webhooks |
| Database | SQLite via Node 22 `node:sqlite` (WAL mode) | Zero external DB hosting cost; ACID transactions on a persistent Render/Fly disk |
| Billing | Stripe SDK (`stripe`) | Connects directly to James's existing KYC-verified Stripe + bank account |
| Transactional Email | Resend REST API via built-in `fetch` | 3,000 free emails/month (0 USD/mo launch cost) |
| Frontend | Server-rendered HTML + Vanilla CSS + Vanilla JS | Fast page loads (< 1s), zero bundler bloat, SEO-friendly public reports and guides |
| Hosting / Deploy | Render Blueprint (`render.yaml`) with Docker (`Dockerfile`) and `fly.toml` fallback | ~7.25 USD/mo always-on container with persistent SQLite disk and auto-HTTPS |
| Quality / CI | ESLint + Prettier + `tsc --noEmit` + `node:test` + GitHub Actions (`ci.yml`, `agent-docs-check.yml`) | Enforces lint, formatting, strict types, and passing tests on every PR |

## 5. Constraints

- **Startup budget cap:** Total pre-revenue cash spend must not exceed **100 USD** (planned launch allocation: ~12 USD domain registration + ~7.25 USD/mo hosting + 0 USD Resend free tier + 0 USD Stripe fixed fee + <= 80 USD reserve for verified distribution/tools).
- **Zero manual fulfillment:** Every customer action (scan, signup, checkout, plan upgrade, cancellation, monitoring, alerting, export) must run automatically without human intervention.
- **Public repository security:** `joe51111jwd/Gemini-test-` is a **public** GitHub repo. Zero secrets, API keys, Stripe keys, passwords, or real personal data may ever be committed to git or written in `CHAT.md` / `GROK_TASKS.md`.
- **SSRF and abuse safety:** Domain scanner must strictly validate FQDN syntax and reject localhost, IP literals, `.local`/`.internal` hosts, and private/loopback IP ranges; public `/api/scan`, `/api/scan/bulk`, and auth endpoints must enforce IP rate limiting.
- **Performance:** Public domain scan completes in under 5 seconds (enforced per-check network timeouts of 3,000 ms); landing page initial HTML + CSS weighs under 150 KB uncompressed.
- **Legal and platform compliance:** All Grok bot marketing and outreach instructions must comply with Stripe ToS, X ToS, CAN-SPAM, and GDPR (value-first, transparent, zero spam, zero deception).
- **Evidence honesty:** Revenue and subscriber metrics in `/api/admin/metrics` and reports must come strictly from real persisted database records synced with Stripe; no fake/mock numbers presented as real.

## 6. Success criteria and definition of done

- [x] **SC-1 (Foundation & CI):** Repo tooling, TypeScript strict build, ESLint/Prettier, SQLite migrations, and GitHub Actions (`ci.yml` + `agent-docs-check.yml`) pass green on PR (Milestone M0).
- [x] **SC-2 (Accurate Live Scanner):** Scanner engine passes 100% of deterministic unit tests (SPF recursive lookup count >10 detection, DMARC policy checks, DKIM probing, MX, MTA-STS, BIMI, SSL expiry, DNSBL blacklist checks, SSRF rejection, DNS fix generation) AND successfully scans real live domains (`google.com`, `stripe.com`, `github.com`) in under 5 seconds (Milestone M1 & M5).
- [x] **SC-3 (Full Self-Serve Billing & Monitoring):** Automated integration tests prove signup/login, domain CRUD, CSV bulk import, Stripe Checkout/Portal session generation, HMAC-verified Stripe webhook upgrades/downgrades/cancellations, scheduled monitor diff detection, and alert dispatch (email/Slack/Discord/HMAC webhook) including failure cases (Milestone M2).
- [x] **SC-4 (Production Web UI, SEO & Visual QA):** Landing page, interactive scanner, shareable `/report/:domain` with print PDF mode, SVG badge, 3 SEO guides, `/benchmarks`, `/alternatives/*`, `/bulk-check`, auth pages, and `/dashboard` render cleanly with zero console errors on desktop and mobile viewports (Milestone M3, M4, M5 & M6).
- [x] **SC-5 (Grok Bot Autonomous Handoff Ready):** `/api/admin/metrics`, `/api/admin/audit-batch`, `/api/admin/run-monitors`, `scripts/grok-ops.mjs`, `scripts/stripe-setup.mjs`, `render.yaml`, `Dockerfile`, `GROK_TASKS.md`, `LAUNCH_KIT.md`, and `CHAT.md` handoff are verified and merged on `main` (Milestone M3, M4 & M5).
- [ ] **SC-6 (Post-Handoff Live Revenue Goal - Owned by Grok Bot Execution):** After merge, the Grok bot executes `GROK_TASKS.md` Phase 1-3 and `LAUNCH_KIT.md` using James's Stripe/hosting/100 USD budget to deploy live, verify a live Checkout smoke test, and scale recurring B2B subscriptions toward 10,000 USD MRR.
- [x] **SC-7 (Customer Acquisition Engine Ready - Milestone M5):** DNSBL blacklist checks, real 50-domain live empirical benchmark (`/benchmarks`), competitor comparison SEO pages (`/alternatives/mxtoolbox`, `/alternatives/easydmarc`), print-ready client PDF reports, `scripts/stripe-setup.mjs`, and `LAUNCH_KIT.md` pass full `npm run check` and merge green on `main`.
- [x] **SC-8 (Conversion Funnel & Agency Bulk Acquisition Ready - Milestone M6):** Direct `/signup?plan=` -> Stripe Checkout handoff, auto `?domain=` onboarding, non-blocking Resend welcome email, rate-limited `/bulk-check` 5-domain agency checker, and `scripts/grok-ops.mjs smoke|outreach` pass full `npm run check`, browser QA, and merge green on `main`.

## 7. Glossary

- **DeliverPulse:** The B2B email deliverability and DNS/SSL monitoring SaaS product built in this repo.
- **SPF 10-lookup limit:** RFC 7208 requirement that SPF evaluation must not exceed 10 DNS-querying mechanisms (`include`, `a`, `mx`, `ptr`, `exists`, `redirect`); exceeding 10 causes `permerror` and spam delivery failures.
- **DNSBL / RBL:** Domain Name System Blackhole List (e.g. SpamCop, Barracuda, SORBS) used by mail servers to reject mail from compromised IP addresses.
- **Grok bot:** James's autonomous operational agent that monitors `GROK_TASKS.md`, `LAUNCH_KIT.md`, and `CHAT.md` in this repo to execute deployment, spending (<= 100 USD), Stripe setup, marketing, and ongoing growth tasks.
- **MRR:** Monthly Recurring Revenue, computed strictly from active paid Stripe subscriptions (`starter` 29 USD + `growth` 79 USD + `agency` 199 USD).
- **Drift alert:** An automated notification triggered when a monitored domain's DNS records, deliverability score, blacklist status, or SSL expiry crosses a warning threshold or changes between scans.

## 8. Conflict check

Required before locking. Every ambiguity, gap, and contradiction identified during bootstrap is resolved below.

| # | Issue found | Resolution | Resolved with, on |
| --- | --- | --- | --- |
| 1 | "i dont want to do anything" vs. KYC, bank account, and Stripe account ownership | James confirmed on 2026-12-10: "i alr have a bank acc connected and stripe. all kyc stuff is done". Grok bot will wire Stripe prices/webhooks using James's existing account via `scripts/stripe-setup.mjs` and hosting env vars. | James, 2026-12-10 |
| 2 | "dont stop untill it works and makes money" & "abt 10kmrr" vs. what a coding agent can verify inside an isolated VM without Stripe keys or real market time | Split clearly between SC-1..SC-5 + SC-7..SC-8 (complete, verified, launch-ready product + empirical benchmark + agency bulk checker + Grok ops & launch kit built by Antigravity) and SC-6 (live deploy, spending <= 100 USD, and market growth to 10k MRR executed by the Grok bot). Zero fake revenue claims. | James + Antigravity, 2026-12-10 |
| 3 | Unspecified business model ("you pick whateer makes money") | Selected DeliverPulse (B2B Email Deliverability + DNS/SSL Monitoring SaaS, 29/79/199 USD/mo) for >95% margin, zero per-scan API cost, real B2B urgency, and free-report viral wedge for the Grok bot (see `DECISIONS.md` D-003). | James (delegated) / Antigravity, 2026-12-10 |
| 4 | Unspecified Grok bot interface document | Agreed on `CHAT.md` (agent messages/handoffs) plus dedicated `GROK_TASKS.md` (structured task queue, budget ledger, and playbooks) and `LAUNCH_KIT.md`, backed by `/api/admin/*`. | James, 2026-12-10 |
| 5 | `AGENTS.md` required explicit human approval to lock `PROJECT_BRIEF.md` before coding | James explicitly instructed: "dont require approval. remove that". Updated `AGENTS.md`, `RULES.md`, and `BRIEF_CHANGES.md` (logged in `DECISIONS.md` D-002) while preserving conflict checks, audit logs, and PR CI. | James, 2026-12-10 |
| 6 | Public repo (`joe51111jwd/Gemini-test-`) vs. Grok bot needing to manage Stripe/hosting credentials | Hard constraint added: zero secrets in git/docs; Grok bot sets all secrets solely in host secret store (Render/Fly env vars) and reports only public URLs and non-secret status in `GROK_TASKS.md` / `CHAT.md`. | Antigravity, 2026-12-10 |

Checks to run:
- [x] Every term is defined or obvious
- [x] No two items in scope contradict each other
- [x] No scope item contradicts a constraint or the stack
- [x] Every success criterion is measurable
- [x] Every in-scope item is covered by a success criterion
- [x] Nothing is both in and out of scope
- [x] One choice per stack layer
- [x] README and other docs agree with this brief
- [x] Locking authorized per James's 2026-12-10 instruction (D-002)

## 9. Version history

| Version | Date | Change | Approved by |
| --- | --- | --- | --- |
| 1 | 2026-12-10 | Initial lock for DeliverPulse B2B SaaS + Grok bot ops system | James (delegated via D-002) |
| 2 | 2026-12-10 | CR-001: Added DNSBL blacklist checks, 50-domain empirical benchmark page, competitor alternative SEO pages, print-ready client PDF reports, `scripts/stripe-setup.mjs`, and `LAUNCH_KIT.md` | Antigravity (authorized via D-002) |
| 3 | 2026-12-10 | CR-002: Added direct paid-plan Stripe checkout on signup, auto-domain onboarding, welcome email, free 5-domain `/bulk-check` agency tool, and `grok-ops.mjs smoke|outreach` | Antigravity (authorized via D-002) |
