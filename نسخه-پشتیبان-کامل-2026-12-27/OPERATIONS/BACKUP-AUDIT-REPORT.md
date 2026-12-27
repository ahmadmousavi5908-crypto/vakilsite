# Backup Audit Report

Audit date: 2026-12-27
Branch: `backup/complete-source-snapshot-20261227`
Source commit: `7a41d722b44c7e522f714eb65952af120b8ecc28`
Source snapshot audit baseline: `47261d58404ed8c7cc23d6af5aa63467a6de1ca0`

## Verification pass 1 — source inventory
- Fetched the recursive Git tree for the source commit.
- Confirmed the source tree was not truncated.
- Counted 623 tree entries, including 519 blobs.
- Compared copied source-file count to manifest: 519/519.

## Verification pass 2 — path identity
- Compared every relative source path from `SOURCE/` against `MANIFEST.json`.
- Result: all paths matched; no missing or extra source file.

## Verification pass 3 — content identity
- Compared each Git blob SHA, file mode and reported size against the source manifest.
- Result: all 519 source files matched exactly.

## Verification pass 4 — repository integrity and operational docs
- Confirmed backup branch head was checked against the audited backup commit during the source snapshot audit.
- Confirmed `main` still points to source commit `7a41d722b44c7e522f714eb65952af120b8ecc28` at that audit.
- Confirmed the operational documents and Edge Function source were present and readable.
- Confirmed deployed Edge Function source includes the expected `submit_public_client_intake` RPC call.
- Result: all checks passed for the source snapshot.

## Verification pass 5 — live production metadata (2026-12-27)
- Resolved the production Supabase project in its owning connected account: `jroflcmiczfwtmiaxmpd`.
- Confirmed production status `ACTIVE_HEALTHY`, region `eu-west-1`, PostgreSQL `17.11.0.011`.
- Re-enumerated 14 public and 5 `mavis_private` application tables.
- Captured sanitized row counts for application tables and counts-only Auth metadata.
- Queried Storage metadata: 1 bucket, 6 objects, 377,056 bytes.
- Confirmed 25 migration records, one active `client-intake` function at version 3, zero Vault secret records and one cron job.
- Saved the sanitized snapshot in `OPERATIONS/PRODUCTION-DATA-INVENTORY-2026-12-27.json`.
- No client content, credentials, token values, object names or raw user records were copied into the public repository.

## What this audit does NOT prove
- PostgreSQL application rows have been exported.
- Auth users/identities have been exported and can be restored.
- Storage object bytes have been copied.
- Cloudflare secrets, GitHub secrets, OAuth credentials or DNS/rules have been reconstructed.
- A new staging environment can be restored and run.
- A full end-to-end disaster recovery has succeeded.

## Final status
`SOURCE_SNAPSHOT_VERIFIED` — PASS.
`OPERATIONAL_DOCUMENTATION_CAPTURED` — PASS.
`PRODUCTION_METADATA_REINVENTORIED` — PASS (metadata/counts only).
`PRODUCTION_DATABASE_EXPORT` — NOT DONE.
`AUTH_EXPORT_AND_RESTORE_VALIDATION` — NOT DONE.
`STORAGE_OBJECT_EXPORT` — NOT DONE.
`SECRET_AND_ACCOUNT_CONFIGURATION_BACKUP` — NOT DONE.
`RESTORE_TEST` — NOT DONE.

The source snapshot and metadata inventory are verified. This is not yet a complete disaster-recovery backup. Do not relabel it as complete until encrypted private exports, checksums, and an isolated restore test all pass.


## Verification pass 6 — live Cloudflare production metadata (2026-12-27)
- Queried Worker `vakilahmadmousavi-ir` in account `01718af5c2dfbfe5e4ccedb0fd130cc2`.
- Captured Worker compatibility date `2026-11-11`, flags `nodejs_compat` and `enable_ctx_exports`, usage model and binding names/types only.
- Paginated and captured all 351 Worker version metadata records and all 351 deployment metadata records returned by the API.
- Confirmed latest version number 351, latest deployment is 100% on version `7522e839-e8aa-4c27-88a4-928b3549f799`.
- Captured both custom hostnames (apex and www), all 4 DNS records, and zero zone Worker routes.
- Saved the sanitized full metadata inventory in `OPERATIONS/CLOUDFLARE-PRODUCTION-INVENTORY-2026-12-27.json`.
- No Worker secret values or Google verification TXT values were exported.
- Compiled Worker package bytes, secret values, complete zone settings/rules/access configuration and isolated restore remain outstanding.

## Updated audit status
`CLOUDFLARE_VERSION_AND_DEPLOYMENT_METADATA` — PASS (351/351 versions and 351/351 deployments).
`CLOUDFLARE_COMPILED_WORKER_EXPORT` — NOT DONE.
`CLOUDFLARE_SECRET_AND_ZONE_CONFIGURATION_EXPORT` — NOT DONE.


## Verification pass 7 — production schema and platform metadata
- Captured all 19 application base tables and one view across `public` and `mavis_private`.
- Captured columns, data types, nullability, defaults, identity/generated markers, constraints, indexes, RLS flags, policies, and non-internal triggers.
- Captured 42 application function signatures with return types, language, volatility, SECURITY DEFINER status, and function configuration; function bodies were intentionally not exported in this public metadata file.
- Captured all 25 production migration records and the 78-extension catalog. Six extensions/languages report an installed version: `supabase_vault`, `plpgsql`, `uuid-ossp`, `pg_stat_statements`, `pgcrypto`, and `pg_cron`. The remaining catalog entries are not represented as installed.
- Retrieved the live `client-intake` Edge Function v3. Both deployed source files match the archived copies byte-for-byte (5,883-byte entrypoint and 2,435-byte shared validator).
- Metadata files: `PRODUCTION-SCHEMA-METADATA-2026-12-27.json` and `PRODUCTION-MIGRATIONS-EXTENSIONS-2026-12-27.json`.

`PRODUCTION_SCHEMA_METADATA_CAPTURED` — PASS.
`PRODUCTION_MIGRATION_AND_EXTENSION_INVENTORY` — PASS.
`EDGE_FUNCTION_SOURCE_MATCH` — PASS (both files exact match).
`PRODUCTION_DATABASE_ROW_EXPORT` — NOT DONE.
`AUTH_EXPORT_AND_RESTORE_VALIDATION` — NOT DONE.
`STORAGE_OBJECT_BYTES_EXPORT` — NOT DONE.


## Verification pass 8 — Storage bucket and scheduled retention metadata
- Confirmed the production Storage bucket is `mavis-article-images`, public, WebP-only, 3 MiB maximum file size.
- Confirmed 6 objects / 377,056 bytes and recorded the metadata.
- Confirmed the active retention job `mavis-client-intake-retention-90d` runs hourly (`0 * * * *`).
- No object names, object bytes or client intake records were exported.
- Added exact CLI v3 Storage list/copy commands and per-file checksum requirements to the private export plan.
- Added Auth managed-schema exclusion and restore gates.

`STORAGE_BUCKET_METADATA_CAPTURED` — PASS.
`STORAGE_OBJECT_BYTES_EXPORT` — NOT DONE.
`CRON_RETENTION_METADATA_CAPTURED` — PASS.
`AUTH_MANAGED_BACKUP_VERIFIED` — NOT DONE.


## Verification pass 9 — destination and production access recheck (2026-12-27)
- Rechecked both currently connected GitHub accounts and all repositories visible to them. The expected private destination `vakilsite-private-backups` is not present in either account's accessible repository list.
- Rechecked Supabase account ownership instead of assuming the first connected account was production. The production project `jroflcmiczfwtmiaxmpd` is visible under the connected account labelled `Abmad` and reports `ACTIVE_HEALTHY`, region `eu-west-1`, PostgreSQL `17.11.0.011`.
- The other connected Supabase accounts expose only the staging project `srbwniqhaxwaoepjfizf` (currently `INACTIVE`). Production and staging refs are explicitly distinguished in the export plan.
- No database dump, Storage download, Auth export, secret export, production write, or restore test was attempted in this pass. This avoids placing private production data in the public repository or using the wrong account/project.

`PRODUCTION_PROJECT_ACCOUNT_AND_HEALTH_RECHECK` — PASS.
`PRIVATE_BACKUP_DESTINATION_ACCESSIBLE` — BLOCKED (destination absent from both connected GitHub accounts).
`PRODUCTION_DATABASE_EXPORT` — NOT DONE.
`STORAGE_OBJECT_BYTES_EXPORT` — NOT DONE.
`RESTORE_TEST` — NOT DONE.


## Verification pass 10 — alternate private destination check (2026-12-27)
- Checked the connected Dropbox account for an existing folder named `vakilsite-private-backups`; no matching destination was found.
- No new Dropbox folder was created because the connector requires a separately confirmed exact folder-creation plan, and its upload action accepts only an explicit conversation file attachment, not arbitrary database exports or generated server-side dump streams.
- No production data was moved to Dropbox, GitHub, or any public destination.

`ALTERNATE_PRIVATE_DESTINATION_DISCOVERY` — COMPLETE; no pre-existing destination found.
`PRIVATE_DATA_TRANSFER` — BLOCKED pending an approved private destination and a supported secure export path.
