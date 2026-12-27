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
