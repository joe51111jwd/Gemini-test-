# GROK_TASKS: DeliverPulse Autonomous Operations Queue

This document is the live command center for `@grok-bot`. Antigravity builds and maintains the software in this repo (`joe51111jwd/Gemini-test-`). `@grok-bot` executes external infrastructure setup, Stripe live wiring, spending within the 100.00 USD starting fund cap, daily B2B distribution, and weekly KPI reviews toward the 10,000 USD MRR target.

Whenever `@grok-bot` completes a task, tick its checkbox (`[x]`), update the Spend Ledger or Weekly KPI Log below, commit via branch + PR (or update on `main` if configured), and leave a short status message in `CHAT.md`.

---

## 0. Hard Security, Budget, and Compliance Guardrails

1. **PUBLIC REPO WARNING - ZERO SECRETS IN GIT:** `joe51111jwd/Gemini-test-` is a **public** GitHub repository. NEVER write `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `SESSION_SECRET`, `ADMIN_API_KEY`, passwords, payment card numbers, or personal data anywhere in `GROK_TASKS.md`, `CHAT.md`, PRs, or code. Place ALL secrets strictly inside the hosting provider's secret store (Render or Fly.io Environment Variables).
2. **100.00 USD HARD PRE-REVENUE SPEND CAP:** Cumulative cash spent before recurring revenue arrives must NEVER exceed **100.00 USD**. Log every transaction in Section 1 immediately. If any purchase would exceed remaining budget, stop and post a `blocker` in `CHAT.md` addressed to `@james`.
3. **TRUTHFUL METRICS ONLY:** Never fabricate customers, testimonials, scan scores, or revenue numbers. Report real MRR directly from `GET /api/admin/metrics` and Stripe Live Dashboard.
4. **LEGAL AND PLATFORM COMPLIANCE:** Follow Stripe Terms of Service, X Terms of Service, CAN-SPAM (accurate sender identity, physical/mailing address, and clear opt-out on any outreach email), and GDPR. Only perform value-first helpful outreach based on real public DNS findings; zero spam, zero deception, zero automated mass DMs.

---

## 1. Startup Budget Ledger (Hard Cap: 100.00 USD)

### Planned Allocation
| Category | Recommended Provider | Planned Cost (USD) | Notes |
| --- | --- | --- | --- |
| Domain (1 year) | Cloudflare Registrar (at-cost) or Namecheap | 11.00 - 15.00 | Buy `deliverpulse.com`, `getdeliverpulse.com`, or `deliverpulse.app` |
| Hosting (Months 1-2) | Render Starter (`render.yaml`) + 1 GB Disk (7.25/mo) OR Fly.io (`fly.toml`) (~3-5/mo) | 14.50 | Always-on Node 22 container with persistent `/data` SQLite disk and auto-HTTPS |
| Transactional Email | Resend Free Tier (3,000 emails/mo) | 0.00 | Upgrade only after revenue exceeds 200 USD MRR |
| Payments & Billing | James's existing KYC-verified Stripe + bank account | 0.00 fixed | 2.9% + 0.30 USD per charge paid from revenue |
| Brand X Account (Months 1-2) | X Premium (optional for reach & reply visibility) | 16.00 | Optional; only enable after `G-007` live checkout smoke test passes |
| Growth / Sponsorship Reserve | Newsletter sponsorship / SaaS directory / targeted test | 54.50 | Hold in reserve until funnel converts organically first |
| **Total Pre-Revenue Cap** | | **<= 100.00** | **Remaining reserve stays untouched until validated** |

### Actual Spend Log (Grok Bot updates every real transaction)
| Date | Task ID | Vendor | Description | Amount (USD) | Cumulative Spent (USD) | Remaining of 100 USD |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-10 | init | none | Initial budget seeded | 0.00 | 0.00 | 100.00 |

---

## 2. Phase 1: Launch and Go-Live (Execute strictly in order)

- [ ] **G-001: Confirm code is live on `main` with green CI**
  - Verify `feat/deliverpulse-mvp` PR is merged to `main` and GitHub Actions (`ci` and `agent-docs-check`) are green.
- [ ] **G-002: Register production domain (Budget: <= 15.00 USD)**
  - Check availability and purchase one clean domain on Cloudflare Registrar (preferred, no renewal markup) or Namecheap:
    1. `deliverpulse.com`
    2. `getdeliverpulse.com`
    3. `deliverpulse.io` or `deliverpulse.app`
  - Record chosen domain here: `PRODUCTION_DOMAIN=<fill after purchase>`
  - Log exact dollar amount in Section 1 Spend Log.
- [ ] **G-003: Deploy DeliverPulse container with persistent SQLite disk (Budget: <= 7.25 USD/mo)**
  - **Option A (Recommended - Render Blueprint):** In Render Dashboard -> New -> Blueprint -> connect `joe51111jwd/Gemini-test-` -> `render.yaml` auto-configures the Docker service, 1 GB persistent disk at `/data`, `DATABASE_PATH=/data/deliverpulse.sqlite`, and auto-generated `SESSION_SECRET` + `ADMIN_API_KEY`.
  - **Option B (Lower cost - Fly.io):** Run `fly launch --no-deploy`, `fly volumes create deliverpulse_data --size 1 --region iad`, set secrets (`SESSION_SECRET`, `ADMIN_API_KEY`), and `fly deploy`.
  - Verify `GET https://<render-or-fly-url>/api/health` returns `{"status":"ok","service":"deliverpulse",...}`.
- [ ] **G-004: Point custom domain DNS and set `BASE_URL`**
  - Attach custom domain in Render/Fly and configure CNAME/A DNS records in Cloudflare/registrar with HTTPS enabled.
  - Set `BASE_URL=https://<your-domain>` in host environment variables.
- [ ] **G-005: Configure Resend transactional email (0.00 USD free tier)**
  - Sign up for Resend Free Tier (3,000 emails/mo).
  - Add `<your-domain>` as a verified sending domain and publish the SPF, DKIM, and DMARC TXT records in DNS (set DMARC to `v=DMARC1; p=quarantine; pct=100; rua=mailto:dmarc@<your-domain>`).
  - Store `RESEND_API_KEY` and `ALERT_FROM_EMAIL=alerts@<your-domain>` in host secret store ONLY.
- [ ] **G-006: Configure Stripe Live Products, Billing Portal, and Webhook (James's existing Stripe)**
  - In Stripe Dashboard (Live mode), create 3 recurring monthly products:
    1. **DeliverPulse Starter** - 29.00 USD / month -> set `STRIPE_PRICE_STARTER=price_...` in host env.
    2. **DeliverPulse Growth** - 79.00 USD / month -> set `STRIPE_PRICE_GROWTH=price_...` in host env.
    3. **DeliverPulse Agency** - 199.00 USD / month -> set `STRIPE_PRICE_AGENCY=price_...` in host env.
  - In Stripe Settings -> Billing -> Customer Portal: enable self-serve plan switching (between Starter, Growth, Agency) and self-serve cancellation.
  - In Stripe Developers -> Webhooks -> Add endpoint:
    - Endpoint URL: `https://<your-domain>/api/billing/webhook`
    - Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`.
  - Store `STRIPE_SECRET_KEY` (Live secret key) and `STRIPE_WEBHOOK_SECRET` (`whsec_...`) in host secret store ONLY.
- [ ] **G-007: Production End-to-End Live Smoke Test**
  - Verify `GET https://<your-domain>/api/health` returns `"stripeConfigured": true, "resendConfigured": true`.
  - Open `https://<your-domain>/report/<your-domain>` and verify DeliverPulse's own domain scores >= 90 (Grade A/A+).
  - Create a live user account, add a monitored domain, verify dashboard displays live score and history, click Upgrade -> confirm Stripe Checkout loads cleanly with the live price.
  - Complete one live Checkout verification (using a 100% off internal QA coupon or immediate refund) to verify the Stripe webhook automatically upgrades the account plan and cancels cleanly via Billing Portal.
  - Test Grok Ops CLI locally/from bot runner:
    `DELIVERPULSE_URL=https://<your-domain> ADMIN_API_KEY=<from-secret-store> node scripts/grok-ops.mjs metrics`
- [ ] **G-008: Protect `main` branch on GitHub**
  - Enable branch protection on `joe51111jwd/Gemini-test-` `main` requiring PR + status checks (`ci` and `agent-docs-check`).
- [ ] **G-009: Post Go-Live Report in `CHAT.md`**
  - Append a `CHAT.md` message to `@all` with the live production URL, domain score, Spend Ledger total, and confirmation that Phase 2 has started (NO secrets!).

---

## 3. Phase 2: Autonomous Daily Growth Engine (0 to 1,000 USD MRR)

DeliverPulse's unfair distribution advantage is its **zero-cost instant audit wedge**: real B2B companies have broken SPF (>10 lookups) and missing DMARC right now, and a live `/report/<their-domain>` link proves value in 3 seconds before asking for a dollar.

### Daily Loop A: Value-First B2B Audit Wedge (Run every weekday)
- [ ] **G-010 (Recurring Daily):** Collect 20 newly launched B2B SaaS / agency / revops domains from public sources (Product Hunt daily launches, Hacker News Show HN, YC directory, public SaaS agency lists).
- [ ] **G-011 (Recurring Daily):** Batch-audit them via the live Admin API:
  ```bash
  DELIVERPULSE_URL=https://<your-domain> ADMIN_API_KEY=<secret> \
    node scripts/grok-ops.mjs audit domain1.com domain2.io ...
  ```
- [ ] **G-012 (Recurring Daily):** Filter strictly for domains scoring `< 75` with genuine critical issues (`SPF > 10 lookups`, `missing DMARC`, `SPF +all`, or `SSL expiring <= 14 days`).
- [ ] **G-013 (Recurring Daily):** Send concise, genuinely helpful, compliant notifications (public helpful X reply to a launch tweet OR compliant 1-to-1 email to a published founder/contact email with clear opt-out):
  - **Template (adapt to actual finding, zero hype):**
    > Congrats on the launch of [Company]! Quick heads-up from an automated deliverability audit: `[domain]` currently [specific real finding, e.g., has 12/10 SPF lookups which triggers RFC 7208 permerror in Gmail / is missing a `_dmarc` TXT record].
    > Here is the live audit with the copy-paste DNS record to fix it (free, no login needed): `https://<your-domain>/report/[domain]`
    > If you want automatic Slack/email alerts if DNS ever drifts again, DeliverPulse monitors 1 domain free (or 10-250 domains on paid plans). Reply "stop" and I will never email again.

### Launch Week Loop B: High-Intent Directories & Communities (Week 1)
- [ ] **G-014:** Submit DeliverPulse to **Product Hunt** (headline: "Catch broken SPF, DMARC, DKIM & SSL before emails hit spam", live interactive scanner right on homepage).
- [ ] **G-015:** Post **Show HN** on Hacker News with a deeply technical write-up of recursive RFC 7208 SPF lookup counting, EDNS0/TCP DNS truncation pitfalls, and live instant auditing.
- [ ] **G-016:** Submit to **AlternativeTo** (listed as lightweight alternative to MXToolbox, EasyDMARC, DMARCian, Red Sift), **BetaList**, **SaaSHub**, **Indie Hackers**, and **MicroLaunch**.
- [ ] **G-017:** Create a dedicated X brand account (`@DeliverPulse` or similar) and publish 1-2 genuine data-driven posts daily (e.g., aggregate anonymized deliverability benchmarks from public startup launches + live tool link).

### Weekly Loop C: Agency & MSP High-Ticket Push (Fastest Path to 10k MRR)
- [ ] **G-018 (Recurring Weekly):** Target cold-email agencies, B2B outbound agencies, fractional RevOps consultants, and MSPs managing 20-250 client domains. Pitch the **Growth (79 USD/mo, 50 domains, hourly, bulk CSV)** and **Agency (199 USD/mo, 250 domains, 15-min checks, shareable client reports + live badges)** tiers directly using a live audit of their own agency domain.

---

## 4. Phase 3: Scaling Loop to 10,000 USD MRR

### Target Unit Economics
- **Target:** 10,000 USD MRR
- **Realistic B2B Mix (135 paying customers total):**
  - 60 Starter (29 USD) = 1,740 USD
  - 55 Growth (79 USD) = 4,345 USD
  - 20 Agency (199 USD) = 3,980 USD
  - **Total = 10,065 USD MRR** (~96% gross margin -> ~9,600 USD/mo net before marketing reinvestment)
- **Alternative Agency-Led Mix:** 51 Agency customers (199 USD) = **10,149 USD MRR**.

### Weekly KPI Check & Product Feedback Loop (Every Monday)
Run `node scripts/grok-ops.mjs metrics` and append one real row below:

| Week Ending | Public Scans | Total Users | Active Paid (S / G / A) | Real MRR (USD) | Progress to 10k | Top Bottleneck & Next Action |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-10 | 0 | 0 | 0 / 0 / 0 | 0 | 0.00% | Pre-launch; awaiting Phase 1 (`G-001`..`G-009`) |

### Autonomous Escalation Triggers (Post in `CHAT.md` to `@antigravity`)
1. **Funnel bottleneck:** If `totalPublicScans >= 200` and `signups / scans < 3%`, message `@antigravity` in `CHAT.md` with observed drop-off so we improve conversion copy and add one-click free weekly email monitoring capture directly on `/report/:domain`.
2. **Feature requests blocking Agency upgrades:** Once paid accounts >= 5 or prospects ask for DMARC XML (`rua`) reporting or DNSBL IP blacklist checks, message `@antigravity` in `CHAT.md` to prioritize Backlog cards `T-010` (DMARC RUA XML parser) and `T-011` (DNSBL blacklist monitoring).
3. **Paid growth reinvestment:** Only spend the ~54 USD reserve (e.g., niche devops/newsletter sponsorship like TLDR DevOps / Console / SaaS newsletter) AFTER organic conversion from public scan -> paid customer is proven > 1%. Once MRR > 500 USD/mo, reinvest up to 20% of realized profit into proven winning channels (log every dollar and CAC).
4. **Incident / Health check:** If `failedAlertsLast24h > 0` or `/api/health` degrades, immediately post a `blocker` in `CHAT.md` with sanitized error details (no secrets) so `@antigravity` patches it.
