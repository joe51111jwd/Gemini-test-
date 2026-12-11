# BOARD

Kanban board. The work queue for every agent.

**Card format (one line each)**

`- T-NNN | P0-P3 | owner | CHECKLIST ref | title (milestone)`

- **ID:** `T-NNN`, never reused.
- **Priority:** P0 drop everything, P1 must have for the milestone, P2 should have, P3 nice to have.
- **Owner:** agent or person name, or `unassigned`.
- **CHECKLIST ref:** the task checklist in `CHECKLIST.md` (for example `CHECKLIST.md#t-001`) or item IDs (`C-001..C-004`).
- **Milestone:** the `PLAN.md` milestone it belongs to (`M1`).

**Rules**
1. Take the **top card in Next**. Move it to In Progress and set yourself as owner before you start.
2. Never work on something that is not on the board. Add a card (and a checklist item) first.
3. Every card must trace to a milestone in `PLAN.md`. If it cannot, it is scope creep: park it in Backlog and tell the user.
4. Blocked cards get a reason and what unblocks them on an indented line below. If the blocker is a question for James in `CHAT.md`, include the message id.
5. Done cards get the commit or PR reference. Do not move a card to Done until the definition of done in `CHECKLIST.md` is met.
6. Keep Next ordered by priority, then by dependency. Limit Next to about 5 cards and In Progress to one per agent.
7. Never delete cards. Done cards stay, so the history survives. Archive to `LEDGER.md` if the list gets long.

## Backlog
<!-- Ideas and later work. Not yet committed. -->
- T-010 | P2 | unassigned | CHECKLIST.md#t-010 | DMARC aggregate XML (rua) report ingestion and parser (post-v1)

## Next
<!-- Ready to start, ordered. Top card is picked first. -->
- T-012 | P1 | antigravity | CHECKLIST.md#t-012 | White-label client portal (custom CNAME) for Scale + white-label client PDFs for Agency, per CHAT.md M-0007 (M5)
- T-022 | P1 | antigravity | CHECKLIST.md#t-022 | Agency multi-domain workflows + multi-seat team access, per CHAT.md M-0007 (M5)

## In Progress
<!-- One card per agent. -->

## Blocked
<!-- Format:
- T-0NN | P1 | owner | ref | title (M1)
  - Blocked by: reason. Unblocks when: condition.
-->

## Done
<!-- Format:
- T-0NN | P1 | owner | ref | title (M1) | PR #12 or commit abc1234, YYYY-MM-DD
-->
- T-001 | P1 | Antigravity | CHECKLIST.md#t-001 | Complete first-run bootstrap, resolve conflicts, lock brief v1, and seed docs (M0) | commit ebf719c, 2026-12-10
- T-002 | P1 | Antigravity | CHECKLIST.md#t-002 | Set up Node 22 + TypeScript + ESLint + Prettier + SQLite + CI + deploy manifests (M0) | commit d75571f, 2026-12-10
- T-003 | P1 | Antigravity | CHECKLIST.md#t-003 | Build core DeliverPulse DNS, SPF/DKIM/DMARC/MX/MTA-STS/BIMI, and SSL scanner engine with tests (M1) | commit 12ca333, 2026-12-10
- T-004 | P1 | Antigravity | CHECKLIST.md#t-004 | Implement SQLite schema migrations and data repositories (M2) | commit d707559, 2026-12-10
- T-005 | P1 | Antigravity | CHECKLIST.md#t-005 | Implement self-serve auth, plan limits, rate limiting, and Stripe Checkout/Portal/Webhook billing (M2) | commit 5afc296, 2026-12-10
- T-006 | P1 | Antigravity | CHECKLIST.md#t-006 | Implement scheduled domain monitor worker, snapshot differ, and multi-channel alert dispatcher (M2) | commit 103016c, 2026-12-10
- T-007 | P1 | Antigravity | CHECKLIST.md#t-007 | Build DeliverPulse conversion landing page, live scanner, shareable reports, SEO guides, and customer dashboard (M3) | commit 26c7393, 2026-12-10
- T-008 | P1 | Antigravity | CHECKLIST.md#t-008 | Build Grok Bot Admin Ops API, CLI, GROK_TASKS.md (<= 100 USD budget + playbooks), and CHAT.md handoff (M3) | commit 666af9e, 2026-12-10
- T-009 | P1 | Antigravity | CHECKLIST.md#t-009 | Run full QA, live browser verification, update framework docs, open PR, and verify green CI (M4) | PR #1, 2026-12-10
- T-013 | P1 | Antigravity | CHECKLIST.md#t-013 | Log CR-001, bump PROJECT_BRIEF.md to v2, and seed M5 customer acquisition cards (M5) | commit 37b8350, 2026-12-10
- T-011 | P1 | Antigravity | CHECKLIST.md#t-011 | Add DNSBL/RBL IP blacklist checks for MX/apex hosts with false-positive filtering and tests (M5) | commit 1977aed, 2026-12-10
- T-014 | P1 | Antigravity | CHECKLIST.md#t-014 | Build 1-command Stripe setup CLI (scripts/stripe-setup.mjs) and run real 50-domain SaaS benchmark scan (M5) | commit c37bc1f, 2026-12-10
- T-015 | P1 | Antigravity | CHECKLIST.md#t-015 | Ship /benchmarks, /alternatives/mxtoolbox, /alternatives/easydmarc, print-ready client PDF reports, and conversion upgrades (M5) | commit b374337, 2026-12-10
- T-016 | P1 | Antigravity | CHECKLIST.md#t-016 | Author LAUNCH_KIT.md with real benchmark copy & prospect pipeline, update GROK_TASKS.md & CHAT.md M-0004, QA, PR #2, and merge (M5) | PR #2 (ff635cd), 2026-12-10
- T-017 | P1 | Antigravity | CHECKLIST.md#t-017 | v1.2 Design & Taste Upgrade per CHAT.md M-0005 before Show HN / Product Hunt (M5) | PR #4, 2026-12-10
- T-018 | P1 | Antigravity | CHECKLIST.md#t-018 | Log CR-002, bump PROJECT_BRIEF.md to v3, add Milestone M6 to PLAN.md, and seed M6 cards (M6) | commit 9450389, 2026-12-10
- T-019 | P1 | Antigravity | CHECKLIST.md#t-019 | Fix /signup?plan= direct Stripe Checkout handoff, auto ?domain= onboarding, and Resend welcome email (M6) | commit 58521cc, 2026-12-10
- T-020 | P1 | Antigravity | CHECKLIST.md#t-020 | Ship free 5-domain Agency Bulk Checker (/bulk-check + POST /api/scan/bulk) with tests (M6) | commit effab59, 2026-12-10
- T-021 | P1 | Antigravity | CHECKLIST.md#t-021 | Add smoke & outreach commands to scripts/grok-ops.mjs with CLI E2E tests (M6) | PR #4, 2026-12-10
- T-023 | P1 | Grok Bot | CHECKLIST.md#t-023 | Upmarket pricing pivot to Pro 149 / Agency 399 / Scale 799 USD for 10k MRR (M5) | PR #5 (2a635e9), 2026-12-10
