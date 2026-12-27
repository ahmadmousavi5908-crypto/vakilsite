# Backup Audit Report

Audit date: 2026-12-27
Branch: `backup/complete-source-snapshot-20261227`
Source commit: `7a41d722b44c7e522f714eb65952af120b8ecc28`
Latest backup commit at time of audit: `47261d58404ed8c7cc23d6af5aa63467a6de1ca0`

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
- Confirmed backup branch head points to the audited backup commit.
- Confirmed `main` still points to source commit `7a41d722b44c7e522f714eb65952af120b8ecc28`.
- Confirmed all seven operational documents/source files existed and were readable.
- Confirmed deployed Edge Function source includes the expected `submit_public_client_intake` RPC call.
- Result: all checks passed.

## What this audit does NOT prove
- It does not prove that PostgreSQL rows have been exported.
- It does not prove that Auth users/identities can be restored.
- It does not prove Storage object bytes have been copied.
- It does not prove Cloudflare secrets, GitHub secrets, OAuth credentials or DNS/rules have been reconstructed.
- It does not prove that a new staging environment can be restored and run.
- It does not prove a full end-to-end disaster recovery.

## Final status
`SOURCE_SNAPSHOT_VERIFIED` — PASS.
`OPERATIONAL_DOCUMENTATION_CAPTURED` — PASS.
`PRODUCTION_DATABASE_EXPORT` — NOT DONE.
`STORAGE_OBJECT_EXPORT` — NOT DONE.
`SECRET_AND_ACCOUNT_CONFIGURATION_BACKUP` — NOT DONE.
`RESTORE_TEST` — NOT DONE.

Do not mark this backup complete until all NOT DONE items have evidence and a successful isolated restore test.
