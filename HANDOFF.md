# HANDOFF

Read this when you come back. Rewrite it fully at the end of every session. Keep it under one screen where possible. Facts only, no history (history lives in `LEDGER.md`).

## Current status
First-run bootstrap (`T-001`, Milestone M0) is complete on branch `feat/deliverpulse-mvp`. `PROJECT_BRIEF.md` v1 is `LOCKED` for **DeliverPulse** (B2B Email Deliverability, DNS Auth, and SSL Monitoring SaaS). Actively moving to `T-002` (tooling, TypeScript, Express 5, `node:sqlite`, CI, and deploy manifests).

## What's next (ordered)
1. `T-002`: Pin Node 22, TypeScript strict config, ESLint, Prettier, SQLite/Express skeleton, CI, and Render/Fly/Docker manifests (M0).
2. `T-003`: Build core DNS/SPF/DMARC/DKIM/MX/MTA-STS/BIMI/SSL scanner engine with unit tests and live verification (M1).
3. `T-004`..`T-006`: Persistence, Auth, Stripe billing, and automated monitoring/alerting worker (M2).
4. `T-007`..`T-008`: Web UI, SEO guides, Admin Ops API, and `GROK_TASKS.md` (M3).
5. `T-009`: Full QA, browser verification, docs finalization, PR, and green CI (M4).

## Key facts

**Brief status:** LOCKED, Version 1 (2026-12-10, see `DECISIONS.md` D-002)

**Stack:** Node.js 22 LTS, TypeScript 5 (strict), Express 5, SQLite (`node:sqlite` WAL mode), Stripe SDK, Resend REST API, Vanilla CSS/JS, Docker / Render / Fly.io

**Commands**
| Task | Command |
| --- | --- |
| Install | `npm ci` (configured in T-002) |
| Run locally | `npm run dev` (configured in T-002) |
| Test | `npm test` (configured in T-002) |
| Lint / format | `npm run lint` / `npm run format:check` (configured in T-002) |
| Build | `npm run build` (configured in T-002) |
| Deploy | Render Blueprint (`render.yaml`) or `fly deploy` (`fly.toml`) |

**Environment variables (names only, never values)**
| Name | Purpose | Where it is set |
| --- | --- | --- |
| `PORT` | HTTP port (default 3000) | Host env / local `.env` |
| `BASE_URL` | Canonical public URL | Host env / local `.env` |
| `DATABASE_PATH` | SQLite file path | Host env (`/data/deliverpulse.sqlite`) |
| `SESSION_SECRET` | HMAC secret for session cookies | Host secret store |
| `ADMIN_API_KEY` | Auth key for `/api/admin/*` Grok ops endpoints | Host secret store |
| `STRIPE_SECRET_KEY` | Stripe API secret key | Host secret store |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | Host secret store |
| `STRIPE_PRICE_STARTER` | Stripe Price ID for Starter (29 USD/mo) | Host env |
| `STRIPE_PRICE_GROWTH` | Stripe Price ID for Growth (79 USD/mo) | Host env |
| `STRIPE_PRICE_AGENCY` | Stripe Price ID for Agency (199 USD/mo) | Host env |
| `RESEND_API_KEY` | Resend email API key (free tier) | Host secret store |
| `ALERT_FROM_EMAIL` | Sender address for deliverability alerts | Host env |

**URLs**
| What | URL |
| --- | --- |
| Repo | https://github.com/joe51111jwd/Gemini-test- |
| Production | Pending Grok bot execution of `GROK_TASKS.md` Phase 1 |
| Staging / preview | Local `http://localhost:3000` during build |
| Dashboard / docs | `GROK_TASKS.md` (created in T-008) |

## Open chat threads
- Open threads: see the Open threads index in `CHAT.md`
- `M-0002` to `@grok-bot`: Bootstrap complete; building DeliverPulse and `GROK_TASKS.md` on `feat/deliverpulse-mvp`.

## Recent conversations
- 2026-12-10, Antigravity: DeliverPulse autonomous SaaS bootstrap and Grok bot protocol, [entry](docs/conversations/2026-12-10-antigravity-deliverpulse-bootstrap.md).

## Open questions
- None blocking build; post-PR merge to `main` needed so Grok bot can start `GROK_TASKS.md` Phase 1.

## Gotchas and landmines
- This repo (`joe51111jwd/Gemini-test-`) is PUBLIC. Never commit secrets, keys, passwords, or real personal data.
- `main` branch protection is not yet configured on GitHub; still never push directly to `main`.
- No em dashes or en dashes in docs or copy written for James.

## Last updated
- By: Antigravity
- Date: 2026-12-10 15:26 America/New_York
- Last commit: pending bootstrap commit
