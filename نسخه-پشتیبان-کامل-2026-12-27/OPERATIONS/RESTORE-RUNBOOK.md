# Disaster Recovery Runbook

## Rule zero
Never restore over production first. Restore into a new isolated Supabase project and a non-production hostname/Worker. Keep the existing production project, domain routes and Worker deployment unchanged until validation passes.

## Recovery order
1. Retrieve the matching source snapshot by source commit `7a41d722b44c7e522f714eb65952af120b8ecc28`.
2. Verify every tracked source path, mode, size and blob SHA against `MANIFEST.json`.
3. Install exact Node.js/package versions from the lockfile and repository configuration; use the repository's own build scripts.
4. Recreate Cloudflare Worker service, compatibility date/flags, bindings, custom domains, routes, cache settings, observability and WAF/rules from private configuration records. Re-enter secrets from the private secret manager; do not reuse any secret copied into Git.
5. Restore Supabase schema, functions, grants, RLS policies, triggers, indexes, extensions and migrations into a new project.
6. Restore application data and supported Auth configuration/data through documented Supabase mechanisms.
7. Restore Storage bucket definitions and every object byte; compare object counts, total bytes and SHA-256 hashes.
8. Restore Edge Function `client-intake` from the exact source in this backup, set its required secrets, then test CORS, validation, rate limiting and RPC.
9. Reconnect Google Search Console/GA4 only using newly issued/re-authorized credentials. Verify site URL, sitemap, analytics event delivery and ownership.
10. Build and deploy to a staging Worker and staging domain.
11. Run the full MCI/Irancell and form/contact regression matrix in `INCIDENT-HISTORY.md`.
12. Verify restore data counts, checksums, auth access, article/version/audit integrity, Storage downloads, RLS behavior, and application smoke tests.
13. Only after explicit owner approval, plan production cutover with a rollback deployment and DNS/route plan.

## Required restore evidence
- Restore timestamp and source backup IDs.
- Git source commit and successful manifest comparison.
- Database dump file SHA-256 and exact PostgreSQL version.
- Schema/table/column/index/constraint/policy/function/trigger counts before and after.
- Per-table row counts before and after (with sensitive values excluded from logs).
- Auth user/identity counts using supported export methods.
- Storage bucket/object counts, total bytes, and per-object SHA-256.
- Edge Function source hash/version and deployment status.
- Cloudflare Worker version ID, bindings list (names/types only), routes and custom domain status.
- Smoke-test report for homepage, form, floating dock, footer, and all contact links.
- A successful restore test, not just a successful upload.

## Supabase-specific caution
Supabase database backups do not include Storage object bytes. The default CLI `supabase db dump` excludes data, custom roles and managed schemas such as Auth and Storage. Do not assume one SQL dump captures the whole Supabase project. Follow current Supabase docs and restore into a new project before any production operation.

## Cloudflare-specific caution
The deployed compiled Worker package was too large for the available API transfer path (56,434,798 bytes versus a 32 MiB connector limit). The Git source tree and deployment metadata are preserved, but this is not a binary rollback package. Keep Cloudflare's own deployment/version history available and create a reproducible build artifact in private artifact storage during the full backup stage.


## Live production baseline captured 2026-12-27
Use `OPERATIONS/PRODUCTION-DATA-INVENTORY-2026-12-27.json` as the sanitized baseline for reconciliation. It identifies the production ref separately from staging and records current table counts, Auth counts, Storage object count/bytes, migration count, Edge Function version and cron/Vault counts. Re-query counts immediately before export because these values can change.

## Export verification additions
- Confirm CLI `Target:` resolves to `jroflcmiczfwtmiaxmpd` before accepting output.
- Export application schema and data separately; export custom roles separately.
- Preserve migration history separately if it is not represented by the checked-in migrations.
- Do not infer Auth restoreability from a table count. Use Supabase's documented Auth migration/recovery process and validate sign-in in isolated staging.
- For Storage, enumerate every object, download object bytes, preserve metadata, and compare SHA-256 per object. A database row count is not an object backup.
- Encrypt all SQL/Auth/Storage artifacts before moving them to private storage. The recovery key must be stored separately/offline.


## Storage restore gate
Restore the bucket `mavis-article-images` as a public bucket with allowed MIME `image/webp` and 3 MiB object-size limit. Restore all 6 object files (377,056 bytes total) and compare SHA-256 values per file. Only after file hashes match should the app be pointed at the restored bucket. The production bucket is public; do not make it private as an accidental part of recovery.

## Auth recovery gate
The logical application-schema dump excludes managed `auth` and `storage` schemas. Restore Auth from a verified Supabase physical/daily backup or supported project-clone/restore workflow; do not assume the app-schema SQL dump includes password hashes or identities. Validate a test login and the expected admin role in the isolated target before any DNS or production cutover.
