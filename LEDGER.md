# LEDGER

Append-only session log. This is the project's memory.

**Rules**
- Add a new entry at the **bottom** at the end of every session. Newest last.
- Never edit, reorder, or delete an old entry. If an old entry was wrong, add a new entry that corrects it and references the old one by number.
- One entry per session. Be specific: file paths, command names, error messages. No vague summaries.
- Never put secrets or real personal data here.

## Entry template (copy this, do not edit this block)

```
### Entry NNN
- Date: YYYY-MM-DD HH:MM TZ
- Agent: tool and name (for example "Claude Code", "Cursor agent", "Codex")
- Goal: one line, plus board card IDs
- What changed:
  - path/to/file: what and why
- Decisions (and why):
  - decision, reason, alternatives rejected (also add to DECISIONS.md if lasting)
- Problems:
  - what went wrong, what you tried, current state (or "none")
- Brief conflicts or change requests: none, or reference to BRIEF_CHANGES.md item
- Next step: the single most useful thing the next session should do
```

## Entries

### Entry 001
- Date: 2026-12-05 00:00 America/New_York
- Agent: agent-framework template
- Goal: Bootstrap agent framework
- What changed:
  - Framework docs added (AGENTS.md, HANDOFF.md, LEDGER.md, CHECKLIST.md, RULES.md, BOARD.md, PLAN.md, PROJECT_BRIEF.md, DECISIONS.md, BRIEF_CHANGES.md, CHAT.md).
- Decisions (and why):
  - D-001: use repo docs for session continuity.
- Problems:
  - none
- Brief conflicts or change requests: none
- Next step: run the first-run bootstrap in AGENTS.md and lock the brief with the user.

### Entry 002
- Date: 2026-12-10 15:26 America/New_York
- Agent: Antigravity
- Goal: T-001 Complete first-run bootstrap, resolve conflicts, lock brief v1, and seed docs (M0)
- What changed:
  - AGENTS.md, RULES.md, BRIEF_CHANGES.md: applied D-002 per James's instruction ("dont require approval. remove that") and added GROK_TASKS.md to file map.
  - DECISIONS.md: recorded D-002 (autonomous brief locking), D-003 (DeliverPulse business model), D-004 (Node 22 + TS + Express 5 + node:sqlite + Stripe + Resend stack), D-005 (GROK_TASKS.md + CHAT.md + Admin Ops API protocol).
  - PROJECT_BRIEF.md: drafted and locked v1 with all 6 conflict check items resolved.
  - PLAN.md, BOARD.md, CHECKLIST.md: derived M0-M4 milestones and cards T-001..T-012.
  - CHAT.md: resolved seeded M-0001 and posted M-0002 to @grok-bot.
  - CONVERSATIONS.md and docs/conversations/2026-12-10-antigravity-deliverpulse-bootstrap.md: logged full interview and decisions.
  - HANDOFF.md: removed template placeholders with current M0 state.
- Decisions (and why):
  - Selected DeliverPulse (B2B email deliverability and DNS/SSL monitoring SaaS, 0/29/79/199 USD/mo) for zero per-scan API cost, >95% margin, <= 100 USD startup budget, and free-report viral wedge for the Grok bot.
- Problems:
  - none
- Brief conflicts or change requests: none (v1 conflict check fully resolved)
- Next step: execute T-002 (Node 22 + TypeScript + ESLint + Prettier + CI + deploy manifests).

### Entry 003
- Date: 2026-12-10 15:49 America/New_York
- Agent: Antigravity
- Goal: Complete DeliverPulse v1 build, QA, and Grok Bot operational handoff (T-002..T-009, Milestones M0-M4)
- What changed:
  - Tooling & Deploy (T-002): `.nvmrc`, `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.test.json`, `eslint.config.mjs`, `.prettierrc`, `LICENSE`, `.env.example`, `.gitignore`, `Dockerfile`, `render.yaml`, `fly.toml`, `.github/workflows/ci.yml`, `src/config.ts`, `src/app.ts`, `src/server.ts`.
  - Scanner Engine (T-003): `src/scanner/{types,validate,spf-check,dmarc-dkim-check,mx-transport-check,ssl-check,index}.ts`, `scripts/smoke-dns.mjs`, `test/scanner.test.ts`. Fixed real-world UDP DNS TXT truncation by configuring dedicated EDNS0/TCP-capable public resolvers (`1.1.1.1`, `8.8.8.8`, `9.9.9.9`) with system fallback.
  - Database & Plans (T-004): `src/plans.ts`, `src/db/{types,connection,users-repo,domains-repo,alerts-analytics-repo,index}.ts`, `test/db.test.ts`.
  - Auth & Stripe Billing (T-005): `src/auth/crypto.ts`, `src/middleware/{auth,rate-limit}.ts`, `src/billing/stripe-service.ts`, `src/routes/{auth,billing}.ts`, `test/auth-billing.test.ts`.
  - Monitoring & Alerting (T-006): `src/worker/{differ,alerter,monitor-runner,run-once}.ts`, `src/routes/{domains,channels}.ts`, `test/monitor-alerts.test.ts`.
  - Web UI, Shareable Reports & SEO (T-007): `public/{styles.css,scanner.js,dashboard.js}`, `src/web/{html,landing,report-and-guides,auth-dashboard}.ts`, `src/routes/pages.ts`, `test/web-pages.test.ts`. Added inline SVG favicon + `/favicon.ico` 204 route and shortened mobile placeholder after live browser QA.
  - Grok Ops & Playbook (T-008): `src/routes/admin.ts`, `scripts/grok-ops.mjs`, `test/admin-ops.test.ts`, `GROK_TASKS.md`, `CHAT.md` (`M-0003`).
  - Docs & QA (T-009): `README.md`, `PLAN.md`, `BOARD.md`, `CHECKLIST.md`, `HANDOFF.md`, `docs/conversations/2026-12-10-antigravity-deliverpulse-bootstrap.md`.
- Decisions (and why):
  - Removed `tsx`/`esbuild` in favor of `tsc -p tsconfig.test.json && node --test` so `npm ci` runs with zero install-script warnings and tests exact compiled JS output.
  - Switched live DNS resolver to dedicated `dns.Resolver` (`1.1.1.1`/`8.8.8.8`/`9.9.9.9`) with system fallback after live smoke test caught stub resolver truncating >512B TXT records on `google.com` and `stripe.com`.
- Problems:
  - Live DNS smoke test initially missed SPF on `google.com`/`stripe.com` due to OS stub UDP truncation; fixed with dedicated public resolver and verified (`google.com` 90/A, `stripe.com` 90/A, `github.com` 85/B catching 10/10 SPF lookups in 151-181 ms).
  - Live browser QA passed desktop (`1280x900`), mobile (`390x844`), `/report/github.com`, SVG badge (`170x22`), and `/guides/spf-10-lookup-limit`; caught `/favicon.ico` 404 (fixed) and mobile placeholder truncation (fixed). Note: sandboxed browser proxy returned 403 on `POST` to localhost, so POST flows (signup, `/api/scan`, `/api/domains`, CSV export, `grok-ops.mjs`) were verified directly against the live running server on port 3457 (all HTTP 200/201).
- Brief conflicts or change requests: none
- Next step: push `feat/deliverpulse-mvp`, open PR, confirm GitHub Actions CI passes green, then merge to `main` so `@grok-bot` executes `GROK_TASKS.md` Phase 1.

### Entry 004
- Date: 2026-12-10 21:19 America/New_York
- Agent: Antigravity
- Goal: Complete Milestone M5 Customer Acquisition Engine (T-011, T-013..T-016) after PR #1 merged (`e083113`)
- What changed:
  - Governance (T-013): `BRIEF_CHANGES.md` (`CR-001`), `PROJECT_BRIEF.md` (bumped to v2 per D-002), `PLAN.md` (Milestone M5), `BOARD.md`, `CHECKLIST.md`, `AGENTS.md`, `docs/conversations/2026-12-10-antigravity-deliverpulse-bootstrap.md`.
  - Scanner Accuracy & DNSBL (T-011, T-014): `src/scanner/dnsbl-check.ts` (SpamCop/Barracuda/SORBS checks with `127.255.255.*` query-refused filter), `src/scanner/index.ts` (upgraded primary live DNS resolver to Google DoH + Cloudflare DoH failover with c-ares fallback, cutting 50-domain live scan from 73s to 4.4s and fixing >512B TXT truncation on enterprise domains like Zendesk/HubSpot), `src/scanner/spf-check.ts` (RFC 7208 `%{...}` SPF macro handling), `test/scanner.test.ts` (18/18 tests passing).
  - Provisioning & Empirical Benchmark (T-014): `scripts/stripe-setup.mjs` (1-command idempotent Stripe Starter/Growth/Agency + Webhook + Billing Portal CLI, verified via `--dry-run`), `scripts/run-benchmark.mjs` -> live 50-domain dataset in `src/web/benchmark-data.json` (avg 91.5/100; 12% at 9-10 SPF lookups including GitHub, Vercel, PostHog, Webflow; 100% DMARC enforcement; 88% missing MTA-STS).
  - Acquisition & Conversion Web UI (T-015): `src/web/benchmarks-and-alternatives.ts` (`/benchmarks`, `/alternatives/mxtoolbox`, `/alternatives/easydmarc`), print-ready client PDF `@media print` styles + Print PDF button + 1-field quick monitor capture CTA on `/report/:domain`, Agency ROI callout on `/`, expanded `/sitemap.xml`, `test/web-pages.test.ts`.
  - Launch Kit & Handoff (T-016): `LAUNCH_KIT.md` (Show HN, Product Hunt, directory copy, 7-day benchmark X calendar, 3 CAN-SPAM compliant B2B outreach templates, daily prospect sources), updated `GROK_TASKS.md`, `CHAT.md` (`M-0004`), `README.md`, `HANDOFF.md`.
- Decisions (and why):
  - Switched live DNS primary resolver to DNS-over-HTTPS (Google + Cloudflare) after 50-domain live benchmark revealed c-ares UDP truncation on 36/50 enterprise domains with 30-50+ TXT records; DoH achieved 0 false-missing SPF and 16.5x faster bulk scans.
- Problems:
  - `create_trigger` tool failed with platform OAuth precondition error (`no valid offline grant for OAuth client`), so recurring check-in could not be scheduled automatically; noted plainly for James in handoff and reply.
  - Browser QA on DeliverPulse v1.1 (`http://localhost:3458`) passed ALL checks with ZERO console errors across `/`, `/benchmarks`, `/alternatives/mxtoolbox`, `/alternatives/easydmarc`, and `/report/github.com` on both desktop (`1280x900`) and mobile (`390x844`).
- Brief conflicts or change requests: CR-001 logged and applied per D-002 (PR #2 carries `brief-change-approved` label).
- Next step: `@grok-bot` executes `GROK_TASKS.md` Phase 1 (`G-002`..`G-009`) using `scripts/stripe-setup.mjs` and launches `LAUNCH_KIT.md` Day 1 (Show HN `/benchmarks`, X thread, daily audited agency/founder outreach) to acquire DeliverPulse's first paying B2B customers.

### Entry 005
- Date: 2026-12-10 21:38 America/New_York
- Agent: Antigravity
- Goal: Fix main branch-protection required CI check contexts (`ci`, `agent-docs-check`), land PR #2 (`ff635cd`), and complete Milestone M6 Conversion Funnel Hardening & Agency Bulk Lead Magnet (`T-017`..`T-020`, PR #3)
- What changed:
  - CI Branch Protection Fix (merged in PR #2 `ff635cd`): Added required aggregate jobs `ci` in `.github/workflows/ci.yml` and `agent-docs-check` in `.github/workflows/agent-docs-check.yml` so PRs legitimately satisfy `main` branch protection (`ci` and `agent-docs-check` required status checks) without bypassing policy. Marked `G-008` complete in `GROK_TASKS.md`.
  - Governance (`T-017`, `9450389`): Logged `CR-002` in `BRIEF_CHANGES.md`, bumped `PROJECT_BRIEF.md` to v3 (per D-002), added Milestone M6 to `PLAN.md`, seeded `BOARD.md` & `CHECKLIST.md`.
  - Paid Checkout & Activation Funnel (`T-018`, `58521cc`): Fixed a real conversion drop-off in `public/dashboard.js` and `src/web/auth-dashboard.ts` where `/signup?plan=starter|growth|agency` previously ignored `?plan=` and dropped paying prospects onto the Free dashboard. `/signup?plan=...` now renders the selected plan banner, updates the submit CTA dynamically, auto-adds & scans `?domain=` on signup, and auto-launches `POST /api/billing/checkout` right after account creation (with clean fallback if Stripe is unconfigured). Added non-blocking Resend welcome email (`src/worker/welcome-email.ts`) wired into `/api/auth/signup` with failure-resilience integration test in `test/auth-billing.test.ts`.
  - Agency 5-Domain Bulk Lead Magnet (`T-019`, `effab59`): Shipped rate-limited `POST /api/scan/bulk` (`src/routes/bulk-scan.ts`, max 5 domains, SSRF-safe, sorted worst-first) and `/bulk-check` (`src/web/bulk-check.ts`, `public/bulk-scanner.js`) targeting high-LTV Growth (79 USD/mo) and Agency (199 USD/mo) buyers; wired into navbar, footer, and `/sitemap.xml` with integration tests in `test/web-pages.test.ts`.
  - Grok Ops CLI Automation & Docs (`T-020`): Upgraded `scripts/grok-ops.mjs` with `smoke` (1-command `G-007` production verifier) and `outreach` (deterministic CAN-SPAM compliant founder/agency/devops outreach drafter filtering out healthy domains), verified via real CLI end-to-end tests (`test/grok-ops.test.ts`). Updated `GROK_TASKS.md`, `LAUNCH_KIT.md`, `README.md`, `CHAT.md` (`M-0005`), `HANDOFF.md`, `PLAN.md`, `BOARD.md`, `CHECKLIST.md`, and conversation entry.
- Decisions (and why):
  - Solved the `main` branch protection mismatch by adding explicit aggregate jobs named `ci` and `agent-docs-check` in workflow YAML rather than bypassing branch protection or modifying admin settings.
  - Kept public bulk scanning strictly capped at 5 domains and rate-limited (10 req / 15 min / IP) to prevent abuse while giving agencies immediate value and an upgrade trigger into 50-domain Growth / 250-domain Agency tiers.
- Problems:
  - Live E2E test against port 3459 caught a real field-name bug in `src/routes/bulk-scan.ts` (`spf.details.lookupCount` instead of `spf.details.dnsLookups`, which had shown `spfLookups: 0` on live domains). Fixed immediately and added explicit assertion `assert.equal(acmeBulk.spfLookups, 1)` in `test/web-pages.test.ts`.
  - Live browser QA on desktop (`1280x900`) and mobile (`390x844`) passed with 0 console errors and 0 horizontal overflow across `/`, `/bulk-check`, and `/signup?plan=agency&domain=stripe.com&email=ops@agency.io`, and caught two subtle copy/wrap polish issues ("15-min checks checks" duplication and mid-word wrap in `.raw-record`), both fixed cleanly in `src/web/auth-dashboard.ts`.
- Brief conflicts or change requests: CR-002 logged and applied per D-002 (PR #3 carries `brief-change-approved` label).
- Next step: Merge PR #3 cleanly to `main` once all 6 CI checks pass; `@grok-bot` executes `GROK_TASKS.md` Phase 1 (`G-002`..`G-007`, `G-009`) and `LAUNCH_KIT.md` Day 1 + daily `scripts/grok-ops.mjs outreach` loops to acquire DeliverPulse's first paying customers.
