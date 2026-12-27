# Private Data Export Plan

## Security requirement
The GitHub repository `ahmadmousavi5908-crypto/vakilsite` is PUBLIC. Never put unencrypted database dumps, contact requests, Auth records, Storage object bytes, OAuth refresh tokens, Cloudflare secrets, API keys, passwords, or encryption keys in this repository.

The actual data archive must go to a private repository or private object storage with access restricted to the owner, encryption at rest and in transit, and a separate recovery key stored offline.

## Production database
Target: Supabase project `jroflcmiczfwtmiaxmpd` only. Do not accidentally export staging `srbwniqhaxwaoepjfizf` as production.

Required logical artifacts:
- schema and DDL for application-owned schemas;
- application data for `public`, `mavis_private` and any required custom schemas;
- indexes, constraints, sequences, views, functions, triggers, policies and grants;
- extension names and installed versions;
- migration history;
- separate supported Supabase Auth export/backup path;
- Supabase Vault/secret references and required re-provisioning map (not plaintext secrets in a public repo).

Supabase CLI reference currently documents `supabase db dump --remote=<project-ref> -f <file>`; its default dump excludes data and custom roles and excludes managed schemas including Auth and Storage. Data-only and role-only exports must be handled separately. This CLI dump alone is not a full-project backup.

Before executing any export:
1. Install/pin a current Supabase CLI version and inspect `supabase --help` and `supabase db dump --help`.
2. Verify the resolved target printed by CLI is exactly `jroflcmiczfwtmiaxmpd`.
3. Capture schema dump, application data dump and role/grant information into separate files.
4. Calculate SHA-256 for each output.
5. Encrypt outputs before upload.
6. Keep the decryption key outside GitHub and outside the archive.
7. Do not put database password or connection string in command history, logs, repo files or chat.

## Storage
Supabase database backups do not include Storage object bytes. Enumerate all buckets and objects using supported Storage APIs/CLI; download each object; preserve path, content type, cache control, metadata and byte size; calculate SHA-256; encrypt archive; compare source/destination object counts and hashes. The current metadata inventory showed one bucket and six objects, but this is a historical point-in-time count and must be re-enumerated during export.

## Auth and sessions
Preserve user/account data using supported Supabase platform backup/restore. Do not treat refresh tokens, active sessions, MFA secrets or one-time tokens as portable application backup. Re-establish secrets and require users/admin to reauthenticate as appropriate after disaster recovery.

## Cloudflare
Capture:
- Worker script source and a reproducible build artifact;
- compatibility date and flags;
- bindings names/types and secret names (never secret values);
- Worker versions/deployments and routes;
- custom domains, DNS records, zone settings, cache rules, WAF/security rules, redirects, environment variables, observability and cron triggers;
- account and zone identifiers for recovery reference.
Re-provision secret values from a separate password manager/secret manager. The current connector could not transfer the compiled Worker payload because its API response exceeded 32 MiB.

## GitHub
Preserve source snapshot, commit history, tags, workflow definitions, deployment manifests, repository settings and branch protections. GitHub Actions/environment secrets and app installation credentials require separate secure re-entry. Since the current repository is public, create a private destination before uploading sensitive artifacts.

## Historical diagnostics and service records
This public backup already preserves the recoverable incident history known at the time of export: MCI/Irancell symptoms, floating contact dock, form, footer, cache misses, RUM/Lighthouse measurements, relevant deployment/PR/commit references, GSC/GA4/GTM state and launch milestones. For raw logs and analytics, export provider-retained records to private storage where available. Historical ephemeral network traces cannot be reconstructed if the provider has already expired them; retain future RUM and diagnostic exports on a scheduled basis.

## Acceptance criteria
- Encrypted archives exist in private storage.
- Every artifact has SHA-256, byte size, timestamp and source identifier.
- Database schema and row counts reconcile after restore.
- Auth recovery path validated.
- Every Storage object hash matches.
- Worker rebuild/deployment succeeds on a staging domain.
- Forms, floating dock, footer, all contact channels, analytics, redirects and MCI/Irancell regression matrix pass.
- A written restore test is signed off before calling this a complete backup.


## Verified production inventory — 2026-12-27
A fresh read-only inventory was taken against production project `jroflcmiczfwtmiaxmpd` (not staging). The project is ACTIVE_HEALTHY in eu-west-1 on PostgreSQL 17.11.0.011. The sanitized counts and table-level row counts are recorded in `PRODUCTION-DATA-INVENTORY-2026-12-27.json`. This is metadata, not a data export.

Important findings:
- Application schemas contain 14 public tables and 5 `mavis_private` tables.
- Auth metadata reports 1 user, 1 identity, 14 sessions and 256 refresh-token rows. These are counts only; no auth payload was exported.
- Storage currently reports 1 bucket, 6 objects and 377,056 total bytes. Object bytes remain unexported.
- 25 migration records and one active `client-intake` Edge Function (version 3) were observed.
- Vault contains zero secret records; one cron job exists. Cloudflare/GitHub/Google secrets are separate and still require private re-provisioning records.

## Exact production database export sequence (Supabase CLI v3)
The current CLI uses explicit `--remote` because v3 defaults database commands to local. It prints a `Target:` line; verify that it resolves to production before accepting any artifact. Use a Session Pooler URL if the runner has no IPv6 connectivity. Keep `SUPABASE_DB_URL` in a private environment variable/secret, never in the command line literal, repository, logs or chat.

```bash
set -euo pipefail
: "${SUPABASE_DB_URL:?Set the production Session Pooler connection string securely}"
EXPECTED_PROJECT_REF="jroflcmiczfwtmiaxmpd"
OUT_DIR="supabase-production-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -m 700 "$OUT_DIR"

supabase --version
supabase db dump --remote="$SUPABASE_DB_URL" --role-only -f "$OUT_DIR/roles.sql"
supabase db dump --remote="$SUPABASE_DB_URL" --schema public,mavis_private -f "$OUT_DIR/schema.sql"
supabase db dump --remote="$SUPABASE_DB_URL" --schema public,mavis_private --data-only --use-copy -f "$OUT_DIR/data.sql"

sha256sum "$OUT_DIR"/*.sql > "$OUT_DIR/SHA256SUMS"
```

This command sequence is an export recipe, not an export already performed. Before production use, inspect the CLI's printed `Target:` output and compare the project ref/host to `jroflcmiczfwtmiaxmpd`; abort on mismatch. The current CLI reference says the default dump omits data and custom roles, and managed schemas such as Auth and Storage. Do not treat these three SQL files as a full Supabase backup. Auth-managed schema/data, migration history, Storage metadata/object bytes, Vault key material, cron configuration, and platform settings need separate, documented handling. Never copy active refresh-token/session records into routine recovery archives unless a specifically approved security plan requires them.

The Supabase documentation's current v3 examples use separate role, schema and data dumps, and explicitly warn never to back up plaintext data to a public repository. References: https://supabase.com/docs/reference/cli/supabase-db-dump and https://supabase.com/docs/guides/deployment/ci/backups .

## Non-negotiable completion gate
The public source branch is not a destination for SQL dumps, Auth exports, client records, Storage bytes or secret material. Create a separate PRIVATE repository or private encrypted object store first. The full data export must be encrypted before transfer; retain the recovery key offline. Do not claim completion until private artifacts exist, checksums reconcile, and a restore has been tested in an isolated environment.


## Exact Storage bucket and safe copy commands
Production currently has one public bucket:
- Bucket: `mavis-article-images`
- Public: `true`
- Allowed MIME: `image/webp`
- File-size limit: 3,145,728 bytes
- Objects: 6
- Total bytes: 377,056

The following Supabase CLI v3 commands are the supported method to list and download the object bytes. Run them only in a private local backup directory after configuring the project ref:
```bash
export SUPABASE_PROJECT_REF="jroflcmiczfwtmiaxmpd"
mkdir -p "$OUT_DIR/storage"
supabase storage ls "ss:///mavis-article-images" --recursive --remote="$SUPABASE_PROJECT_REF" --experimental \
  > "$OUT_DIR/storage/object-list.txt"
supabase storage cp "ss:///mavis-article-images" "$OUT_DIR/storage/mavis-article-images" \
  --recursive --remote="$SUPABASE_PROJECT_REF" --experimental
```
After download, compare the local file count and total byte size to the live inventory (6 objects / 377,056 bytes), then generate SHA-256 per object. A matching count and total size are necessary but not sufficient; each file checksum must be retained. Do not write the files to the public source repository.

## Auth and managed-schema boundary
The CLI `db dump` excludes Supabase-managed schemas including `auth` and `storage`. The app-schema SQL dumps therefore do not include Auth users, identities, MFA factors, sessions or refresh tokens. Never claim that Auth has been backed up by the `public,mavis_private` dump. Use the Supabase-managed physical/daily backup or PITR recovery path for Auth and other managed database state, and validate recovery on a separate project. The exact plan retention and latest recovery point for production have not yet been queried, so they remain unverified.

Supabase's docs say automatic daily database backups are available on Pro/Team/Enterprise, with retention depending on plan, and that Storage object bytes are excluded. Check the actual project's Database > Backups panel or Management API before relying on this safety net. References: https://supabase.com/docs/guides/platform/backups and https://supabase.com/docs/guides/storage/management/download-objects .


## Recheck result — 2026-12-27
- The production Supabase project `jroflcmiczfwtmiaxmpd` is confirmed under the connected Supabase account labelled `Abmad`; its current status is `ACTIVE_HEALTHY` in `eu-west-1` on PostgreSQL `17.11.0.011`.
- The staging project `srbwniqhaxwaoepjfizf` is visible under the other connected Supabase accounts and is `INACTIVE`. Never substitute it for production.
- Both connected GitHub accounts were re-listed. Neither exposes a repository named `vakilsite-private-backups`. The current `vakilsite` source repository remains public.
- Therefore, the next safe step is for the owner to create an empty PRIVATE repository named `vakilsite-private-backups` under `ahmadmousavi5908-crypto`, then grant the connected GitHub integration access to it. Do not send database passwords, API keys, or encryption keys in chat.
- Once the destination is visible, resume with encrypted SQL exports, Storage object download plus per-object SHA-256, managed Auth recovery verification, Cloudflare secret re-provisioning inventory, and an isolated restore test. No production changes are required for these steps.


## Alternate destination check — 2026-12-27
- A read-only search of the connected Dropbox account found no existing `vakilsite-private-backups` folder.
- Dropbox is not used as an automatic fallback: creating a new folder requires a confirmed exact destination, and the available upload connector requires a conversation file attachment rather than accepting a raw database dump stream. No sensitive production data was uploaded.
- The current GitHub repository is public; neither connected GitHub account exposes the required private repository. Do not write SQL data, Storage bytes, Auth data, or secret values to the public source repository.
