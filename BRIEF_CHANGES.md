# BRIEF CHANGES

The only way to change a LOCKED `PROJECT_BRIEF.md`.

## Process
1. Agent (or human) adds a Change Request below using the template, with conflicts checked.
2. Per James's 2026-12-10 instruction ("dont require approval. remove that", see `DECISIONS.md` D-002), human sign-off is not required to apply a Change Request. Set Status to `APPROVED` (with agent name, date, and reference to D-002).
3. Edit `PROJECT_BRIEF.md`, bump `Version`, add a row to its version history, and open a PR with the label `brief-change-approved`. CI fails brief edits without that label.
4. Add a LEDGER entry. Update `PLAN.md` and `BOARD.md` to match.

Never delete or rewrite old requests.

## Template

```
### CR-NNN: short title
- Status: PROPOSED | APPROVED | REJECTED
- Requested by: name, date
- Brief version affected: N
- Section(s): which part of the brief
- Current text: quote it
- Proposed text: exact replacement
- Why: the problem this solves
- Impact: plan, board, code, and cost effects
- Conflicts checked: does the change contradict anything else in the brief? (yes/no, details)
- Decided by: name, date (human only)
- Resulting version: N+1 (when applied)
```

## Requests

### CR-001: Add DNSBL blacklist checks, empirical 50-domain SaaS benchmark page, competitor SEO pages, print-ready client PDF reports, 1-click Stripe setup CLI, and LAUNCH_KIT.md
- Status: APPROVED (per D-002: James's 2026-12-10 autonomous brief rule)
- Requested by: Antigravity (prompted by James's 2026-12-10 directive: "dont ask anymore questions. just act. you need to get costmers"), 2026-12-10
- Brief version affected: 1
- Section(s): Section 3 (Scope), Section 6 (Success criteria), Section 9 (Version history)
- Current text: Section 3 lists 7 protocol checks (SPF, DMARC, DKIM, MX, MTA-STS, BIMI, SSL), 3 SEO guides, and Grok ops API without DNSBL blacklist checks, empirical benchmark landing page, competitor alternative pages, printable client PDF reports, or 1-click Stripe provisioning CLI.
- Proposed text: Add DNSBL/RBL IP blacklist check (with strict Spamhaus/resolver query-refused filtering to eliminate false positives), public empirical 2026 SaaS Deliverability Benchmark (`/benchmarks`) built from real live scans of 50 public B2B SaaS domains, high-intent competitor comparison SEO pages (`/alternatives/mxtoolbox`, `/alternatives/easydmarc`), print-ready client audit PDF view + 1-field quick monitor capture on reports, 1-command `scripts/stripe-setup.mjs` Stripe provisioning CLI for the Grok bot, and `LAUNCH_KIT.md` with ready-to-publish Show HN, Product Hunt, directory, X thread, and compliant B2B outreach assets.
- Why: Directly accelerates real customer acquisition once the Grok bot deploys live, closes high-ticket Agency/Growth deals (DNSBL + client PDFs), removes manual Stripe dashboard friction, and provides a high-leverage Hacker News / X viral launch magnet backed by real empirical data.
- Impact: Adds Milestone M5 (`T-011`, `T-013`..`T-016`) to `PLAN.md`, `BOARD.md`, and `CHECKLIST.md`; zero increase in fixed infrastructure cost (still <= 100 USD startup budget, 0 USD per-scan cost).
- Conflicts checked: No contradictions with existing brief sections, stack, or constraints. Zero fake data (benchmark stats come strictly from real live scans run by `scripts/run-benchmark.mjs`); zero secrets in git; strictly CAN-SPAM/X-ToS compliant outreach copy.
- Decided by: Antigravity (authorized under D-002), 2026-12-10
- Resulting version: 2

### CR-002: Add direct paid-plan Stripe checkout handoff on signup, free 5-domain Agency Bulk Checker (/bulk-check), welcome email activation, and grok-ops smoke + outreach automation
- Status: APPROVED (per D-002: James's 2026-12-10 autonomous brief rule)
- Requested by: Antigravity (executing James's 2026-12-10 directive: "dont ask anymore questions. just act. you need to get costmers"), 2026-12-10
- Brief version affected: 2
- Section(s): Section 3 (Scope), Section 6 (Success criteria), Section 9 (Version history)
- Current text: Public scanning supports single-domain checks (`POST /api/scan`), `/signup?plan=` redirects to Free `/dashboard` instead of continuing straight into Stripe Checkout, and `scripts/grok-ops.mjs` exposes `metrics`, `audit`, and `run-monitors`.
- Proposed text: Fix the paid-signup conversion funnel so `/signup?plan=starter|growth|agency` displays the selected plan and launches Stripe Checkout immediately after account creation (and auto-adds `?domain=` when arriving from a report); send a non-blocking Resend welcome email on signup when configured; ship a rate-limited free 5-domain Agency Bulk Checker (`/bulk-check` + `POST /api/scan/bulk`) converting agencies/MSPs directly into Growth (79 USD) and Agency (199 USD) plans; and extend `scripts/grok-ops.mjs` with `smoke` (1-command `G-007` production check) and `outreach` (deterministic CAN-SPAM compliant founder/agency/devops outreach drafter from live audit failures).
- Why: Eliminates a real paid-checkout drop-off leak on pricing CTA clicks, adds the highest-LTV agency multi-domain lead magnet, and automates `@grok-bot`'s production smoke test and daily prospect outreach generation.
- Impact: Adds Milestone M6 (`T-017`..`T-020`) to `PLAN.md`, `BOARD.md`, and `CHECKLIST.md`; zero additional infrastructure cost (stays within 100 USD cap and 0 USD per-scan cost).
- Conflicts checked: No contradictions with existing brief sections, stack, or constraints. Rate-limited public bulk endpoint (max 5 domains/call, SSRF-protected); strictly CAN-SPAM compliant outreach copy based solely on live scan results; zero secrets in git.
- Decided by: Antigravity (authorized under D-002), 2026-12-10
- Resulting version: 3

