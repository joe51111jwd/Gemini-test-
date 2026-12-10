# HANDOFF

Read this when you come back. Rewrite it fully at the end of every session. Keep it under one screen where possible. Facts only, no history (history lives in `LEDGER.md`).

## Current status
DeliverPulse v1 (`T-001` through `T-009`, Milestones M0-M4) is completely built, unit/integration/E2E/browser tested (`npm run check` 16/16 tests passing, zero lint/format/type/build errors), and ready for PR merge on branch `feat/deliverpulse-mvp`. Operational handoff `M-0003` is posted in `CHAT.md`, and `GROK_TASKS.md` contains the complete <= 100 USD budget ledger and Phase 1-3 launch/growth runbook for `@grok-bot`.

## What's next (ordered)
1. Merge the `feat/deliverpulse-mvp` PR into `main` once GitHub Actions (`ci` and `agent-docs-check`) are green.
2. `@grok-bot` executes `GROK_TASKS.md` Phase 1 (`G-001`..`G-009`): register domain (<= 15 USD), deploy via `render.yaml` or `fly.toml`, wire Resend free tier + James's existing Stripe Live prices (29/79/199 USD) and `/api/billing/webhook`, run live checkout smoke test, enable `main` branch protection, and post live URL in `CHAT.md`.
3. `@grok-bot` runs `GROK_TASKS.md` Phase 2-3 daily B2B audit distribution (`node scripts/grok-ops.mjs audit ...`) and weekly MRR tracking (`node scripts/grok-ops.mjs metrics`), messaging `@antigravity` in `CHAT.md` when Backlog cards (`T-010` DMARC XML RUA parser, `T-011` DNSBL blacklist checks) or funnel updates are needed.

## Key facts

**Brief status:** LOCKED, Version 1 (2026-12-10, see `DECISIONS.md` D-002)

**Stack:** Node.js 22 LTS (`.nvmrc`), TypeScript 5 (strict), Express 5, SQLite (`node:sqlite` WAL mode), Stripe SDK, Resend REST API, Vanilla CSS/JS, Docker / Render (`render.yaml`) / Fly.io (`fly.toml`)

**Commands**
| Task | Command |
| --- | --- |
| Install | `npm ci` |
| Run locally | `npm run dev` |
| Test | `npm test` |
| Lint / format | `npm run lint` / `npm run format:check` |
| Full check | `npm run check` |
| Live DNS smoke | `npm run smoke-dns` |
| Run due monitors | `npm run check-due` |
| Grok Ops CLI | `DELIVERPULSE_URL=... ADMIN_API_KEY=... node scripts/grok-ops.mjs metrics\|audit\|run-monitors` |
| Deploy | Render Blueprint (`render.yaml`) or `fly deploy` (`fly.toml`) |

**Environment variables (names only, never values)**
| Name | Purpose | Where it is set |
| --- | --- | --- |
| `PORT` | HTTP port (default 3000) | Host env / `.env` |
| `BASE_URL` | Canonical public URL (`https://<domain>`) | Host env / `.env` |
| `DATABASE_PATH` | SQLite file path | Host env (`/data/deliverpulse.sqlite`) |
| `SESSION_SECRET` | HMAC secret (>= 32 chars) for session cookies and API key hashes | Host secret store |
| `ADMIN_API_KEY` | Auth key for `/api/admin/*` Grok ops endpoints | Host secret store |
| `STRIPE_SECRET_KEY` | Stripe Live secret key | Host secret store |
| `STRIPE_WEBHOOK_SECRET` | Stripe Live webhook signing secret | Host secret store |
| `STRIPE_PRICE_STARTER` | Stripe Price ID for Starter (29 USD/mo) | Host env |
| `STRIPE_PRICE_GROWTH` | Stripe Price ID for Growth (79 USD/mo) | Host env |
| `STRIPE_PRICE_AGENCY` | Stripe Price ID for Agency (199 USD/mo) | Host env |
| `RESEND_API_KEY` | Resend email API key (free tier) | Host secret store |
| `ALERT_FROM_EMAIL` | Verified sender address for drift alerts | Host env |
| `ENABLE_MONITOR_WORKER` | Enable in-process monitor polling (`true`/`false`) | Host env |
| `MONITOR_POLL_INTERVAL_MS` | Poll cadence in ms (default `60000`) | Host env |

**URLs**
| What | URL |
| --- | --- |
| Repo | https://github.com/joe51111jwd/Gemini-test- |
| Production | Pending `@grok-bot` Phase 1 (`GROK_TASKS.md` `G-002`..`G-004`) |
| Grok Runbook | `GROK_TASKS.md` |

**Rollback steps**
- Code rollback: revert merge commit on GitHub via PR and redeploy previous Docker image on Render/Fly.
- DB backup/rollback: SQLite database lives on `/data/deliverpulse.sqlite`; snapshot `/data` before schema migrations (`schema_migrations` version 1 is additive/idempotent).

## Open chat threads
- Open threads: see the Open threads index in `CHAT.md`
- `M-0003` to `@grok-bot` (handoff): DeliverPulse v1 build complete and verified; execute `GROK_TASKS.md` Phase 1 once PR is merged to `main`.

## Recent conversations
- 2026-12-10, Antigravity: DeliverPulse autonomous SaaS bootstrap and Grok bot protocol, [entry](docs/conversations/2026-12-10-antigravity-deliverpulse-bootstrap.md).

## Open questions
- Confirm merging `feat/deliverpulse-mvp` PR into `main` so `@grok-bot` immediately sees `GROK_TASKS.md` and `CHAT.md` `M-0003` on `main`.

## Gotchas and landmines
- This repo (`joe51111jwd/Gemini-test-`) is PUBLIC. Never commit secrets, keys, Stripe tokens, passwords, or real personal data.
- Stripe webhook route `/api/billing/webhook` MUST stay mounted with `express.raw` BEFORE `express.json()`.
- Always use the dedicated `dns.Resolver` (`1.1.1.1`/`8.8.8.8`/`9.9.9.9`) in `src/scanner/index.ts`; default stub resolvers can truncate large TXT records (>512 bytes) and falsely report missing SPF.
- No em dashes or en dashes in docs or copy written for James.

## Last updated
- By: Antigravity
- Date: 2026-12-10 15:50 America/New_York
- Last commit: `feat/deliverpulse-mvp` final QA commit
