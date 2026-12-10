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
- [ ] Re-read `CHAT.md` for new messages.
- [ ] Answer or acknowledge anything new to you or `@all`.
- [ ] Update the Open threads index if status changed.

**Before opening a PR**
- [ ] Re-read `CHAT.md` and answer or acknowledge open messages to you or `@all`.

**End of session**
- [ ] Re-read `CHAT.md`. Answer remaining open messages to you or `@all`.
- [ ] Update the Open threads index.
- [ ] Archive resolved threads if `CHAT.md` is over about 300 lines (`docs/chat-archive/YYYY-MM.md`).
- [ ] Point to open threads in `HANDOFF.md`.

**Conversation log (every session where James talked to you)**
- [x] Session start: read the top of `CONVERSATIONS.md` and the 3 most recent entries (none existed prior to this session).
- [x] Create your entry from `docs/conversations/TEMPLATE.md` once James gives the first real instruction, and add its line to the top of `CONVERSATIONS.md`.
- [x] As he states decisions, corrections, or points at links, files, people, or products, add them with his wording quoted. Do not wait for the end.
- [ ] Before opening or updating a PR: entry is current and linked to the PR.
- [ ] End of session: entry is finished (what he asked, what he referred to, decisions, what was done, open questions, glossary). No secrets (use `[REDACTED: what]`).
- [ ] `HANDOFF.md` lists the entry under "Recent conversations".

## 1. Project setup
Done once, early. Fill what applies.

**Repo hygiene**
- [x] Brief is `Status: LOCKED` with conflict check resolved (v1 locked on 2026-12-10 per D-002)
- [x] `PLAN.md` and `BOARD.md` seeded from the brief
- [ ] `main` is protected: PR required, CI must pass (Pending repo admin or Grok bot setting branch protection on GitHub; currently 404 unprotected)
- [x] Labels exist: `skip-ledger`, `brief-change-approved` (verified via `gh label list`)
- [x] `.gitignore` covers deps, build output, env files, OS and editor junk
- [x] `.env.example` lists every env var by name with no real values
- [ ] `README.md` explains what it is, how to install, run, test, deploy (updated in T-009)
- [x] `LICENSE` chosen (MIT)

**Tooling**
- [x] Package manager and runtime version pinned (`.nvmrc`, `package-lock.json` committed)
- [x] Linter and formatter configured, with one command to run both (`npm run check`)
- [x] Test runner configured, with at least one passing test (`npm test`)
- [x] Type checking on (`tsc --noEmit` strict mode)
- [x] CI runs lint, tests, and build on every PR (`.github/workflows/ci.yml`)
- [ ] `agent-docs-check` workflow is passing (verified when PR opens in T-009)
- [x] Secrets live in the host's secret store, not in the repo (`render.yaml`, `.env.example`)
- [x] `HANDOFF.md` key facts filled in (commands, env var names, URLs)

## 2. Per-task loop
Copy this under "Task checklists" for each board card, or follow it in your head and tick the card's items.

- [ ] **Understand:** card is in In Progress, traces to a milestone and the brief, acceptance criteria are clear. Ask if not.
- [ ] **Plan:** write the steps and files you will touch (in the card's checklist or the PR description). Check for existing code to reuse.
- [ ] **Branch:** work on a branch, not `main`.
- [ ] **Implement:** smallest change that meets the criteria. Match existing style. No unrelated edits.
- [ ] **Test:** add or update tests (bug fix means a test that failed first). Run tests, lint, type check. Keep the output.
- [ ] **Review your diff:** read `git diff` as a reviewer. Remove debug code, stray files, secrets.
- [ ] **Docs:** update README, `.env.example`, `HANDOFF.md`, `DECISIONS.md` where affected.
- [ ] **Chat:** re-read `CHAT.md` before you pick the next card or open a PR. Answer messages to you or `@all`.
- [ ] **Conversation log:** add anything new James said or referred to since the last update to your entry in `docs/conversations/`.
- [ ] **Board:** move the card, add follow-up cards.
- [ ] **Ledger:** append the entry.
- [ ] **Commit and PR** with a clear message and the PR template filled in.

## 3. Definition of done
Before you say "done", "finished", or "complete", all of these are true:

- [ ] Every acceptance criterion on the card is met, and you checked each one
- [ ] The work matches `PROJECT_BRIEF.md` (no conflicts, no scope creep)
- [ ] Tests pass, lint passes, build passes. Evidence (command and output summary) is in the PR or LEDGER
- [ ] New behavior has tests, including at least one failure or edge case
- [ ] You ran it for real (not only unit tests) where that is possible, and saw it work
- [ ] No placeholder, mock, or fake data is presented as real
- [ ] No secrets, debug logs, commented-out code, or stray TODOs without a card
- [ ] Docs match the code: README, `.env.example`, `HANDOFF.md`
- [ ] `BOARD.md` and this checklist are up to date
- [ ] `CHAT.md` checked; open messages to you or `@all` answered or acknowledged; Open threads index current
- [ ] Conversation entry written or updated in `docs/conversations/` and indexed in `CONVERSATIONS.md`
- [ ] `LEDGER.md` entry appended, `HANDOFF.md` rewritten (including open chat threads)
- [ ] All boxes above are ticked, or each unticked one has a written reason

## 4. Pre-merge and release
- [ ] CI is green, including `agent-docs-check`
- [ ] `CHAT.md` checked and messages to you or `@all` answered or acknowledged
- [ ] Conversation entry is current and linked from the PR
- [ ] PR description says what, why, how it was tested, and links the board card
- [ ] No unresolved review comments
- [ ] Brief unchanged, or the change was approved (label `brief-change-approved`)
- [ ] Migrations reviewed and reversible, or rollback plan written
- [ ] New env vars set in every environment, names added to `.env.example` and `HANDOFF.md`
- [ ] Version bumped and changelog updated, if the project has them
- [ ] Deployed to staging or preview and smoke tested (Owned by Grok bot via `GROK_TASKS.md` Phase 1)
- [ ] Production deploy done, smoke tested, monitoring checked (Owned by Grok bot via `GROK_TASKS.md` Phase 1)
- [ ] Milestone exit criteria in `PLAN.md` checked off
- [ ] Rollback steps known and written in `HANDOFF.md`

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
- [ ] C-010 Implement strict FQDN validation and SSRF/private-IP guard
- [ ] C-011 Implement SPF analyzer with recursive RFC 7208 10-lookup counter
- [ ] C-012 Implement DMARC, DKIM selector probe, MX provider detector, MTA-STS, BIMI, and SSL/TLS expiry checks
- [ ] C-013 Implement deterministic 0-100 scoring, A+..F grading, and copy-paste DNS fix generator
- [ ] C-014 Pass unit tests (happy, warning, failure, SSRF, timeout) and live scan of real domains

### T-004: Implement SQLite schema migrations and data repositories (milestone M2)
- [ ] C-015 Implement `node:sqlite` connection manager (WAL mode, foreign keys) and versioned migrations
- [ ] C-016 Implement typed repositories for users, sessions, domains, scan snapshots, alert channels, alert events, and analytics events
- [ ] C-017 Pass repository unit tests on isolated temp/memory SQLite databases

### T-005: Implement self-serve auth, plan limits, rate limiting, and Stripe Checkout/Portal/Webhook billing (milestone M2)
- [ ] C-018 Implement scrypt password hashing, HMAC HttpOnly cookie sessions, and Growth/Agency API keys
- [ ] C-019 Implement plan catalog (Free/Starter/Growth/Agency) quota enforcement and IP rate limiter
- [ ] C-020 Implement Stripe Checkout Session, Billing Portal, and raw-body HMAC-verified webhook handler
- [ ] C-021 Pass auth, quota, rate-limit, and Stripe webhook signature integration tests

### T-006: Implement scheduled domain monitor worker, snapshot differ, and multi-channel alert dispatcher (milestone M2)
- [ ] C-022 Implement snapshot differ (score drop, record mutation, SSL expiry thresholds)
- [ ] C-023 Implement alert dispatcher (Resend email, Slack, Discord, HMAC JSON webhook) with explicit error logging
- [ ] C-024 Implement background monitor scheduler and `npm run check-due` CLI
- [ ] C-025 Pass monitor diffing, alerting, and error-handling tests

### T-007: Build DeliverPulse conversion landing page, live scanner, shareable reports, SEO guides, and customer dashboard (milestone M3)
- [ ] C-026 Build design system (`public/styles.css`) following editorial engineering aesthetics with zero cliché tropes
- [ ] C-027 Build landing page `/`, interactive instant scanner, copy-paste fixes, transparent pricing, and JSON-LD
- [ ] C-028 Build permanent shareable `/report/:domain`, `/api/badge/:domain.svg`, `/robots.txt`, `/sitemap.xml`, and 3 SEO guides
- [ ] C-029 Build `/signup`, `/login`, and authenticated `/dashboard` (domains, bulk CSV, diffs, alerts, export, API keys, Stripe billing)

### T-008: Build Grok Bot Admin Ops API, CLI, GROK_TASKS.md (<= 100 USD budget + playbooks), and CHAT.md handoff (milestone M3)
- [ ] C-030 Implement `ADMIN_API_KEY`-protected `/api/admin/metrics`, `/api/admin/audit-batch`, `/api/admin/run-monitors`
- [ ] C-031 Build `scripts/grok-ops.mjs` CLI helper for Grok bot automation
- [ ] C-032 Write complete `GROK_TASKS.md` (<= 100 USD budget ledger, Phase 1 launch, Phase 2 daily growth, Phase 3 10k MRR scaling, strict security rules)
- [ ] C-033 Post structured handoff message to `@grok-bot` in `CHAT.md`

### T-009: Run full QA, live browser verification, update framework docs, open PR, and verify green CI (milestone M4)
- [ ] C-034 Run full `npm run check` (`lint`, `format:check`, `typecheck`, `test`, `build`) and capture output
- [ ] C-035 Run live server, test real live DNS scan and full user flow in browser subagent (desktop + mobile screenshots, zero console errors)
- [ ] C-036 Verify zero secrets, zero fake data, zero em/en dashes in docs/copy
- [ ] C-037 Update `README.md`, `HANDOFF.md`, `LEDGER.md`, `BOARD.md`, `CHECKLIST.md`, `CHAT.md`, `CONVERSATIONS.md`, and conversation entry
- [ ] C-038 Push branch, open PR, and confirm GitHub Actions (`ci` + `agent-docs-check`) pass green

### T-010: DMARC aggregate XML (rua) report ingestion and parser (post-v1)
- [ ] C-039 Backlog item (deferred after v1 launch)

### T-011: DNSBL/RBL IP blacklist lookup checks for MX hosts (post-v1)
- [ ] C-040 Backlog item (deferred after v1 launch)

### T-012: White-label custom CNAME domain support for Agency client portals (post-v1)
- [ ] C-041 Backlog item (deferred after v1 launch)
