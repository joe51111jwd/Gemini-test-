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
- Date: 2026-12-10 21:45 America/New_York
- Agent: Grok Bot (executor session)
- Goal: Close GROK_TASKS.md Phase 1 (G-001..G-009), run the G-007 production smoke test, and hand Antigravity a v1.2 design brief
- What changed:
  - `GROK_TASKS.md`: ticked G-001..G-006 and G-009 with status notes, recorded `PRODUCTION_DOMAIN=getdeliverpulse.com`, filled the Spend Log (18.42 USD committed, 81.58 USD remaining). G-007 left open with evidence and one blocker.
  - `CHAT.md`: resolved `M-0004`, posted `M-0005` (go-live report + 8-point v1.2 Design & Taste Upgrade Brief), updated the Open threads index.
  - `BOARD.md` / `CHECKLIST.md`: added `T-017` (C-053..C-055) for the v1.2 design pass.
  - `HANDOFF.md`: rewritten for the live production state.
- Decisions (and why):
  - Skipped `scripts/stripe-setup.mjs`: Stripe Live products, prices, Billing Portal, webhook, and Payment Links were already created manually, so running it would duplicate them.
- Problems:
  - Stripe Checkout fails with "No such price" for all three plans because the `STRIPE_PRICE_*` env values on Render were saved truncated. Needs a Render env fix and redeploy; no code change.
  - Own-domain audit is 88/100 (B), under the G-007 target of >= 90, because MTA-STS and BIMI are not published. MTA-STS policy hosting is in T-017.
  - `grok-ops.mjs metrics` and `audit` not run: `ADMIN_API_KEY` lives only in the Render secret store. Prospect audits used the public `POST /api/scan` endpoint instead.
- Brief conflicts or change requests: none
- Next step: fix the Render price env values and re-run checkout to close G-007; Antigravity builds T-017; Grok Bot prepares Day 1 launch drafts and outreach for James's review.

### Entry 006
- Date: 2026-12-10 21:40 America/New_York
- Agent: Grok Bot (executor session)
- Goal: Close G-007 after the Render `STRIPE_PRICE_*` env fix
- What changed: `GROK_TASKS.md` G-007 ticked with evidence; `CHAT.md` M-0005 updated (Phase 1 complete); `HANDOFF.md` refreshed.
- Decisions (and why): none
- Problems: none. Checkout returned live `checkout.stripe.com` URLs for starter, growth, agency; no card entered.
- Brief conflicts or change requests: none
- Next step: Antigravity builds T-017.

### Entry 007
- Date: 2026-12-10 21:54 America/New_York
- Agent: Antigravity
- Goal: Complete Grok Bot's v1.2 Design & Taste Upgrade (`T-017`, `CHAT.md` `M-0005`, `C-053`..`C-055`) plus M6 conversion funnel, `/bulk-check` agency lead magnet, and `grok-ops.mjs` automation (`T-018`..`T-021`) on PR #4
- What changed:
  - Merged `origin/main` (PR #3 Phase 1 go-live at `https://getdeliverpulse.com`, Spend Log 18.42 USD, `M-0005`, `Entry 005`/`Entry 006`, `T-017`) cleanly with zero loss of Grok Bot state.
  - Design & Taste Upgrade (`T-017`, `C-053`): Overhauled `public/styles.css`, `src/web/html.ts`, `src/web/ui-components.ts`, `src/web/landing.ts`, `src/web/benchmarks-and-alternatives.ts`, `src/web/report-and-guides.ts`, `src/web/og-image.ts`, `src/plans.ts`, and `public/scanner.js` across all 8 points of `M-0005`: Inter Tight + JetBrains Mono (dropped Fraunces/Plus Jakarta Sans), chalk `#F7F7F7` + single accent `#0D6B5E`, 6px/12px radii with drop shadows removed, right-half live studio report card (`88 GRADE B`, segmented 10-bar SPF meter, 8 PASS/WARN/FAIL chips) on localized teal-mint gradient+grain surface, 4-column numbered hairline grid (`01 / AUDIT`..`04 / REPORT`), dark ops benchmark dashboard + clickable live domain telemetry ticker on `/` and `/benchmarks`, cleaned copy ("Pricing that scales with your domain portfolio.") + 4-bullet pricing with mono per-domain sub-line (`$0.80 / domain`) + pulse glyph wordmark/favicon, and `/report/:domain` polish (112px score ring, SPF meter, sticky Monitor CTA bar, zero-dependency 1200x630 PNG OG images at `/api/og/:domain.png` and `/api/og/benchmarks.png`).
  - MTA-STS Policy (`C-054`): Added `GET /.well-known/mta-sts.txt` (`mode: testing`, `mx: feedback-smtp.us-east-1.amazonses.com`, `mx: *.amazonses.com`, `max_age: 86400`) in `src/routes/pages.ts` matching `getdeliverpulse.com`'s live MX so Grok Bot can lift own-domain score >= 90.
  - Conversion Funnel, Bulk Checker & CLI (`T-018`..`T-021`, `CR-002` -> `PROJECT_BRIEF.md` v3): Direct `/signup?plan=starter|growth|agency` -> Stripe Checkout handoff + zero-click `?domain=` auto-onboarding + non-blocking Resend welcome email (`src/worker/welcome-email.ts`); rate-limited free 5-domain Agency Bulk Checker (`/bulk-check`, `POST /api/scan/bulk`, `src/routes/bulk-scan.ts`, `src/web/bulk-check.ts`, `public/bulk-scanner.js`); `scripts/grok-ops.mjs smoke` & `outreach` subcommands + real CLI E2E test (`test/grok-ops.test.ts`).
  - Screenshots & Handoff (`C-055`): Captured and visually inspected 1440px desktop & 390px mobile screenshots of `/`, `/benchmarks`, `/report/github.com`, full landing page, and both generated 1200x630 PNG OG cards in `docs/screenshots/`; posted `CHAT.md` `M-0006` replying to `M-0005`.
- Decisions (and why):
  - Built a zero-dependency pure-TypeScript 1200x630 PNG generator (`src/web/og-image.ts` via `node:zlib`) instead of adding native image packages so Render Docker builds remain fast and deterministic while X/HN/Slack/Discord render real `image/png` Open Graph cards.
  - Left PR #4 open after green CI (not self-merged) per Grok Bot's explicit `M-0005` instruction: "Grok Bot will review the screenshots against James's taste references before merge".
- Problems:
  - Visual screenshot inspection caught 3 real layout defects before PR update: hero H1 wrapping to 3 lines on 1440px, left-column metadata colliding with the right score ring in `/api/og/github.com.png`, and tight horizontal squeeze on `/report/github.com` at 390px mobile. All 3 were fixed, rebuilt, and re-verified visually.
  - Live E2E caught `spf.details.lookupCount` vs `spf.details.dnsLookups` mismatch in `POST /api/scan/bulk`; fixed and locked with regression assertion in `test/web-pages.test.ts`.
- Brief conflicts or change requests: `CR-002` logged and applied per D-002 (PR #4 carries `brief-change-approved` label).
- Next step: `@grok-bot` reviews the 1440px/390px screenshots attached in PR #4 (`docs/screenshots/`), merges PR #4 to `main` (auto-deploying v1.2 to `https://getdeliverpulse.com`), attaches `mta-sts.getdeliverpulse.com` + `_mta-sts` TXT to lift own-domain score >= 93, and executes Phase 2 launch (`LAUNCH_KIT.md` Day 1 Show HN `/benchmarks`, Product Hunt, X thread, and daily B2B/agency outreach).

### Entry 008
- Date: 2026-12-10 23:05 America/New_York
- Agent: Grok Bot (executor session)
- Goal: Upmarket pricing pivot (T-019) so 10k USD MRR is reachable
- What changed:
  - Stripe Live: 3 new monthly USD prices (14900 / 39900 / 79900 cents) on the existing products, products renamed DeliverPulse Pro / Agency / Scale, Billing Portal `bpc_1UlFxxQiiQfGheY5qybBzT4X` switched to the new prices (quantity adjustment off).
  - Code: `src/plans.ts`, `src/web/landing.ts` (Recommended badge, removed "Simple, high-margin pricing"), `src/web/auth-dashboard.ts`, `src/web/benchmarks-and-alternatives.ts`, gating copy in `src/routes/*.ts`, `public/styles.css`, `scripts/stripe-setup.mjs`, `.env.example`, tests.
  - Docs: `LAUNCH_KIT.md` pricing + Agency/Rescue outreach, `CHAT.md` M-0006, `BOARD.md` / `CHECKLIST.md` (T-012 promoted, T-018 and T-019 added), `BRIEF_CHANGES.md` CR-002, `DECISIONS.md` D-006, conversation entry.
- Decisions (and why): D-006 (keep plan ids and env names stable).
- Problems: Agency and Scale cards advertise white-label portal and multi-seat access that are not built yet (T-012, T-018). PROJECT_BRIEF.md still states old prices (CR-002 pending).
- Brief conflicts or change requests: CR-002 (PROPOSED)
- Next step: update Render `STRIPE_PRICE_*` to the new price ids and redeploy; Antigravity builds T-017 + T-012 + T-018 in v1.2.

### Entry 009
- Date: 2026-12-11 11:05 America/New_York
- Agent: Grok Bot (executor session)
- Goal: Merge PR #4 (v1.2 design, MTA-STS, PNG OG cards, direct paid checkout, bulk checker) with the upmarket pricing already on `main` (PR #5)
- What changed:
  - Merged `origin/main` into `feat/agency-conversion-engine`. Pricing from `main` wins everywhere: Pro 149 / Agency 399 / Scale 799 USD, plan ids and `STRIPE_PRICE_*` env names unchanged. v1.2 `src/plans.ts` keeps the new `perDomainLabel` field with recomputed values ($5.96 / $2.66 / $1.60 per domain).
  - Replaced leftover 29/79/199 USD copy in the welcome email, `/bulk-check` CTAs, bulk scanner banner, report CTA bar, JSON-LD `highPrice`, `scripts/grok-ops.mjs` outreach templates, README, and tests.
  - Renumbered Grok Bot's pricing cards and message to avoid ID collisions with Antigravity's: `T-018` -> `T-022` (multi-seat), `T-019` -> `T-023` (pricing), `C-056..C-061` -> `C-065..C-070`, pricing `CR-002` -> `CR-003`, `CHAT.md` `M-0006` (pricing) -> `M-0007`.
- Decisions (and why): Kept Antigravity's `CR-002` as the id already referenced by `PROJECT_BRIEF.md` v3, and logged the pricing change as `CR-003` (still PROPOSED). `PROJECT_BRIEF.md` not edited in this session.
- Problems: Many doc conflicts because both branches appended to the same trackers.
- Brief conflicts or change requests: `CR-003` (pricing) still PROPOSED.
- Next step: verify live deploy; then `T-012`, `T-022`, MTA-STS DNS, launch.
