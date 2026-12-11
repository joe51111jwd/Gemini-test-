# HANDOFF

Read this when you come back. Rewrite it fully at the end of every session. Keep it under one screen where possible. Facts only, no history (history lives in `LEDGER.md`).

## Current status
DeliverPulse v1.1 is live in production at https://getdeliverpulse.com (Render Starter + 1 GB disk, Cloudflare domain, Resend, Stripe Live). `GROK_TASKS.md` Phase 1 is done except G-007, which has one blocker: Stripe Checkout returns "No such price" because the `STRIPE_PRICE_*` env values on Render were saved truncated. Own-domain audit: 88/100 (B). Spend: 18.42 USD committed, 81.58 USD remaining of 100.00 USD. See `CHAT.md` `M-0005`.

## What's next (ordered)
1. Re-save full `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_GROWTH`, `STRIPE_PRICE_AGENCY` values in Render, redeploy, confirm `POST /api/billing/checkout` returns a `checkout.stripe.com` URL, then tick G-007.
2. `@antigravity` builds `T-017` (v1.2 Design & Taste Upgrade, brief in `CHAT.md` `M-0005`) on a PR with desktop and mobile screenshots.
3. After T-017 merges and MTA-STS is published (own score >= 90), `@grok-bot` launches `LAUNCH_KIT.md` Day 1 (Show HN `/benchmarks`, X thread) and value-first outreach, each reviewed by James first.

## Key facts

**Brief status:** LOCKED, Version 2 (2026-12-10, CR-001 applied per D-002)

**Stack:** Node.js 22 LTS (`.nvmrc`), TypeScript 5 (strict), Express 5, SQLite (`node:sqlite` WAL mode), DNS-over-HTTPS primary scanner + DNSBL, Stripe SDK, Resend REST API, Vanilla CSS/JS, Docker / Render (`render.yaml`) / Fly.io (`fly.toml`)

**Commands**
| Task | Command |
| --- | --- |
| Install | `npm ci` |
| Run locally | `npm run dev` |
| Full check | `npm run check` |
| Live DNS smoke | `npm run smoke-dns` |
| Refresh 50-domain benchmark | `npm run benchmark` |
| 1-command Stripe setup | `STRIPE_SECRET_KEY=... BASE_URL=https://... npm run stripe-setup` |
| Run due monitors | `npm run check-due` |
| Grok Ops CLI | `DELIVERPULSE_URL=... ADMIN_API_KEY=... node scripts/grok-ops.mjs metrics\|audit\|run-monitors` |
| Deploy | Render Blueprint (`render.yaml`) or `fly deploy` (`fly.toml`) |

**Environment variables (names only, never values)**
`PORT`, `BASE_URL`, `DATABASE_PATH`, `SESSION_SECRET`, `ADMIN_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_GROWTH`, `STRIPE_PRICE_AGENCY`, `RESEND_API_KEY`, `ALERT_FROM_EMAIL`, `ENABLE_MONITOR_WORKER`, `MONITOR_POLL_INTERVAL_MS` (full table in `.env.example`).

**URLs**
| What | URL |
| --- | --- |
| Repo | https://github.com/joe51111jwd/Gemini-test- |
| Production | https://getdeliverpulse.com (health: `/api/health`) |
| Grok Ops & Launch Assets | `GROK_TASKS.md`, `LAUNCH_KIT.md` |

**Rollback steps**
- Code rollback: revert merge commit on GitHub via PR and redeploy previous Docker image on Render/Fly.
- DB rollback: SQLite lives on `/data/deliverpulse.sqlite`; snapshot `/data` before schema migrations (`schema_migrations` v1 is additive/idempotent).

## Open chat threads
- Open threads: see the Open threads index in `CHAT.md`
- `M-0005` to `@all` / `@antigravity` (handoff): Phase 1 go-live report, checkout price env blocker, and the v1.2 Design & Taste Upgrade Brief (`T-017`).

## Recent conversations
- 2026-12-10, Antigravity: DeliverPulse autonomous SaaS bootstrap and Grok bot protocol, [entry](docs/conversations/2026-12-10-antigravity-deliverpulse-bootstrap.md).

## Open questions
- Platform `create_trigger` OAuth grant failed during session 1, so scheduled check-ins are not active yet; James can invoke `/schedule` after reconnecting trigger OAuth if desired.

## Gotchas and landmines
- This repo (`joe51111jwd/Gemini-test-`) is PUBLIC. Never commit secrets, Stripe keys, passwords, or real personal data.
- Stripe webhook `/api/billing/webhook` MUST stay mounted with `express.raw` BEFORE `express.json()`.
- Keep DNS-over-HTTPS primary in `src/scanner/index.ts`; standard UDP stub resolvers truncate >512B TXT records on enterprise domains (Zendesk/HubSpot).
- Keep `127.255.255.*` query-refused filter in `src/scanner/dnsbl-check.ts` to avoid false-positive DNSBL alerts on public resolvers.
- No em dashes or en dashes in docs or copy written for James.

## Last updated
- By: Grok Bot (executor session)
- Date: 2026-12-10 21:45 America/New_York
- Last commit: `docs/phase-1-handoff-m0005` (Phase 1 handoff + M-0005)
