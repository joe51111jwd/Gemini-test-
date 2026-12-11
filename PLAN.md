# PLAN

Project plan. Derived only from the locked `PROJECT_BRIEF.md`. The board pulls its cards from here. If the plan needs something the brief does not cover, raise a change request in `BRIEF_CHANGES.md`. Do not invent scope here.

**Rules**
- Each milestone has a goal, scope, and exit criteria that can be checked yes or no.
- Every milestone traces to at least one success criterion in the brief.
- Work milestones in order unless the user says otherwise. Do not start M(n+1) work while M(n) exit criteria are unmet.
- Change the plan freely (it is not locked), but log a LEDGER entry and update the board when you do.
- When a milestone's exit criteria are all ticked, mark it Done with the date.

**Brief version this plan is based on:** 3

## M0: Foundation and Framework Bootstrap
- Status: Done (2026-12-10)
- Goal: Complete first-run framework bootstrap, lock brief v1, pin Node 22 + TypeScript + ESLint + Prettier + SQLite + CI tooling, and deliver a passing skeleton with deployment manifests.
- Brief criteria covered: SC-1
- Scope:
  - First-run bootstrap (`PROJECT_BRIEF.md`, `PLAN.md`, `BOARD.md`, `CHECKLIST.md`, `DECISIONS.md`, `CHAT.md`, `CONVERSATIONS.md`, `docs/conversations/`).
  - Node 22 + TypeScript strict project config, Express 5 app skeleton, `/api/health`, ESLint + Prettier, `node:test`, `.env.example`, `.gitignore`, `Dockerfile`, `render.yaml`, `fly.toml`, `.github/workflows/ci.yml`.
- Exit criteria:
  - [x] Brief v1 locked with conflict check resolved
  - [x] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all pass locally
  - [x] `/api/health` responds `200 OK` end-to-end
- Risks and dependencies: Node 22 `node:sqlite` requires Node >= 22.13 (pinned in `.nvmrc`, `package.json`, `Dockerfile`, and `ci.yml`).

## M1: Core Deliverability, DNS Auth, and SSL Scanner Engine
- Status: Done (2026-12-10)
- Goal: Build an accurate, SSRF-safe, zero-external-API-cost scanner analyzing SPF (with recursive 10-lookup count), DMARC, DKIM, MX, MTA-STS, BIMI, and SSL expiry, with deterministic scoring and copy-paste DNS fix generation.
- Brief criteria covered: SC-2
- Scope:
  - Domain syntax validator + private-IP/SSRF guard.
  - Modular checks in `src/scanner/` with dependency-injected DNS/TLS/HTTP resolvers for deterministic testing.
  - Scoring engine (0-100, A+ to F) and actionable copy-paste DNS record fix generator.
  - Unit tests covering pass, warning, fail, >10 SPF lookup, expired SSL, malformed input, and timeout edge cases, plus live DNS verification on real domains.
- Exit criteria:
  - [x] All scanner unit tests pass (including failure and edge cases)
  - [x] Live scan of real domains (`google.com`, `stripe.com`, `github.com`) completes in under 5 seconds (151-181 ms) with accurate records and fixes
  - [x] SSRF tests confirm localhost, IP literals, and private hosts are rejected
- Risks and dependencies: Real domains vary in DKIM selectors; mitigate by probing common selectors plus supporting user-supplied custom selectors.

## M2: Persistence, Self-Serve Auth, Stripe Billing, and Automated Monitoring
- Status: Done (2026-12-10)
- Goal: Build SQLite persistence, scrypt/cookie/API-key auth, rate limiting, full Stripe Checkout + Portal + HMAC-verified webhook billing, and automated scheduled domain monitoring with diffing and multi-channel alerting.
- Brief criteria covered: SC-3
- Scope:
  - SQLite schema migrations (`users`, `sessions`, `domains`, `scan_snapshots`, `alert_channels`, `alert_events`, `analytics_events`).
  - Auth routes, plan enforcement (`free`, `starter` 29 USD, `growth` 79 USD, `agency` 199 USD), rate limiter.
  - Stripe Checkout, Customer Portal, and raw-body HMAC-verified webhook handler.
  - Background monitor runner, snapshot differ, and Email (Resend) + Slack + Discord + HMAC JSON webhook alert dispatcher.
- Exit criteria:
  - [x] Integration tests verify signup/login, domain CRUD, bulk CSV import, plan quotas, and rate limits
  - [x] Stripe tests verify checkout session payload, valid webhook upgrade/downgrade/cancel, and rejection of invalid signatures
  - [x] Monitor + alert tests verify snapshot diff detection, threshold expiry alerts, webhook payload signing, and explicit error logging on failed deliveries
- Risks and dependencies: Stripe webhook signature verification requires raw request bytes before JSON parsing; mount webhook route with `express.raw` ahead of `express.json`.

## M3: Conversion Web UI, Shareable Reports, SEO Guides, and Grok Bot Ops
- Status: Done (2026-12-10)
- Goal: Ship a high-craft B2B web app (landing + instant scanner, shareable `/report/:domain`, SVG badge, 3 SEO guides, auth, full customer `/dashboard`), authenticated `/api/admin/*` Grok ops API, CLI, and complete `GROK_TASKS.md` <= 100 USD launch and growth runbook.
- Brief criteria covered: SC-4, SC-5
- Scope:
  - Editorial precision Vanilla CSS + JS UI with responsive desktop/mobile design and zero cliché patterns.
  - Public routes (`/`, `/report/:domain`, `/api/badge/:domain.svg`, `/guides/*`, `/robots.txt`, `/sitemap.xml`).
  - Authenticated `/dashboard` for domain monitoring, history/diffs, alerts, CSV import, report export, API keys, and Stripe billing.
  - `/api/admin/metrics`, `/api/admin/audit-batch`, `/api/admin/run-monitors`, `scripts/grok-ops.mjs`, `GROK_TASKS.md`, and `CHAT.md` handoff.
- Exit criteria:
  - [x] All public, dashboard, and admin routes pass automated HTTP integration tests
  - [x] `GROK_TASKS.md` has exact <= 100 USD budget ledger, Phase 1 launch steps, Phase 2 daily growth playbook, Phase 3 10k MRR scaling loop, and zero secrets
  - [x] `/api/admin/metrics` computes real MRR strictly from DB subscriptions (0 USD when none exist, never fake data)
- Risks and dependencies: Public repo requires explicit redaction rules and zero hardcoded secrets across all docs and scripts.

## M4: End-to-End Verification, Visual Browser QA, Docs, and PR CI
- Status: Done (2026-12-10)
- Goal: Verify the running application end-to-end with live browser testing and screenshots, complete all framework docs, open a clean PR, and confirm GitHub Actions CI is 100% green.
- Brief criteria covered: SC-1, SC-4, SC-5 (handoff into SC-6)
- Scope:
  - Run live server locally, perform real scans, signup, dashboard flow, and inspect desktop + mobile views in browser subagent.
  - Verify zero console errors, zero broken layouts, zero em/en dashes in docs/copy, zero leaked secrets.
  - Complete `README.md`, `HANDOFF.md`, `LEDGER.md`, `BOARD.md`, `CHECKLIST.md`, `CHAT.md`, `CONVERSATIONS.md`, and conversation entry.
  - Push feature branch, open PR, and verify `ci.yml` and `agent-docs-check.yml` pass green on GitHub.
- Exit criteria:
  - [x] Full `npm run check` (`lint`, `format:check`, `typecheck`, `test`, `build`) passes with zero errors
  - [x] Live browser QA and live server E2E confirm desktop/mobile UI, live DNS scan, shareable report, SVG badge, guides, dashboard, CSV export, and `grok-ops.mjs` work cleanly
  - [x] GitHub PR opened with both `ci` and `agent-docs-check` passing green
- Risks and dependencies: Live Stripe revenue (SC-6) depends on Grok bot executing `GROK_TASKS.md` post-merge; report status honestly with zero unverified revenue claims.

## M5: Customer Acquisition Engine, DNSBL Blacklists, Empirical Benchmarks, and 1-Click Stripe Provisioning
- Status: Done (2026-12-10)
- Goal: Maximize Day-1 customer acquisition velocity and Agency/Growth conversion by shipping DNSBL IP blacklist checks, a real 50-domain empirical SaaS benchmark magnet, high-intent competitor comparison SEO pages, print-ready client PDF reports, a 1-command Stripe setup CLI, and a ready-to-execute `LAUNCH_KIT.md`.
- Brief criteria covered: SC-2, SC-4, SC-5, SC-7 (CR-001)
- Scope:
  - `T-013`: Log `CR-001`, bump `PROJECT_BRIEF.md` to v2, seed M5 cards (`T-011`, `T-013`..`T-016`).
  - `T-011`: Real DNSBL/RBL IP blacklist check (`src/scanner/dnsbl-check.ts`) with false-positive query-refused filtering and unit tests.
  - `T-014`: 1-command `scripts/stripe-setup.mjs` provisioning CLI + `scripts/run-benchmark.mjs` generating real live 50-domain SaaS benchmark data (DoH primary + SPF macro awareness).
  - `T-015`: `/benchmarks`, `/alternatives/mxtoolbox`, `/alternatives/easydmarc`, print-ready client PDF reports + quick-capture CTA on `/report/:domain`, Agency ROI callout on `/`, and updated `/sitemap.xml`.
  - `T-016`: `LAUNCH_KIT.md` (Show HN, Product Hunt, 7-day X benchmark calendar, directories, compliant B2B outreach templates with real audited findings), upgraded `GROK_TASKS.md`, `CHAT.md` `M-0004`, full QA + browser verification + green-CI PR #2 merged to `main`.
- Exit criteria:
  - [x] DNSBL unit tests pass including listed IP, clean IP, and Spamhaus resolver-refused filtering
  - [x] Real 50-domain live benchmark scan completes (4.4s via DoH) and populates `/benchmarks` with 100% real timestamped DNS/SSL data
  - [x] `/benchmarks`, `/alternatives/mxtoolbox`, `/alternatives/easydmarc`, and print-ready report pass automated tests (18/18) and live browser QA with zero console errors
  - [x] `scripts/stripe-setup.mjs` verified via `--dry-run`; `LAUNCH_KIT.md` and `GROK_TASKS.md` updated with zero secrets and zero em/en dashes
  - [x] PR #2 (`brief-change-approved` label) passes `ci` + `agent-docs-check` green and merges cleanly to `main`
- Risks and dependencies: Public DNS resolvers can receive query-refused codes from Spamhaus; mitigated by explicitly filtering `127.255.255.*` codes and querying open-resolver-friendly DNSBLs (`bl.spamcop.net`, `b.barracudacentral.org`, `dnsbl.sorbs.net`).

## M6: Conversion Funnel Hardening, Agency Bulk Lead Magnet, and Automated Outreach CLI
- Status: Done (2026-12-10)
- Goal: Close the paid-plan signup checkout leak, automate zero-click domain onboarding and welcome emails, ship the free 5-domain Agency Bulk Checker (`/bulk-check`) targeting 79-199 USD/mo accounts, and automate production smoke verification and compliant B2B outreach generation in `scripts/grok-ops.mjs`.
- Brief criteria covered: SC-4, SC-5, SC-8 (CR-002)
- Scope:
  - `T-017`: v1.2 Design & Taste Upgrade (`CHAT.md` `M-0005` 8 points), `/.well-known/mta-sts.txt`, per-report PNG OG cards, and 1440px/390px screenshots.
  - `T-018`: Log `CR-002`, bump `PROJECT_BRIEF.md` to v3, add Milestone M6 to `PLAN.md`, seed `BOARD.md` & `CHECKLIST.md`.
  - `T-019`: Fix `/signup?plan=starter|growth|agency` direct Stripe Checkout handoff, zero-click `?domain=` auto-add on signup, and non-blocking Resend welcome email with tests.
  - `T-020`: Ship rate-limited `POST /api/scan/bulk` (max 5 domains) + `/bulk-check` Agency Multi-Domain Lead Magnet UI + nav/sitemap links + tests.
  - `T-021`: Add `smoke` and `outreach` subcommands to `scripts/grok-ops.mjs` with tests, sync `GROK_TASKS.md`, `LAUNCH_KIT.md`, `CHAT.md` (`M-0006`), `HANDOFF.md`, `LEDGER.md`, run full QA + screenshots + PR #4 (`brief-change-approved`) green CI for Grok Bot taste review & merge.
- Exit criteria:
  - [x] `/signup?plan=growth` displays selected plan summary and launches Stripe Checkout automatically after signup (falling back cleanly when Stripe is unconfigured)
  - [x] `/signup?domain=example.com` auto-adds and scans the domain immediately after signup, and Resend welcome email dispatches non-blockingly when configured
  - [x] `POST /api/scan/bulk` enforces max-5 limit, rate limiting, and SSRF validation; `/bulk-check` renders cleanly on desktop and mobile with zero console errors
  - [x] `scripts/grok-ops.mjs smoke` and `outreach` pass automated tests and produce truthful, CAN-SPAM compliant drafts from real audit failures
  - [x] PR #4 passes `ci` and `agent-docs-check` green with 1440px/390px screenshots attached for Grok Bot review & merge
- Risks and dependencies: Public bulk scan runs up to 5 scans in parallel; keep rate limits strict (10 req / 15 min / IP) and enforce per-check timeouts so server load stays bounded.

