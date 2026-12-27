# System Inventory (verified 2026-12-27)

## GitHub
- Repository: `ahmadmousavi5908-crypto/vakilsite`
- Visibility: PUBLIC (confirmed through GitHub repository metadata).
- Default branch: `main`.
- Backup branch: `backup/complete-source-snapshot-20261227`.
- Source commit: `7a41d722b44c7e522f714eb65952af120b8ecc28`.
- Source inventory at that commit: 623 tree entries, 519 blobs, 104 tree entries/directories.
- Main branch was not changed by this backup operation.
- Because the repository is public, this branch must contain source and non-sensitive operational records only.

## Application/runtime
- Public domain: `vakilahmadmousavi.ir`; canonical host is root domain.
- `www.vakilahmadmousavi.ir` is configured to redirect to canonical root in Worker source.
- Framework recorded in project context: Next.js 16.4.6, React 19.3, Tailwind CSS 4.
- Runtime architecture: Next.js through OpenNext on Cloudflare Workers; this is not a traditional Node.js shared-host deployment.
- Main Worker service: `vakilahmadmousavi-ir`, production environment.
- Cloudflare account ID: `01718af5c2dfbfe5e4ccedb0fd130cc2`.
- Cloudflare zone ID: `64fec8ea649d9897521b41aa3fb42a26`.
- Root and www custom domains were observed enabled on the same production Worker service.
- DNS root and www AAAA records were observed proxied and Worker-origin mapped.
- Last observed 100% production deployment: 2026-12-17 21:05:00 UTC, deployment `67dfcf55-e94e-4384-8660-406a2c998ecd`, version `7522e839-e8aa-4c27-88a4-928b3549f799`.
- Worker compatibility date: `2026-11-11`.
- Compatibility flags: `nodejs_compat`, `enable_ctx_exports`.
- Usage model: `standard`.
- Worker observability/log persistence: enabled; invocation logs enabled.
- Worker cache options: enabled; cross-version cache disabled.
- Non-secret binding names observed: `AI`, `ASSETS`, `BROWSER`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `INDEXNOW_KEY`. No values of secret bindings are recorded here.
- `INDEXNOW_KEY` is a secret-text binding; its value was not retrieved or recorded.
- Full compiled Worker content retrieval failed because the response size was 56,434,798 bytes, exceeding the connector's 32 MiB transfer limit. Do not treat metadata capture as a binary deployment backup.

## Supabase production
- Project name: `vakilsite`.
- Project ref: `jroflcmiczfwtmiaxmpd`.
- Region: `eu-west-1`.
- Status at inspection: `ACTIVE_HEALTHY`.
- PostgreSQL engine: 17; server version observed as 17.11.
- Project created: 2026-10-31.
- Production URL hostname: `jroflcmiczfwtmiaxmpd.supabase.co` (public endpoint only; no credentials recorded).
- Staging project ref: `srbwniqhaxwaoepjfizf`; prior inspection indicated inactive/paused. Never assume it is production.
- Production inventory counts at inspection: 41 non-system schemas; 63 base tables; 4 views; 153 routines; 19 non-internal triggers; 23 RLS policies; 6 installed extensions reported by the summary query. The separate extension listing exposed a larger catalog of available extensions, not all necessarily installed. Confirm installed extensions using `pg_extension` in the actual dump.
- Active Edge Function: `client-intake`, version 3, status ACTIVE, verify_jwt false, deployed source hash `b17aae744b32becca2bd0443dcf09f4131c1e27b5c30637154783874a4ae69b6`.
- Storage metadata inventory previously showed one bucket and six objects. Object bytes have not been exported.

## Site services and measurement
- GA4 measurement ID: `G-4W4H01THN5`.
- Google Tag Manager container: `GTM-5LZ88DTT`; earlier diagnostics reported it was not detected consistently.
- Search Console property: `sc-domain:vakilahmadmousavi.ir`.
- Sitemap was submitted 2026-11-20; prior report showed success with 29 URLs and zero videos, with later processing/page-not-found reports.
- Public contact channels: WhatsApp, Bale, Rubika; Instagram handle: `vakilahmadmousavi`.
- Business identity requirement: public wording “وکیل سید احمد موسوی”; retain “وکیل پایه یک”.
- The floating contact dock, admission/intake form, footer contact list and mobile homepage form are critical smoke-test surfaces.

## External account material not captured
Cloudflare account secrets, GitHub Actions/environment secrets, Google OAuth refresh tokens, GA4/GSC account access, social channel credentials, email recovery methods and domain registrar credentials are not exportable through the metadata-only calls used for this inventory. Record secret *names and ownership* in a private vault, never values in this public repository.


## Cloudflare production metadata — 2026-12-27
- Account ID: `01718af5c2dfbfe5e4ccedb0fd130cc2`.
- Zone: `vakilahmadmousavi.ir` (`64fec8ea649d9897521b41aa3fb42a26`).
- Worker: `vakilahmadmousavi-ir`.
- Compatibility date: `2026-11-11`; flags: `nodejs_compat`, `enable_ctx_exports`.
- Bindings inventory: AI, ASSETS, BROWSER, INDEXNOW_KEY (secret binding name only), NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL. No secret values were accessed.
- All 351 Worker versions and all 351 deployments have been captured as metadata.
- Latest production deployment: 100% traffic on version 351, ID `7522e839-e8aa-4c27-88a4-928b3549f799`.
- Custom hostnames: apex and www; DNS zone currently returns 4 records; Worker routes list is empty.
- Full metadata: `OPERATIONS/CLOUDFLARE-PRODUCTION-INVENTORY-2026-12-27.json`.

Compiled Worker bytes, secret values, full zone/rules/access settings, and restore validation are still not archived. The GitHub source snapshot is not a substitute for the compiled package or account configuration.
