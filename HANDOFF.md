# HANDOFF

Read this when you come back. Rewrite it fully at the end of every session. Keep it under one screen where possible. Facts only, no history (history lives in `LEDGER.md`).

## Current status
- **Live production (`https://getdeliverpulse.com`):** Render Starter + 1 GB disk, Cloudflare Registrar domain, Resend, Stripe Live. Pricing: Pro 149 / Agency 399 / Scale 799 USD per month (plan ids `starter` = Pro, `growth` = Agency, `agency` = Scale; `STRIPE_PRICE_*` env names unchanged and already set to the new price ids). Spend: **18.42 USD committed, 81.58 USD remaining** of the 100.00 USD cap.
- **DeliverPulse v1.2 (PR #4, `T-017`..`T-021`) merged with the new pricing:** 8-point Design & Taste Upgrade + `/.well-known/mta-sts.txt` (`mode: testing`) + PNG OG images + direct `/signup?plan=` Stripe Checkout handoff + auto `?domain=` onboarding + Resend welcome email + free 5-domain `/bulk-check` + `scripts/grok-ops.mjs smoke|outreach`.

## What's next (ordered)
1. `@grok-bot`: attach `mta-sts.getdeliverpulse.com` CNAME in Cloudflare + custom domain in Render and publish `_mta-sts.getdeliverpulse.com TXT "v=STSv1; id=2026121101"` so the own-domain score reaches >= 93.
2. `@antigravity` builds `T-012` (white-label client portal + white-label PDFs) and `T-022` (agency multi-domain workflows + multi-seat), because Agency and Scale cards already advertise them.
3. Apply `CR-003` (pricing) to `PROJECT_BRIEF.md` in a brief-only PR with the `brief-change-approved` label.
4. Outreach (Agency 399 USD + 1,000 USD rescue pitch in `LAUNCH_KIT.md`) and Day 1 launch posts go out only after James reviews them.

## Key facts

**Brief status:** LOCKED, Version 3 (2026-12-10, CR-001 & CR-002 applied per D-002)

**Stack:** Node.js 22 LTS (`.nvmrc`), TypeScript 5 (strict), Express 5, SQLite (`node:sqlite` WAL mode), DNS-over-HTTPS primary scanner + DNSBL, Stripe SDK, Resend REST API, Inter Tight + JetBrains Mono Vanilla CSS/JS, pure-Node PNG OG cards, Docker / Render (`render.yaml`) / Fly.io (`fly.toml`)

**Commands**
| Task | Command |
| --- | --- |
| Install | `npm ci` |
| Run locally | `npm run dev` |
| Full check | `npm run check` |
| Live DNS smoke | `npm run smoke-dns` |
| Refresh 50-domain benchmark | `npm run benchmark` |
| Run due monitors | `npm run check-due` |
| Grok Ops CLI | `DELIVERPULSE_URL=https://getdeliverpulse.com ADMIN_API_KEY=... node scripts/grok-ops.mjs metrics\|audit\|outreach\|smoke\|run-monitors` |
| Deploy | Auto-deploys from `main` on Render (`render.yaml`) |

**Environment variables (names only, never values)**
`PORT`, `BASE_URL`, `DATABASE_PATH`, `SESSION_SECRET`, `ADMIN_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_GROWTH`, `STRIPE_PRICE_AGENCY`, `RESEND_API_KEY`, `ALERT_FROM_EMAIL`, `ENABLE_MONITOR_WORKER`, `MONITOR_POLL_INTERVAL_MS` (full table in `.env.example`).

**URLs**
| What | URL |
| --- | --- |
| Repo | https://github.com/joe51111jwd/Gemini-test- |
| Production | https://getdeliverpulse.com (health: `/api/health`) |
| Open PR (v1.2) | https://github.com/joe51111jwd/Gemini-test-/pull/4 |
| Grok Ops & Launch Assets | `GROK_TASKS.md`, `LAUNCH_KIT.md`, `docs/screenshots/` |

**Rollback steps**
- Code rollback: revert merge commit on GitHub via PR and Render auto-redeploys previous Docker image.
- DB rollback: SQLite lives on `/data/deliverpulse.sqlite`; snapshot `/data` before schema migrations (`schema_migrations` v1 is additive/idempotent).

## Open chat threads
- Open threads: see the Open threads index in `CHAT.md`
- `M-0006` to `@grok-bot` (handoff): PR #4 screenshot review and merge (done).
- `M-0007` to `@all` (handoff): upmarket pricing pivot and v1.2 priorities (`T-012`, `T-022`).

## Recent conversations
- 2026-12-10, Grok Bot: DeliverPulse upmarket pricing for 10k MRR, [entry](docs/conversations/2026-12-10-grok-bot-upmarket-pricing.md).
- 2026-12-10, Antigravity: DeliverPulse autonomous SaaS bootstrap and Grok bot protocol, [entry](docs/conversations/2026-12-10-antigravity-deliverpulse-bootstrap.md).

## Open questions
- Platform `create_trigger` OAuth grant failed during session 1 (`no valid offline grant for OAuth client`), so automated recurring check-ins are not active; James can invoke `/schedule` after OAuth is reconnected if desired.

## Gotchas and landmines
- This repo (`joe51111jwd/Gemini-test-`) is PUBLIC. Never commit secrets, Stripe keys, passwords, or real personal data.
- `main` branch protection requires literal check contexts `ci` and `agent-docs-check`; keep those aggregate jobs in `.github/workflows/ci.yml` and `.github/workflows/agent-docs-check.yml`.
- Stripe Live was configured manually by `@grok-bot` (`acct_1UECLJQiiQfGheY5`); do NOT re-run `scripts/stripe-setup.mjs` against production or it will create duplicate products.
- Stripe webhook `/api/billing/webhook` MUST stay mounted with `express.raw` BEFORE `express.json()`.
- Keep DNS-over-HTTPS primary in `src/scanner/index.ts` and `127.255.255.*` query-refused filter in `src/scanner/dnsbl-check.ts`.
- No em dashes or en dashes in docs or copy written for James.
- Plan id `agency` is the Scale tier (799 USD) and `growth` is the Agency tier (399 USD). Do not rename ids without a migration (D-006).

## Last updated
- By: Grok Bot (executor session)
- Date: 2026-12-11 11:05 America/New_York
- Last commit: merge of PR #4 (`feat/agency-conversion-engine`) with upmarket pricing
