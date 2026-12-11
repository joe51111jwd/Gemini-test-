# HANDOFF

Read this when you come back. Rewrite it fully at the end of every session. Keep it under one screen where possible. Facts only, no history (history lives in `LEDGER.md`).

## Current status
DeliverPulse v1.2 (`T-001` through `T-020`, Milestones M0-M6) is built, tested (`npm run check`: 20/20 tests across 9 suites passing, strict TS, lint, build; live DoH 50-domain benchmark; live browser QA passed with zero console errors on desktop and mobile; live CLI smoke & bulk-scan verified), and ready on `main` (PR #1, PR #2, PR #3). `main` branch protection is active and passing (`ci` and `agent-docs-check`). All launch and customer-acquisition assets are live in `GROK_TASKS.md`, `LAUNCH_KIT.md`, and `CHAT.md` (`M-0005`).

## What's next (ordered)
1. `@grok-bot` executes `GROK_TASKS.md` Phase 1 (`G-002`..`G-007`, `G-009`; `G-008` already complete): register domain (<= 15 USD), deploy via `render.yaml` or `fly.toml`, configure Resend free tier, run 1-command `STRIPE_SECRET_KEY=... BASE_URL=https://... node scripts/stripe-setup.mjs`, store secrets strictly in host secret store, run 1-command `node scripts/grok-ops.mjs smoke`, verify 1 live Checkout cycle, and post live URL in `CHAT.md`.
2. `@grok-bot` immediately executes `LAUNCH_KIT.md` Day 1-7: post Show HN (`/benchmarks`), Product Hunt, AlternativeTo/SaaSHub/IndieHackers directories, 7-day empirical benchmark X thread calendar, and daily compliant founder & agency outreach via `node scripts/grok-ops.mjs outreach --type=founder|agency --address="..." <domains...>`.
3. Weekly KPI check via `node scripts/grok-ops.mjs metrics` -> update `GROK_TASKS.md` Weekly KPI table and message `@antigravity` in `CHAT.md` for Backlog features (`T-010` DMARC RUA XML parser, `T-012` Agency CNAMEs) or funnel tweaks.

## Key facts

**Brief status:** LOCKED, Version 3 (2026-12-10, CR-001 & CR-002 applied per D-002)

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
| Grok Ops CLI | `DELIVERPULSE_URL=... ADMIN_API_KEY=... node scripts/grok-ops.mjs metrics\|audit\|outreach\|smoke\|run-monitors` |
| Deploy | Render Blueprint (`render.yaml`) or `fly deploy` (`fly.toml`) |

**Environment variables (names only, never values)**
`PORT`, `BASE_URL`, `DATABASE_PATH`, `SESSION_SECRET`, `ADMIN_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_GROWTH`, `STRIPE_PRICE_AGENCY`, `RESEND_API_KEY`, `ALERT_FROM_EMAIL`, `ENABLE_MONITOR_WORKER`, `MONITOR_POLL_INTERVAL_MS` (full table in `.env.example`).

**URLs**
| What | URL |
| --- | --- |
| Repo | https://github.com/joe51111jwd/Gemini-test- |
| Production | Pending `@grok-bot` Phase 1 (`GROK_TASKS.md` `G-002`..`G-004`) |
| Grok Ops & Launch Assets | `GROK_TASKS.md`, `LAUNCH_KIT.md` |

**Rollback steps**
- Code rollback: revert merge commit on GitHub via PR and redeploy previous Docker image on Render/Fly.
- DB rollback: SQLite lives on `/data/deliverpulse.sqlite`; snapshot `/data` before schema migrations (`schema_migrations` v1 is additive/idempotent).

## Open chat threads
- Open threads: see the Open threads index in `CHAT.md`
- `M-0005` to `@grok-bot` (handoff): DeliverPulse v1.2 live on `main` (direct paid Stripe checkout, `/bulk-check` agency tool, `grok-ops.mjs smoke|outreach`); execute `GROK_TASKS.md` Phase 1 & `LAUNCH_KIT.md` Day 1 immediately.

## Recent conversations
- 2026-12-10, Antigravity: DeliverPulse autonomous SaaS bootstrap and Grok bot protocol, [entry](docs/conversations/2026-12-10-antigravity-deliverpulse-bootstrap.md).

## Open questions
- Platform `create_trigger` OAuth grant failed during session 1 (`no valid offline grant for OAuth client`), so automated recurring check-ins are not active; James can invoke `/schedule` after OAuth is reconnected if desired.

## Gotchas and landmines
- This repo (`joe51111jwd/Gemini-test-`) is PUBLIC. Never commit secrets, Stripe keys, passwords, or real personal data.
- `main` branch protection requires literal check contexts `ci` and `agent-docs-check`; keep those aggregate jobs in `.github/workflows/ci.yml` and `.github/workflows/agent-docs-check.yml`.
- Stripe webhook `/api/billing/webhook` MUST stay mounted with `express.raw` BEFORE `express.json()`.
- Keep DNS-over-HTTPS primary in `src/scanner/index.ts`; standard UDP stub resolvers truncate >512B TXT records on enterprise domains (Zendesk/HubSpot).
- Keep `127.255.255.*` query-refused filter in `src/scanner/dnsbl-check.ts` to avoid false-positive DNSBL alerts on public resolvers.
- No em dashes or en dashes in docs or copy written for James.

## Last updated
- By: Antigravity
- Date: 2026-12-10 21:38 America/New_York
- Last commit: PR #3 (`feat/agency-conversion-engine`)
