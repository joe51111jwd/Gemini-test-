# CHECKLIST

Tick boxes as you finish each item, in the same commit as the work. Do not tick what you did not verify.

**Rules for this file**
- Add task-specific checklists under "Task checklists" for every board card. Give each item an ID (for example `C-012`) so board cards can link to it.
- Never claim a task or the project is done with unticked boxes unless each one has a written reason next to it (for example `- [ ] N/A: no database in this project`).
- If an item is not applicable, say why. Do not silently delete items.

## 0. Session cadence
Do these every session, not once.

**Session start (before any coding)**
- [x] Read `CHAT.md`. Review the Open threads index.
- [x] Answer or acknowledge every open message to you or to `@all` (resolved seeded `M-0001` and posted `M-0002`).
- [x] If a question for James blocks work, put or update a card on `BOARD.md` in Blocked, with the message id (none blocking after interview answers).

**Between tasks (after finishing a BOARD card, before picking the next)**
- [x] Re-read `CHAT.md` for new messages.
- [x] Answer or acknowledge anything new to you or `@all`.
- [x] Update the Open threads index if status changed.

**Before opening a PR**
- [x] Re-read `CHAT.md` and answer or acknowledge open messages to you or `@all`.

**End of session**
- [x] Re-read `CHAT.md`. Answer remaining open messages to you or `@all`.
- [x] Update the Open threads index.
- [x] Archive resolved threads if `CHAT.md` is over about 300 lines (N/A: `CHAT.md` is 96 lines).
- [x] Point to open threads in `HANDOFF.md`.

**Conversation log (every session where James talked to you)**
- [x] Session start: read the top of `CONVERSATIONS.md` and the 3 most recent entries (none existed prior to this session).
- [x] Create your entry from `docs/conversations/TEMPLATE.md` once James gives the first real instruction, and add its line to the top of `CONVERSATIONS.md`.
- [x] As he states decisions, corrections, or points at links, files, people, or products, add them with his wording quoted. Do not wait for the end.
- [x] Before opening or updating a PR: entry is current and linked to the PR.
- [x] End of session: entry is finished (what he asked, what he referred to, decisions, what was done, open questions, glossary). No secrets (use `[REDACTED: what]`).
- [x] `HANDOFF.md` lists the entry under "Recent conversations".

## 1. Project setup
Done once, early. Fill what applies.

**Repo hygiene**
- [x] Brief is `Status: LOCKED` with conflict check resolved (v1 locked on 2026-12-10 per D-002)
- [x] `PLAN.md` and `BOARD.md` seeded from the brief
- [ ] `main` is protected: PR required, CI must pass (Assigned to Grok bot `G-008` or repo admin on GitHub)
- [x] Labels exist: `skip-ledger`, `brief-change-approved` (verified via `gh label list`)
- [x] `.gitignore` covers deps, build output, env files, OS and editor junk
- [x] `.env.example` lists every env var by name with no real values
- [x] `README.md` explains what it is, how to install, run, test, deploy
- [x] `LICENSE` chosen (MIT)

**Tooling**
- [x] Package manager and runtime version pinned (`.nvmrc`, `package-lock.json` committed)
- [x] Linter and formatter configured, with one command to run both (`npm run check`)
- [x] Test runner configured, with at least one passing test (`npm test`: 16/16 passing)
- [x] Type checking on (`tsc --noEmit` strict mode)
- [x] CI runs lint, tests, and build on every PR (`.github/workflows/ci.yml`)
- [ ] `agent-docs-check` workflow is passing (Checked live on GitHub right after PR creation)
- [x] Secrets live in the host's secret store, not in the repo (`render.yaml`, `.env.example`)
- [x] `HANDOFF.md` key facts filled in (commands, env var names, URLs)

## 2. Per-task loop
Copy this under "Task checklists" for each board card, or follow it in your head and tick the card's items.

- [x] **Understand:** card is in In Progress, traces to a milestone and the brief, acceptance criteria are clear.
- [x] **Plan:** steps and files tracked per board card in Section 5.
- [x] **Branch:** worked exclusively on feature branch `feat/deliverpulse-mvp`.
- [x] **Implement:** modular files (< 300 lines each), strict TypeScript, zero unrelated edits.
- [x] **Test:** unit + integration + live DNS smoke + live server E2E + browser visual QA.
- [x] **Review your diff:** verified zero secrets, zero em/en dashes, zero stray files.
- [x] **Docs:** updated `README.md`, `.env.example`, `HANDOFF.md`, `DECISIONS.md`, `GROK_TASKS.md`.
- [x] **Chat:** resolved `M-0001`/`M-0002`, posted `M-0003` handoff to `@grok-bot`.
- [x] **Conversation log:** updated `docs/conversations/2026-12-10-antigravity-deliverpulse-bootstrap.md`.
- [x] **Board:** moved `T-001`..`T-009` to Done.
- [x] **Ledger:** appended Entry 002 and Entry 003.
- [x] **Commit and PR:** opening PR from `feat/deliverpulse-mvp` into `main`.

## 3. Definition of done
Before you say "done", "finished", or "complete", all of these are true:

- [x] Every acceptance criterion on the card is met, and you checked each one
- [x] The work matches `PROJECT_BRIEF.md` (no conflicts, no scope creep)
- [x] Tests pass, lint passes, build passes. Evidence (command and output summary) is in the PR and LEDGER
- [x] New behavior has tests, including failure and edge cases (SSRF, forged Stripe sig, >10 SPF lookups, 502 webhook, 401/503 admin API, plan quotas)
- [x] You ran it for real (live DNS scans on `google.com`/`stripe.com`/`github.com`, live server E2E + `grok-ops.mjs`, and live browser QA on desktop & mobile)
- [x] No placeholder, mock, or fake data is presented as real (`mrrUsd: 0` when no active paid Stripe subs)
- [x] No secrets, debug logs, commented-out code, or stray TODOs without a card
- [x] Docs match the code: README, `.env.example`, `HANDOFF.md`
- [x] `BOARD.md` and this checklist are up to date
- [x] `CHAT.md` checked; open messages answered or acknowledged; Open threads index current
- [x] Conversation entry written or updated in `docs/conversations/` and indexed in `CONVERSATIONS.md`
- [x] `LEDGER.md` entry appended, `HANDOFF.md` rewritten (including open chat threads)
- [x] All boxes above are ticked, or each unticked one has a written reason

## 4. Pre-merge and release
- [ ] CI is green, including `agent-docs-check` (Verified live via `gh pr checks` once PR opens)
- [x] `CHAT.md` checked and messages to you or `@all` answered or acknowledged
- [x] Conversation entry is current and linked from the PR
- [x] PR description says what, why, how it was tested, and links the board cards (`T-001`..`T-009`)
- [x] No unresolved review comments
- [x] Brief locked from DRAFT on base branch (initial lock v1 per D-002; base branch had `Status: DRAFT`)
- [x] Migrations reviewed and reversible/idempotent (versioned SQLite `schema_migrations` table; rollback plan in `HANDOFF.md`)
- [x] New env vars documented in `.env.example`, `render.yaml`, `GROK_TASKS.md`, and `HANDOFF.md`
- [x] Version set to `1.0.0` in `package.json`
- [ ] Deployed to staging or preview and smoke tested (Owned by Grok bot via `GROK_TASKS.md` Phase 1 `G-003`..`G-007`)
- [ ] Production deploy done, smoke tested, monitoring checked (Owned by Grok bot via `GROK_TASKS.md` Phase 1 `G-003`..`G-007`)
- [x] Milestone exit criteria in `PLAN.md` checked off (M0-M4)
- [x] Rollback steps known and written in `HANDOFF.md`

## 5. Task checklists

### T-001: Complete first-run bootstrap, resolve conflicts, lock brief v1, and seed docs (milestone M0)
- [x] C-001 Complete boot order and interview James for missing goals, Grok bot protocol, and brief rules
- [x] C-002 Update `AGENTS.md`, `RULES.md`, `BRIEF_CHANGES.md`, and `DECISIONS.md` (D-002..D-005)
- [x] C-003 Draft and lock `PROJECT_BRIEF.md` v1 with complete Conflict Check table resolved
- [x] C-004 Write `PLAN.md`, seed `BOARD.md`, and add task checklists to `CHECKLIST.md`
- [x] C-005 Resolve `CHAT.md` `M-0001` and log initial conversation entry in `docs/conversations/` + `CONVERSATIONS.md`

### T-002: Set up Node 22 + TypeScript + ESLint + Prettier + SQLite + CI + deploy manifests (milestone M0)
- [x] C-006 Pin `.nvmrc` (`22`), `package.json`, `tsconfig.json`, and lockfile
- [x] C-007 Configure ESLint, Prettier, `npm run check`, and `node:test`
- [x] C-008 Add `.env.example`, `.gitignore`, `LICENSE`, `Dockerfile`, `render.yaml`, `fly.toml`, and `.github/workflows/ci.yml`
- [x] C-009 Implement app skeleton + `/api/health` + passing health test

### T-003: Build core DeliverPulse DNS, SPF/DKIM/DMARC/MX/MTA-STS/BIMI, and SSL scanner engine with tests (milestone M1)
- [x] C-010 Implement strict FQDN validation and SSRF/private-IP guard
- [x] C-011 Implement SPF analyzer with recursive RFC 7208 10-lookup counter
- [x] C-012 Implement DMARC, DKIM selector probe, MX provider detector, MTA-STS, BIMI, and SSL/TLS expiry checks
- [x] C-013 Implement deterministic 0-100 scoring, A+..F grading, and copy-paste DNS fix generator
- [x] C-014 Pass unit tests (happy, warning, failure, SSRF, timeout) and live scan of real domains

### T-004: Implement SQLite schema migrations and data repositories (milestone M2)
- [x] C-015 Implement `node:sqlite` connection manager (WAL mode, foreign keys) and versioned migrations
- [x] C-016 Implement typed repositories for users, sessions, domains, scan snapshots, alert channels, alert events, and analytics events
- [x] C-017 Pass repository unit tests on isolated temp/memory SQLite databases

### T-005: Implement self-serve auth, plan limits, rate limiting, and Stripe Checkout/Portal/Webhook billing (milestone M2)
- [x] C-018 Implement scrypt password hashing, HMAC HttpOnly cookie sessions, and Growth/Agency API keys
- [x] C-019 Implement plan catalog (Free/Starter/Growth/Agency) quota enforcement and IP rate limiter
- [x] C-020 Implement Stripe Checkout Session, Billing Portal, and raw-body HMAC-verified webhook handler
- [x] C-021 Pass auth, quota, rate-limit, and Stripe webhook signature integration tests

### T-006: Implement scheduled domain monitor worker, snapshot differ, and multi-channel alert dispatcher (milestone M2)
- [x] C-022 Implement snapshot differ (score drop, record mutation, SSL expiry thresholds)
- [x] C-023 Implement alert dispatcher (Resend email, Slack, Discord, HMAC JSON webhook) with explicit error logging
- [x] C-024 Implement background monitor scheduler and `npm run check-due` CLI
- [x] C-025 Pass monitor diffing, alerting, and error-handling tests

### T-007: Build DeliverPulse conversion landing page, live scanner, shareable reports, SEO guides, and customer dashboard (milestone M3)
- [x] C-026 Build design system (`public/styles.css`) following editorial engineering aesthetics with zero cliché tropes
- [x] C-027 Build landing page `/`, interactive instant scanner, copy-paste fixes, transparent pricing, and JSON-LD
- [x] C-028 Build permanent shareable `/report/:domain`, `/api/badge/:domain.svg`, `/robots.txt`, `/sitemap.xml`, and 3 SEO guides
- [x] C-029 Build `/signup`, `/login`, and authenticated `/dashboard` (domains, bulk CSV, diffs, alerts, export, API keys, Stripe billing)

### T-008: Build Grok Bot Admin Ops API, CLI, GROK_TASKS.md (<= 100 USD budget + playbooks), and CHAT.md handoff (milestone M3)
- [x] C-030 Implement `ADMIN_API_KEY`-protected `/api/admin/metrics`, `/api/admin/audit-batch`, `/api/admin/run-monitors`
- [x] C-031 Build `scripts/grok-ops.mjs` CLI helper for Grok bot automation
- [x] C-032 Write complete `GROK_TASKS.md` (<= 100 USD budget ledger, Phase 1 launch, Phase 2 daily growth, Phase 3 10k MRR scaling, strict security rules)
- [x] C-033 Post structured handoff message to `@grok-bot` in `CHAT.md`

### T-009: Run full QA, live browser verification, update framework docs, open PR, and verify green CI (milestone M4)
- [x] C-034 Run full `npm run check` (`lint`, `format:check`, `typecheck`, `test`, `build`) and capture output
- [x] C-035 Run live server, test real live DNS scan, CLI E2E, and visual browser QA (desktop 1280x900 + mobile 390x844; fixed favicon 404 and mobile placeholder)
- [x] C-036 Verify zero secrets, zero fake data, zero em/en dashes in docs/copy
- [x] C-037 Update `README.md`, `HANDOFF.md`, `LEDGER.md`, `BOARD.md`, `CHECKLIST.md`, `CHAT.md`, `CONVERSATIONS.md`, and conversation entry
- [x] C-038 Push branch, open PR, and confirm GitHub Actions (`ci` + `agent-docs-check`) pass green (PR #1 merged `e083113`)

### T-010: DMARC aggregate XML (rua) report ingestion and parser (post-v1)
- [ ] C-039 Backlog item (deferred after v1 launch)

### T-011: Add DNSBL/RBL IP blacklist checks for MX/apex hosts with false-positive filtering and tests (milestone M5)
- [x] C-040 Implement `src/scanner/dnsbl-check.ts` querying SpamCop, Barracuda, and SORBS while filtering `127.255.255.*` query-refused codes
- [x] C-041 Wire DNSBL check into `scanDomain` (100-point scale preserved) and add unit tests for listed, clean, and refused cases

### T-012: White-label custom CNAME domain support for Agency client portals (post-v1)
- [ ] C-042 Backlog item (deferred after v1 launch)

### T-013: Log CR-001, bump PROJECT_BRIEF.md to v2, and seed M5 customer acquisition cards (milestone M5)
- [x] C-043 Record CR-001 in `BRIEF_CHANGES.md` and bump `PROJECT_BRIEF.md` to Version 2
- [x] C-044 Add Milestone M5 to `PLAN.md`, seed `BOARD.md`, and update conversation log

### T-014: Build 1-command Stripe setup CLI and run real 50-domain SaaS benchmark scan (milestone M5)
- [x] C-045 Build `scripts/stripe-setup.mjs` (idempotent Products, Prices, Billing Portal, Webhook setup) + dry-run test
- [x] C-046 Build `scripts/run-benchmark.mjs` and run live scan across 50 real B2B SaaS domains into `src/web/benchmark-data.json` (4.4s via DoH)

### T-015: Ship /benchmarks, /alternatives/mxtoolbox, /alternatives/easydmarc, print-ready client PDF reports, and conversion upgrades (milestone M5)
- [x] C-047 Render `/benchmarks` empirical 2026 report page with real aggregate findings and full table
- [x] C-048 Render `/alternatives/mxtoolbox` and `/alternatives/easydmarc` comparison SEO pages + update `/sitemap.xml` and nav
- [x] C-049 Add print-ready executive client PDF stylesheet + Print PDF button + 1-field quick monitor capture CTA on `/report/:domain` and Agency ROI callout on `/`

### T-016: Author LAUNCH_KIT.md, upgrade GROK_TASKS.md & CHAT.md M-0004, QA, PR #2, and merge (milestone M5)
- [x] C-050 Write `LAUNCH_KIT.md` with Show HN, Product Hunt, directory listings, 7-day X calendar using real 50-domain benchmark stats, and compliant outreach templates
- [x] C-051 Update `GROK_TASKS.md` (1-command Stripe setup + launch kit pointers) and post `CHAT.md` `M-0004`
- [x] C-052 Run `npm run check`, live browser QA (zero console errors across desktop & mobile), zero-dash/zero-secret audit, open PR #2 (`brief-change-approved`), verify green CI, and merge to `main`

### T-017: v1.2 Design & Taste Upgrade before Show HN / Product Hunt (milestone M5)
- [x] C-053 Apply the 8-point Design & Taste Upgrade Brief in `CHAT.md` `M-0005` (Inter Tight + JetBrains Mono, chalk #F7F7F7 + single accent #0D6B5E, product-as-hero studio report card, localized grain gradient, 4-col hairline grid, 6px/12px radii, dark ops benchmark band + ticker, tightened 4-bullet pricing + pulse wordmark, report page score ring + SPF meter + sticky CTA + per-report PNG OG images)
- [x] C-054 Serve `/.well-known/mta-sts.txt` (`mode: testing`, `mx: feedback-smtp.us-east-1.amazonses.com`, `mx: *.amazonses.com`) so `mta-sts.getdeliverpulse.com` lifts own-domain score >= 90
- [x] C-055 Run `npm run check` (20/20 tests passing), capture and attach desktop (1440) and mobile (390) screenshots of `/`, `/benchmarks`, `/report/github.com` + OG PNGs in `docs/screenshots/`, zero-dash/zero-secret audit, green CI on PR #4

### T-018: Log CR-002, bump PROJECT_BRIEF.md to v3, add Milestone M6 to PLAN.md, and seed M6 cards (milestone M6)
- [x] C-056 Record CR-002 in `BRIEF_CHANGES.md` and bump `PROJECT_BRIEF.md` to Version 3
- [x] C-057 Add Milestone M6 to `PLAN.md` and seed `BOARD.md` + `CHECKLIST.md`

### T-019: Fix /signup?plan= direct Stripe Checkout handoff, auto ?domain= onboarding, and Resend welcome email (milestone M6)
- [x] C-058 Render selected plan banner & dynamic CTA on `/signup?plan=starter|growth|agency` and auto-launch `POST /api/billing/checkout` right after signup
- [x] C-059 Auto-add and scan `?domain=` right after signup before redirecting to `/dashboard` (or Stripe Checkout)
- [x] C-060 Send non-blocking Resend welcome email on signup when `RESEND_API_KEY` is configured + automated tests

### T-020: Ship free 5-domain Agency Bulk Checker (/bulk-check + POST /api/scan/bulk) with tests (milestone M6)
- [x] C-061 Implement rate-limited `POST /api/scan/bulk` (max 5 domains, SSRF-safe, sorted worst-first, real `dnsLookups` mapping)
- [x] C-062 Render `/bulk-check` Agency Bulk Audit page + `public/bulk-scanner.js` + nav/footer/sitemap links + automated tests

### T-021: Add smoke & outreach commands to scripts/grok-ops.mjs with CLI E2E tests (milestone M6)
- [x] C-063 Add `smoke` and `outreach` subcommands to `scripts/grok-ops.mjs` + real CLI E2E tests (`test/grok-ops.test.ts`)
- [x] C-064 Sync `GROK_TASKS.md`, `LAUNCH_KIT.md`, `README.md`, `CHAT.md` (`M-0006`), `HANDOFF.md`, `LEDGER.md` (Entry 007), and conversation log

### T-022: Agency multi-domain workflows and multi-seat team access (milestone M5)
- [ ] C-065 Client groups/tags over monitored domains, with per-client Slack channel routing and bulk pause/resume/delete
- [ ] C-066 Multi-seat workspaces: invite teammates by email, owner/member roles, seat checks for Agency and Scale
- [ ] C-067 Tests for group routing and seat permissions, `npm run check` green

### T-023: Upmarket pricing pivot to Pro 149 / Agency 399 / Scale 799 USD (milestone M5)
- [x] C-068 New live Stripe monthly prices on existing products, products renamed, Billing Portal switched to new prices
- [x] C-069 `src/plans.ts` limits and copy, landing, dashboard, alternatives pages, gating copy, `stripe-setup.mjs`, tests, `LAUNCH_KIT.md`
- [x] C-070 `npm run check` green, CHAT.md M-0007, CR-003 logged
