# Website Operations and Incident History

This file consolidates the recoverable historical records available during the 2026-12-27 backup operation. It intentionally distinguishes measured values from user-reported symptoms and from changes that were proposed but not deployed.

## Critical mobile/network performance incidents

### 2026-12-14: MCI and Irancell mobile access
- MCI ASN observed as 197207.
- Reported/observed MCI transfer rate: approximately 16–32 KB/s; RTT range approximately 135–246 ms.
- One severe Irancell drop was also observed.
- Worker CPU was not identified as the dominant bottleneck.
- Chrome direct navigation on MCI was slower than entering from Google search results.
- Floating contact details/dock appeared late.
- Lighthouse mobile sample: LCP 3.29 s, TBT 1.27 s, FCP 1.08 s, score 68.
- Cloudflare Challenge contributed approximately 742 ms in that sample; hero image approximately 1.5 s.
- A deployed diagnostic bundle was reduced from 7.8 KB to 1.5 KB.
- Cache observations across 72 Iran requests: 47 dynamic, 12 HIT, 4 UPDATING, 4 MISS (other request classes accounted for the remainder).
- PDX warm HIT TTFB approximately 30 ms; this is not an Iran mobile result.
- Proposed explicit Worker Cache API work must retain private/RSC protections and not be treated as deployed unless verified from a later commit/deployment.

### 2026-12-17 to 2026-12-18: cache path and MCI RUM
- Two cacheable requests showed MISS at approximately 922 ms and EXPIRED at approximately 1,168 ms.
- Response header observed: `Cache-Control: public, max-age=0`; no `Cloudflare-CDN-Cache-Control` header.
- RUM LCP: 3.328 s.
- Contact-data request latency: nearly 1 second.
- No unknown cookie, Supabase session cookie or Cloudflare Challenge cookie was identified as the reason caching was bypassed in that investigation.
- PR #487 remained unpublished; production unchanged at the time of that record.
- Commits `467f7e7`, `3835f79`, `172065d`, `30cee38` addressed cache-test/CI issues. `cf.cacheControl` was considered valid for internal Worker caching; outer gateway cache remained disabled.
- Explicit decision: do not disable Cloudflare security/public rules or deploy speculative cache changes before green CI and real-world MCI validation.
- A later commit `7a41d722b44c7e522f714eb65952af120b8ecc28` changed public HTML cache control from `stale-while-revalidate=600` to `21600` in `custom-worker.js`; release workflow was described as purging cache. This is a source commit record; verify production deployment and actual headers before treating it as live.

## User-reported mobile rendering and contact failures
Across December 2026 reports:
- MCI: initial homepage sometimes renders partially and then stalls.
- Initial request/intake form can appear late or fail to finish.
- Floating contact information/dock appears late.
- Bottom contact/admission list (including WhatsApp/contact actions) can fail to complete.
- Footer and page-end content can remain incomplete.
- At some point Irancell also showed slower initial entry, though it generally completed more of the page than MCI.
- `/?perfdiag=1` was used as a diagnostic route; a report described initial MCI load as good while contact/form remained delayed.
- These symptoms are independent test cases. Passing homepage HTML or Google-result navigation does not prove that the intake form, floating dock, footer or contact actions work.

## Other recorded network/runtime observations
- Cloudflare trace previously reported `colo=ARN`, `loc=IR`, TLS 1.3.
- One root curl sample had TTFB approximately 1.59 s and HTTP/2 HIT but stalled after 65,558 bytes until a 40-second timeout.
- Earlier root request samples had TTFB approximately 1.79 s and hangs around 20–25 seconds.
- Instagram bio-link outage affecting www/root was later reported fixed. Exact final bio URL was not captured in the available records, so this incident cannot be reproduced from the link itself yet.

## Forms, floating contact and intake subsystem
- Current database includes private schema `mavis_private.client_intake_requests` and `client_intake_rate_limits`; migration `20261206112703_create_private_client_intake`.
- Production Edge Function `client-intake` is ACTIVE, version 3, deployed source hash `b17aae744b32becca2bd0443dcf09f4131c1e27b5c30637154783874a4ae69b6`.
- The exact deployed function source and shared validator are stored in this backup under `OPERATIONS/SUPABASE_EDGE_FUNCTIONS/`.
- The function enforces origin `https://vakilahmadmousavi.ir`, POST/OPTIONS, JSON, 2 KiB request body cap, payload validation, honeypot, SHA-256 IP hashing, RPC `submit_public_client_intake`, and rate limiting.
- Function uses secret environment variables `SUPABASE_URL`, `SUPABASE_SECRET_KEYS` (preferred), or legacy `SUPABASE_SERVICE_ROLE_KEY`. Secret values are intentionally not copied.
- Validator consent version: `2026-12-06`.
- Legal areas accepted by deployed validator: criminal-law, family-law, property-law, contracts-and-obligations, claims-and-enforcement, registration-law, labor-social-security, administrative-law, tax-law, insurance-liability, commercial-law, inheritance-estate, legal-consultation.
- Intake smoke tests must verify real successful submission, invalid input, wrong origin, payload too large, honeypot, rate-limit response and admin-only retrieval. Never use real client details in test submissions.

## Historical site launch and deployment milestones
- 2026-11-13: PR #89 and PR #91 merged; commit `fe91cc1`. OpenNext/Cloudflare local build and workerd preview passed; Worker package reported 8.16 MB and 123 static assets. Domain/Supabase configuration prepared. A missing GitHub secret `CLOUDFLARE_API_TOKEN` was reported as blocking deployment at that time; later live deployments confirm the system subsequently went live.
- 2026-12-17 21:05 UTC: current Worker deployment metadata showed version `7522e839-e8aa-4c27-88a4-928b3549f799` at 100%.
- Main technical baseline remains Next.js + OpenNext + Cloudflare Worker; do not conflate main and staging projects.

## Search/SEO and analytics state
- GSC domain property: `sc-domain:vakilahmadmousavi.ir`.
- Sitemap submitted 2026-11-20; earlier status success, 29 URLs, zero videos; later processing/page-not-found reports were noted.
- GA4: `G-4W4H01THN5`.
- GTM: `GTM-5LZ88DTT`, previously reported as not consistently detected.
- Business objective is real consultation/client acquisition, not vanity traffic. Only one consultation lead was reported over a long period, later updated to two total.
- Non-brand Ahvaz commercial queries of interest: `وکیل ملکی اهواز`, `بهترین وکیل اهواز`. Criminal law specialization is a key differentiator.
- Preserve legal service areas and SEO content, structured data, canonical URLs, local signals, analytics events, and contact conversion paths during any migration.

## Cloudflare Workers Observability snapshot (captured 2026-12-27)

A live query against the production Worker observability dataset captured the following 30-day aggregate window (2026-11-27T10:39:59.396Z through 2026-12-27T10:39:59.396Z UTC):
- Worker log events: 5,005 info and 15 error events (5,020 total).
- Average Worker CPU time: approximately 98.12 ms for info events and 7.87 ms for error events.
- P95 wall time: approximately 957.8 ms for info events and 37 ms for error events.
- Explicit `Worker exceeded CPU time limit.` events: 5.
- Separate HTTP response-event aggregation: 4,602 status 200; 1,252 status 404; 204 status 304; 140 status 0; 127 status 301; 18 status 500; 12 status 308; 4 status 204; 2 status 307; 2 status 503. These counts come from a different event aggregation and do not reconcile one-to-one with log-event totals.
- ASN 197207 (previously identified with MCI): 34 events only, all in one short window on 2026-12-22 10:30:04–10:30:42 UTC; 33 responses were 200 and one was 204. Average TCP RTT for the 200 responses was approximately 128.1 ms; P95 was 149 ms. This sample is far too sparse to describe overall MCI quality.
- Error values included automated-looking requests for common database/archive paths such as `/tmp/db.sql`, `*.tar.gz` and old SQL/ZIP backup names. The query did not establish the response status for those individual probes, so this is not proof of data exposure. It is a reason to keep backups outside the public web root and review security controls.

The sanitized aggregate is stored in `OPERATIONS/CLOUDFLARE-TELEMETRY-2026-12-27.json`. Raw event rows, IP addresses, cookies, full request headers and user payloads were deliberately excluded from this public repository.

## Required regression matrix for every future release
Run on physical MCI and Irancell connections, direct Chrome navigation and Google-result navigation, and Instagram in-app browser:
1. First paint, FCP, LCP, INP, CLS, TTFB and full response completion.
2. Hero image decode and layout stability.
3. Homepage first-screen and all lower sections.
4. Intake form render, validation, submit, success/failure states.
5. Floating contact dock open/close and every contact target.
6. Bottom contact/admission list and footer.
7. WhatsApp, Bale, Rubika, Instagram link behavior and canonical redirects.
8. Supabase request latency, HTTP status, cache HIT/MISS/EXPIRED, Worker duration and errors.
9. Cold cache and warm cache runs.
10. No regression in privacy, RLS, CORS, rate limiting or security controls.
