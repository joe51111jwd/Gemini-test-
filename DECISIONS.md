# DECISIONS

Lightweight decision log (ADR style). Add an entry when you choose a library, pattern, schema, or approach that someone could reasonably question later. Newest at the bottom. Do not rewrite old entries: supersede them with a new one.

A decision may never contradict the locked `PROJECT_BRIEF.md`. If it needs to, raise a change request in `BRIEF_CHANGES.md` instead.

## Template

```
### D-NNN: short title
- Date: YYYY-MM-DD
- Status: Proposed | Accepted | Superseded by D-NNN
- Decided by: agent or human name
- Context: what forced a choice
- Decision: what we chose
- Why: the reasons
- Alternatives rejected: and why
- Consequences: what gets easier, what gets harder, what to revisit
```

## Log

### D-001: Use the agent framework docs for session continuity
- Date: 2026-12-10
- Status: Accepted
- Decided by: James Camarota
- Context: AI agents lose context between sessions.
- Decision: Keep state in repo docs (HANDOFF, LEDGER, BOARD, CHECKLIST, PLAN) and a locked PROJECT_BRIEF.
- Why: Docs in git survive any tool or session. Locking the brief prevents drift.
- Alternatives rejected: relying on chat history or tool memory.
- Consequences: every session must update the docs. CI enforces it.

### D-002: Remove human approval gate for locking and changing PROJECT_BRIEF.md
- Date: 2026-12-10
- Status: Accepted
- Decided by: James (recorded by Antigravity)
- Context: James wants an autonomous build-and-operate loop without manual approval pauses.
- Decision: Remove the requirement for explicit human approval before locking or updating `PROJECT_BRIEF.md` (James said: "dont require approval. remove that"). Keep the mandatory conflict check, `BRIEF_CHANGES.md` audit trail, `DECISIONS.md` logging, and PR workflow (`brief-change-approved` label on locked edits).
- Why: Unblocks continuous execution across agents (Antigravity + Grok bot) while preserving full traceability.
- Alternatives rejected: pausing before locking the brief or before every scope update.
- Consequences: Agents can lock and evolve the brief autonomously, so they must enforce conflict checks and strict honesty rules rigorously.

### D-003: Business model selection - DeliverPulse B2B Email Deliverability and DNS/SSL Monitoring SaaS
- Date: 2026-12-10
- Status: Accepted
- Decided by: Antigravity (delegated by James: "you pick whateer makes money")
- Context: Need a legal, high-margin, self-serve business runnable by a Grok bot with 100 USD starting funds and a realistic path to 10,000 USD MRR.
- Decision: Build **DeliverPulse**, a B2B SaaS providing an instant free Email Deliverability & DNS Health Scanner (SPF 10-lookup check, DMARC, DKIM, MX, MTA-STS, BIMI, SSL expiry) with copy-paste DNS fix generation, shareable public audit reports, and paid continuous monitoring + drift alerts (Free 0 USD, Starter 29 USD/mo, Growth 79 USD/mo, Agency 199 USD/mo).
- Why:
  1. Zero per-scan external API cost (uses standard DNS, TLS, HTTPS) -> >95% gross margin and fits comfortably inside 100 USD startup funds.
  2. Urgent B2B pain (Google/Yahoo/Microsoft sender enforcement breaks inbox delivery when SPF/DKIM/DMARC/SSL drifts).
  3. 100% self-serve fulfillment via Stripe Checkout, Stripe Customer Portal, and automated monitor worker.
  4. Built-in free viral wedge for the Grok bot: scan public B2B domains, surface real broken SPF/DMARC configs, share live `/report/:domain` fix links (value-first, zero spam), plus programmatic SEO guides and embeddable SVG badges.
  5. Path to 10k MRR requires only ~135 B2B accounts (e.g. 60 Starter + 55 Growth + 20 Agency = 10,065 USD MRR).
- Alternatives rejected:
  - AI wrapper / LLM-per-check SaaS: high variable API cost eats the 100 USD budget before revenue arrives.
  - Competitor pricing page scraper: brittle against Cloudflare WAF and requires costly headless browser/proxy infra.
  - Low-ticket consumer app (5 USD/mo): requires 2,000+ subscribers to reach 10k MRR.
- Consequences: Must build a genuinely accurate, RFC-aware DNS/TLS scanner with strict SSRF protection, zero mock data presented as real, and clear Grok bot launch/growth playbooks.

### D-004: Application stack - Node 22 + TypeScript + Express 5 + built-in node:sqlite + Stripe + Resend + Vanilla CSS/JS
- Date: 2026-12-10
- Status: Accepted
- Decided by: Antigravity
- Context: Needs low fixed cost (<= 10 USD/mo hosting), zero native build flakiness, strong type safety, fast tests, and one-click deployment for the Grok bot.
- Decision: Single-service TypeScript Node 22 monolith using Express 5, Node 22 built-in `node:sqlite` (WAL mode on persistent disk), official `stripe` SDK, Resend REST API over native `fetch` (plus Slack/Discord/HMAC webhooks), and server-rendered HTML + Vanilla CSS/JS frontend.
- Why: One container deploys anywhere (Render Blueprint, Fly.io, Railway) for ~7 USD/mo with zero external DB hosting bill, zero C++ native addon build failures, built-in `node:test`, and full static type safety.
- Alternatives rejected:
  - Next.js + separate Postgres + Redis + worker queue: unnecessary multi-service cost and ops complexity for an initial 100 USD launch.
  - `better-sqlite3`: requires native compilation across platforms; Node 22's built-in `node:sqlite` avoids it cleanly.
- Consequences: SQLite on a single persistent volume scales cleanly past 10k MRR for this workload; horizontal multi-region scaling later would migrate to Postgres/Turso.

### D-005: Grok bot coordination via GROK_TASKS.md + CHAT.md + authenticated Admin Ops API
- Date: 2026-12-10
- Status: Accepted
- Decided by: James + Antigravity
- Context: James configured a Grok bot to watch repo documents and execute real-world operational tasks (hosting, domain, Stripe config, spending the 100 USD budget, marketing, outreach).
- Decision: Maintain `GROK_TASKS.md` as the structured operational runbook/task queue with exact budget tracking (<= 100 USD) and checkbox status, coordinate async handoffs in `CHAT.md`, and expose `/api/admin/*` protected by `ADMIN_API_KEY` for live metrics and batch domain audits. Never store secrets in git (this repo is public).
- Why: Keeps builder work (Antigravity) and live ops/growth/spending (Grok bot) cleanly decoupled, auditable, and secret-safe.
- Alternatives rejected: storing credentials in repo docs (hard security violation on a public repo).
- Consequences: Grok bot must place all secrets strictly in the hosting provider's secret store and report only non-secret status/URLs/metrics back to `GROK_TASKS.md` and `CHAT.md`.

### D-006: Upmarket pricing with stable plan ids
- Date: 2026-12-10
- Decision: Reprice to Pro 149 / Agency 399 / Scale 799 USD per month by changing display names and limits only. Internal plan ids (`starter`, `growth`, `agency`) and env names (`STRIPE_PRICE_STARTER`, `STRIPE_PRICE_GROWTH`, `STRIPE_PRICE_AGENCY`) stay the same. New Stripe prices were added to the existing products instead of creating new products.
- Why: James asked for premium pricing to reach 10k MRR. Keeping ids avoids a DB migration, keeps existing subscriptions mappable, and keeps Render config compatible.
- Alternatives rejected: renaming plan ids (needs a migration and env rename); new Stripe products (duplicates the catalog and breaks Payment Link history).
- Consequences: the id `agency` now means the Scale tier and `growth` means the Agency tier. Old 29/79/199 USD prices remain in Stripe, unused.
