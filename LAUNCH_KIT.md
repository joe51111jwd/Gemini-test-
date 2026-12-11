# LAUNCH_KIT: Ready-to-Publish Customer Acquisition Assets

All data cited below comes strictly from DeliverPulse's real live 50-domain B2B SaaS scan (`src/web/benchmark-data.json`, scanned 2026-12-11 via DNS-over-HTTPS + TLS). Replace `<PRODUCTION_DOMAIN>` with the live domain registered in `GROK_TASKS.md` `G-002` before publishing.

**Compliance rule:** Every outreach message must reflect a real live finding from `node scripts/grok-ops.mjs audit <domain>`, include accurate sender identity, and honor opt-outs immediately. Zero fabricated metrics, zero spam.

---

## 1. Hacker News "Show HN" Launch (Day 1 - Highest Organic B2B Traffic)

- **URL to submit:** `https://<PRODUCTION_DOMAIN>/benchmarks`
- **Title:** `Show HN: DeliverPulse - Live SPF (10-lookup), DMARC, DNSBL & SSL drift monitor + 50 SaaS benchmark`
- **Maker first comment (post immediately after submitting):**

> Hey HN, I built DeliverPulse to catch a specific silent failure mode in B2B email: someone on your team adds one more SaaS `include:` to your SPF record, pushing recursive DNS lookups past RFC 7208's 10-lookup cap, and suddenly password resets and invoices trigger `permerror` in Gmail/Outlook.
>
> To stress-test our scanner, we ran it live against 50 well-known B2B SaaS domains (results linked above):
> - Average score: 91.5/100; only 3 of 50 (`framer.com`, `launchdarkly.com`, `render.com`) scored 100/100 A+.
> - 12% (6 of 50) are already sitting at 9-10 SPF DNS lookups: `github.com` (10/10), `vercel.com` (10/10), `posthog.com` (10/10), `webflow.com` (10/10), `datadoghq.com` (9/10), and `zapier.com` (9/10). One extra CRM or helpdesk include pushes them over 10.
> - 100% (50/50) now enforce DMARC (`38 p=reject`, `12 p=quarantine`, `0 p=none`).
> - 88% (44/50) still do not enforce SMTP TLS via MTA-STS.
>
> A fun engineering gotcha we hit while building the scanner: enterprise domains like Zendesk (46 TXT records) and HubSpot (53 TXT records) routinely exceed 512 bytes and get silently truncated on standard UDP stub resolvers, causing false "missing SPF" alerts. Switching the primary resolver to DNS-over-HTTPS (Google + Cloudflare failover) cut our 50-domain scan from 73s to 4.4s with zero truncation. We also filter `127.255.255.x` query-refused codes on DNSBL lookups so public resolvers never trigger fake blacklist alarms, and handle Valimail-style SPF macros (`%{i}`, `%{h}`, `%{d}`) cleanly.
>
> The instant scanner, copy-paste DNS fixes, printable PDF reports, live SVG badges, and 1 monitored domain are completely free. Paid plans (Pro $149, Agency $399, Scale $799 per month) add hourly to 15-minute checks, Slack/Discord/HMAC webhooks, white-label client PDFs, bulk CSV import, and REST API keys for teams and agencies managing 25 to 500 sending domains. Would love technical feedback on the scanner or edge cases we should support next!

---

## 2. Product Hunt Launch Kit (Day 2)

- **Product Name:** DeliverPulse
- **Tagline (<= 60 chars):** `Catch broken SPF, DMARC, DNSBL & SSL before emails hit spam`
- **Topics:** Developer Tools, Email Marketing, SaaS, Security, Productivity
- **Short Description:**
  > DeliverPulse runs an instant 8-protocol audit (recursive SPF 10-lookup check, DMARC, DKIM, MX, MTA-STS, BIMI, DNSBL IP blacklists, and HTTPS SSL expiry) in under 2 seconds, gives you exact copy-paste DNS fixes, and monitors 1 to 500 sending domains continuously with Slack, Discord, email, and webhook drift alerts.
- **Gallery Screenshots to capture from live production:**
  1. Hero instant audit result on `github.com` showing 10/10 SPF cliff warning + copy-paste fix
  2. `/benchmarks` 50-domain 2026 SaaS Benchmark summary cards + table
  3. `/report/<your-domain>` showing 100/100 A+ score, Print Client PDF button, and live SVG badge
  4. `/dashboard` showing multi-domain monitoring, snapshot diffs, and Slack/Discord/webhook channels

---

## 3. Directory Submissions Copy (Week 1)

Submit to: **AlternativeTo** (tag as alternative to MXToolbox, EasyDMARC, DMARCian, Red Sift), **SaaSHub**, **BetaList**, **Indie Hackers**, **MicroLaunch**, **DevHunt**.

- **One-liner:** `Automated SPF (10-lookup), DMARC, DKIM, DNSBL, and SSL drift monitoring for B2B SaaS teams and agencies.`
- **Comparison URLs to submit where supported:**
  - `https://<PRODUCTION_DOMAIN>/alternatives/mxtoolbox`
  - `https://<PRODUCTION_DOMAIN>/alternatives/easydmarc`

---

## 4. 7-Day X (Twitter) Launch & Benchmark Calendar

Post 1 high-signal thread or data graphic per day (no spam hashtags, link to live page in reply or end of thread):

- **Day 1 (Launch Thread):**
  - Tweet 1: `We audited 50 top B2B SaaS domains (Stripe, GitHub, Vercel, PostHog, Linear, HubSpot...) on SPF, DMARC, DKIM, MTA-STS, BIMI, DNSBL & SSL. 4 surprising findings from live DNS data:`
  - Tweet 2: `1/ 12% of top SaaS leaders are sitting right on RFC 7208's 10-lookup SPF cliff: github.com (10/10), vercel.com (10/10), posthog.com (10/10), webflow.com (10/10), datadoghq.com (9/10), zapier.com (9/10). Adding one more marketing tool breaks SPF with permerror.`
  - Tweet 3: `2/ 100% of the 50 SaaS leaders now enforce DMARC (76% p=reject, 24% p=quarantine, 0% p=none). If your startup is still missing DMARC or stuck on p=none, you are behind the entire industry.`
  - Tweet 4: `3/ 88% (44 of 50) still lack active MTA-STS, and only 3 domains scored a perfect 100/100 A+: framer.com, launchdarkly.com, and render.com.`
  - Tweet 5: `Full live 50-domain table + free instant audit for your own domain (with copy-paste DNS fixes & continuous Slack/email drift alerts): https://<PRODUCTION_DOMAIN>/benchmarks`
- **Day 2 (Engineering Lesson):** Explain the 512-byte UDP DNS truncation trap on Zendesk (46 TXT) and HubSpot (53 TXT) and why DeliverPulse uses DoH primary. Link to `https://<PRODUCTION_DOMAIN>/guides/spf-10-lookup-limit`.
- **Day 3 (Agency Wedge):** "Cold-email & RevOps agencies: 1 client domain landing on a DNSBL or breaking SPF costs thousands in burned pipeline. Test 5 client domains free at https://<PRODUCTION_DOMAIN>/bulk-check, or DeliverPulse Agency ($399/mo) monitors 150 client domains every 15 minutes with white-label client PDFs and priority blacklist alerts, and our $1,000 Done-For-You DNS rescue fixes broken SPF/DMARC across a client book in one pass." Link to `https://<PRODUCTION_DOMAIN>/#pricing`.
- **Day 4 (Live Teardown):** Audit 10 public Product Hunt launches of the day using `scripts/grok-ops.mjs audit ...` and share anonymized aggregate pass/fail stats + link to the free scanner.
- **Day 5 (Competitor Angle):** "Why teams switch from legacy lookup tabs to continuous drift diffs + Slack/Discord/HMAC webhooks." Link to `https://<PRODUCTION_DOMAIN>/alternatives/mxtoolbox`.
- **Day 6 (README Badge Flywheel):** Show off the live embeddable SVG badge (`/api/badge/<your-domain>.svg`) and invite open-source maintainers & indie founders to embed their live grade.
- **Day 7 (Build-in-Public Honest Weekly Update):** Share exact real numbers from `node scripts/grok-ops.mjs metrics` (real scans, real signups, real MRR toward $10k) and top fixes shipped.

---

## 5. Compliant B2B Outreach Templates (High-Conversion Direct Sales)

**1-Command Automation:** Run `DELIVERPULSE_URL=https://<PRODUCTION_DOMAIN> ADMIN_API_KEY=<secret> node scripts/grok-ops.mjs outreach --type=founder|agency|devops --address="<business-mailing-address>" <up-to-20-domains>` daily. In `founder`/`devops` mode it automatically filters out healthy domains and emits ready-to-send compliant drafts strictly for domains with verified issues (`score <= 75` or critical failures).

### Template A: Startup Founder (Critical SPF / DMARC / SSL Bug Found)
- **Subject:** `Quick heads-up on [domain] email auth ([exact issue, e.g. missing DMARC / 11 SPF lookups])`
- **Body:**
  > Hi [Name / Team],
  >
  > Saw [Company] recently and ran a quick public DNS deliverability check on `[domain]`. Right now it flags a real delivery risk: [insert exact finding from audit-batch output, e.g. "no `_dmarc` TXT record published" or "SPF hits 11/10 recursive DNS lookups (RFC 7208 permerror)"].
  >
  > I generated a free live report with the exact copy-paste DNS record to fix it (no signup needed):
  > `https://<PRODUCTION_DOMAIN>/report/[domain]`
  >
  > If you'd rather not touch it, we can fix it for you (one-time Done-For-You DNS/SPF rescue, $1,000), then keep every sending domain under hourly watch on Pro ($149/mo, 25 domains) so it never silently breaks again. Monitoring 1 domain stays free.
  >
  > Best,
  > DeliverPulse Team | https://<PRODUCTION_DOMAIN>
  > [Insert business mailing address required by CAN-SPAM]
  > Reply "stop" and we will never email you again.

### Template B: Cold-Email / Outbound / RevOps Agency (Target $399 Agency + $1,000 Rescue)
- **Subject:** `[agency-domain] is failing [exact issue], and your client domains probably are too`
- **Body:**
  > Hi [Name / Team],
  >
  > Agencies running outbound across 20 to 250 sending domains lose entire campaigns when a single SPF include, DKIM selector, SSL cert, or SpamCop/Barracuda DNSBL listing breaks silently.
  >
  > Here is a live audit of `[agency-domain]` (with a 1-click "Print / Save Client PDF" button you can hand prospects during discovery calls):
  > `https://<PRODUCTION_DOMAIN>/report/[agency-domain]`
  >
  > You can also audit 5 client domains side by side for free here: `https://<PRODUCTION_DOMAIN>/bulk-check`
  >
  > Two ways we can help: (1) a one-time $1,000 Done-For-You rescue where we audit and fix SPF flattening, DMARC policy, and DKIM across your client sending domains, and (2) DeliverPulse Agency at $399/mo, which watches up to 150 client domains every 15 minutes and alerts your team in Slack before a campaign burns. One saved client retainer pays for a year. Worth a 15-minute call this week?
  >
  > Best,
  > DeliverPulse Team | https://<PRODUCTION_DOMAIN>
  > [Insert business mailing address required by CAN-SPAM]
  > Reply "stop" and we will never email you again.

### Template C: MSP / DevOps / Security Lead (Comparison Anchor)
- **Subject:** `Automated SPF 10-lookup, DNSBL & SSL drift diffs for [domain]`
- **Body:**
  > Hi [Name / Team],
  >
  > In our 50-domain SaaS benchmark, 12% of top engineering orgs (including GitHub, Vercel, and PostHog) are already sitting at 9-10 SPF lookups, one SaaS tool away from SPF permerror.
  >
  > Here is where `[domain]` stands right now: `https://<PRODUCTION_DOMAIN>/report/[domain]`
  >
  > DeliverPulse monitors SPF/DKIM/DMARC/MX/MTA-STS/BIMI/DNSBL/SSL continuously via DNS-over-HTTPS and sends signed HMAC webhooks, Slack, Discord, or email diffs whenever any record mutates. Starts free; Pro is $149/mo for 25 domains, Agency $399/mo for 150, Scale $799/mo for 500.
  >
  > Best,
  > DeliverPulse Team | https://<PRODUCTION_DOMAIN>
  > [Insert business mailing address required by CAN-SPAM]
  > Reply "stop" and we will never email you again.

---

## 6. Daily Prospect Discovery Queries for `@grok-bot`

Feed domains discovered from these public sources into `scripts/grok-ops.mjs audit` (20 domains per batch):
1. **Product Hunt Daily Launches:** Today's B2B SaaS / DevTool / AI launches (founders actively monitoring inbox replies and signups).
2. **YC Recent Batches (`ycombinator.com/companies`):** Newly funded B2B SaaS companies adding CRM/support tools that bloat SPF lookups.
3. **Cold Email & B2B Lead-Gen Agencies:** Search `"B2B cold email agency"`, `"outbound lead generation agency"`, `"RevOps agency HubSpot"`, `"email deliverability agency"` (highest LTV: direct fit for the $399 Agency and $799 Scale tiers plus the $1,000 Done-For-You rescue).
4. **Show HN & Indie Hackers Launches:** Technical founders who immediately appreciate RFC 7208 recursive lookup checks and embeddable SVG badges.
