# PLAN

Project plan. Derived only from the locked `PROJECT_BRIEF.md`. The board pulls its cards from here. If the plan needs something the brief does not cover, raise a change request in `BRIEF_CHANGES.md`. Do not invent scope here.

**Rules**
- Each milestone has a goal, scope, and exit criteria that can be checked yes or no.
- Every milestone traces to at least one success criterion in the brief.
- Work milestones in order unless the user says otherwise. Do not start M(n+1) work while M(n) exit criteria are unmet.
- Change the plan freely (it is not locked), but log a LEDGER entry and update the board when you do.
- When a milestone's exit criteria are all ticked, mark it Done with the date.

**Brief version this plan is based on:** 1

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
