# Comprehensive Backup Index

Snapshot date: 2026-12-27
Repository: `ahmadmousavi5908-crypto/vakilsite`
Backup branch: `backup/complete-source-snapshot-20261227`
Source commit: `7a41d722b44c7e522f714eb65952af120b8ecc28`

## What is preserved in this branch

1. `SOURCE/`: all 519 Git-tracked source files from the exact source commit, including hidden files and tracked project configuration.
2. `MANIFEST.json`: source paths, modes, sizes, and Git blob SHAs.
3. `OPERATIONS/SYSTEM-INVENTORY.md`: verified platform, hosting, deployment, domain, and integration inventory.
4. `OPERATIONS/SUPABASE-INVENTORY.md`: verified database structure counts, migration history, extension/function inventory and known data categories. No client records or secrets are copied here.
5. `OPERATIONS/INCIDENT-HISTORY.md`: known speed, MCI/Irancell, contact dock, intake form, footer, cache and deployment incident history recovered from project records.
6. `OPERATIONS/RESTORE-RUNBOOK.md`: recovery sequence, safety gates and validation requirements.
7. `OPERATIONS/SUPABASE_EDGE_FUNCTIONS/`: exact deployed source for the active `client-intake` Edge Function and its shared validator, as returned by the connected Supabase project.
8. `OPERATIONS/BACKUP-AUDIT-REPORT.md`: four-pass source verification report and explicit status of all uncompleted disaster-recovery items.
9. `OPERATIONS/PRIVATE-DATA-EXPORT-PLAN.md`: secure export requirements for database, Auth, Storage, Cloudflare and historical provider data.
10. `OPERATIONS/CLOUDFLARE-TELEMETRY-2026-12-27.json`: sanitized 30-day production Worker telemetry, error counts, CPU-limit events, HTTP status distribution and the small MCI ASN sample.

## Critical distinction: source snapshot versus complete disaster-recovery backup

This branch is a verified source and operations-record snapshot. It is **not yet a complete recoverable copy of production data**. The following artifacts still need to be exported to a private, encrypted destination and verified by a restore test:

- Full PostgreSQL logical dump including schema, application data, required roles/grants and migration state. Supabase CLI's default `db dump` excludes data, custom roles, Auth and Storage schemas unless handled separately; see official documentation.
- Supabase Auth users, identities and supported auth configuration (sensitive; do not export refresh tokens/sessions as portable credentials).
- Storage object bytes (not only `storage.objects` metadata).
- Supabase Vault secret values and Edge Function environment secret values.
- Cloudflare Worker secret values, account-level secrets, DNS/zone settings, routes/custom domains, WAF/cache/rules and deployment assets.
- GitHub Actions secrets, environment secrets, deploy keys, app/OAuth credentials and repository settings.
- Analytics/search-console source exports and historical raw diagnostics if the provider still retains them.
- External contact channel settings and ownership/recovery details for WhatsApp, Bale, Rubika and Instagram.

No secret value, private client record, phone number, OAuth token, password, or database connection string belongs in this public repository.

## Verification state

- Source files: 519/519 path, mode, size and Git blob SHA matched against source manifest.
- Source parent commit: verified.
- Main branch unchanged during snapshot creation.
- Operations documents: captured from connected platform metadata and prior project records; each claim is labeled by evidence type.
- Database contents and Storage object bytes: **not exported or restore-tested**.
- Full Cloudflare compiled Worker package: API response was 56,434,798 bytes and exceeded the connector's 32 MiB transfer limit; deployed metadata/settings were captured, while source remains preserved in `SOURCE/`.
- End-to-end restore test: **not yet performed**.

A backup must not be called complete until the missing private exports are present, checksummed, and restored into isolated staging services with row/object counts and application smoke tests passing.


## Latest verification update — 2026-12-27
A fresh read-only production inventory was added:
- `OPERATIONS/PRODUCTION-DATA-INVENTORY-2026-12-27.json`
- `OPERATIONS/PRIVATE-DATA-EXPORT-PLAN.md` now includes the Supabase CLI v3 export sequence and explicit target verification.
- `OPERATIONS/RESTORE-RUNBOOK.md` now includes production inventory reconciliation gates.
- `OPERATIONS/BACKUP-AUDIT-REPORT.md` records the new metadata verification pass and keeps all uncompleted backup stages visibly marked NOT DONE.

Current production baseline: 14 public tables, 5 `mavis_private` tables, 1 Auth user, 1 identity, 1 Storage bucket, 6 Storage objects (377,056 bytes), 25 migration records, and active `client-intake` Edge Function v3. These are counts/metadata only; no private rows or file bytes were exported.

## Completion status
- Source snapshot: verified (519/519 source files).
- Production metadata: re-inventoried and recorded.
- Database row export: not yet performed.
- Auth export/restore: not yet validated.
- Storage object bytes: not yet archived.
- Secrets and account configuration: not yet privately archived.
- Isolated full restore test: not yet performed.

Do not use this index as evidence that the full disaster-recovery backup is complete.

Cloudflare production metadata is also captured in `OPERATIONS/CLOUDFLARE-PRODUCTION-INVENTORY-2026-12-27.json`, including all 351 Worker versions and all 351 deployment records, both custom hostnames, all 4 DNS records, compatibility settings, and binding names/types only. Compiled Worker bytes, secret values and full zone security settings remain unexported.


Additional production metadata:
- `OPERATIONS/PRODUCTION-SCHEMA-METADATA-2026-12-27.json`: 19 base tables, 1 view, 42 function signatures, columns, constraints, indexes, RLS policies and triggers.
- `OPERATIONS/PRODUCTION-MIGRATIONS-EXTENSIONS-2026-12-27.json`: all 25 migration records, 78 extension catalog entries with installed versions distinguished, and live Edge Function metadata.
- Live deployed `client-intake` v3 source was compared byte-for-byte against both archived source files; both matched.


## Additional verified production inventory — 2026-12-27
- `OPERATIONS/PRODUCTION-SCHEMA-METADATA-2026-12-27.json`: 19 base tables, 1 view, 42 application function signatures, full columns, constraints, indexes, RLS flags/policies and user triggers.
- `OPERATIONS/PRODUCTION-MIGRATIONS-EXTENSIONS-2026-12-27.json`: all 25 migrations, 78 extension catalog entries with installed versions identified, and live Edge Function metadata.
- `OPERATIONS/PRODUCTION-DATA-INVENTORY-2026-12-27.json`: production Auth counts, exact Storage bucket metadata, object count/bytes, and hourly retention cron job.
- `OPERATIONS/CLOUDFLARE-PRODUCTION-INVENTORY-2026-12-27.json`: all 351 Worker versions and all 351 deployments, custom domains, DNS, binding names/types and compatibility settings.
- Live deployed `client-intake` v3 source was retrieved; both source files match the archived copies byte-for-byte.

## Current hard boundary
No PostgreSQL row dump, Auth managed-data export, Storage object bytes, Cloudflare secret values, private account configuration bundle, or isolated restore has been completed. The current repository is public; do not put those artifacts here. Keep this backup classified as source + metadata verified, not a complete disaster-recovery backup.
