# Supabase Production Inventory (2026-12-27)

Target is explicitly production project `jroflcmiczfwtmiaxmpd`, name `vakilsite`, region `eu-west-1`, PostgreSQL 17.11, status ACTIVE_HEALTHY. Staging ref `srbwniqhaxwaoepjfizf` is a separate project and was previously observed inactive.

## Catalog totals
- 41 non-system schemas (count from information_schema).
- 63 base tables (catalog count; includes Supabase-managed schemas).
- 4 views.
- 153 routines.
- 19 non-internal triggers.
- 23 RLS policies.
- 679 columns.
- 6 extensions reported by the summary query; a separate extension-catalog listing exposed many available extensions, not all necessarily installed. Confirm installed extensions using `pg_extension` in the actual dump.

## Schema/table groups observed
- `auth`: Supabase Auth tables including users, identities, sessions, refresh_tokens, MFA/OAuth/SSO/WebAuthn tables and schema_migrations. Sensitive; must be handled through supported Supabase backup/export procedures.
- `mavis_private`: client_intake_requests, client_intake_rate_limits, editorial_ai_rate_limits, knowledge_search_rate_limits, source_discovery_rate_limits.
- `public`: profiles, site_settings, social_links, mavis_editorial_articles, mavis_sources, mavis_article_sources, mavis_article_versions, mavis_article_approvals, mavis_article_audit_events, mavis_search_console_connections, mavis_source_candidates, mavis_source_candidate_events, mavis_provider_usage_daily, mavis_article_version_images.
- `storage`: buckets, objects, migrations and lifecycle/multipart/vector metadata tables. Object bytes are held outside PostgreSQL and require separate export.
- `cron`: job and job_run_details.
- `realtime`: schema_migrations and subscription.
- `vault`: secrets. Never export plaintext secret values to public GitHub.
- `supabase_migrations`: schema_migrations.

## Migration history returned by Supabase
```text
20261118142254 005_mavis_knowledge_search_rate_limit
20261118142307 007_mavis_editorial_cms_foundation
20261118142314 008_mavis_editorial_draft_write_rpc
20261118142317 009_mavis_source_discovery_rate_limit
20261118142320 010_mavis_source_candidate_import
20261118142322 011_mavis_exact_version_review_workflow
20261118142325 012_mavis_explicit_publication_workflow
20261118142327 013_mavis_archive_rollback_public_reads
20261118142329 014_mavis_search_console_oauth_storage
20261118142335 015_mavis_source_candidate_queue
20261118142338 016_mavis_openalex_daily_budget
20261118142340 017_mavis_local_full_text_search
20261118142354 018_mavis_editorial_cms_unification
20261118142501 006_harden_is_site_admin_execute_acl
20261124084237 20261124000846_mavis_article_images
20261124110615 20261124104157_mavis_article_seo_metadata
20261124110618 20261124104544_mavis_article_seo_snapshot_immutability
20261124110620 20261124105113_mavis_article_seo_override_context_reset
20261124140914 harden_rls_event_trigger_acl
20261124141059 mavis_editorial_assistant_and_manual_sources_reconcile
20261124141102 mavis_legal_record_types_reconcile
20261206112102 revoke_public_table_maintenance_privileges
20261206112703 create_private_client_intake
20261206113102 mavis_invoker_rpc_hardening
20261206114624 restrict_service_role_private_schema
```

## Important data categories
MAVIS includes legal knowledge, editorial article records, immutable article versions, approvals, audit events, article image metadata, source provenance and Google Search Console connection metadata. Site settings, social links and profiles are operational content. Intake requests are private contact data. Auth, refresh tokens and Vault material are sensitive credentials.

A previous list_tables call returned row counts for selected public tables: profiles 1, social_links 3, site_settings 1, mavis_editorial_articles 2, mavis_article_versions 4, mavis_article_approvals 2, mavis_article_audit_events 10, mavis_article_version_images 2; other selected editorial/source tables were 0 at that inspection. These counts are point-in-time observations only, not a substitute for a full row-by-row export.

## Export requirements
Supabase official backup documentation says database backups do not include Storage object bytes. The CLI's default `supabase db dump` does not include data or custom roles, and managed schemas such as auth and storage are excluded by default. Therefore:
1. Capture schema/DDL and grants separately.
2. Capture application data separately.
3. Use supported platform backup/restore for Auth and Supabase-managed schemas; do not blindly dump/restore internal Auth or Storage tables.
4. Export every Storage object byte and verify object count, byte length and SHA-256.
5. Handle Vault and Edge Function secrets separately in a secure secret manager.
6. Restore into an isolated project and validate RLS, functions, triggers, cron, auth, Storage and app behavior.


## Fresh production verification — 2026-12-27
Verified by read-only Supabase project tools against production ref `jroflcmiczfwtmiaxmpd` in its owning connected account. Staging ref `srbwniqhaxwaoepjfizf` is separate and currently inactive. Production is `ACTIVE_HEALTHY`, region `eu-west-1`, PostgreSQL `17.11.0.011`.

Application schema inventory:
- `public`: 14 base tables.
- `mavis_private`: 5 base tables.
- Table-level row counts are preserved in `PRODUCTION-DATA-INVENTORY-2026-12-27.json`.

Managed/platform metadata (counts only):
- Auth: 1 user, 1 identity, 14 sessions, 256 refresh-token rows.
- Storage: 1 bucket, 6 objects, total object size 377,056 bytes.
- Migration history: 25 rows.
- Edge Functions: `client-intake` ACTIVE, version 3, `verify_jwt=false`.
- Vault: 0 secret records.
- pg_cron: 1 job.

Security note: Auth counts are metadata only. Session/refresh-token contents and client intake data were not read or exported. Storage object names and bytes were not downloaded. No secret values were accessed.

## Export and restore status
The above is a point-in-time inventory only. The database row dump, Auth recovery export, Storage object download, private encrypted upload and isolated restore test remain outstanding. See `PRIVATE-DATA-EXPORT-PLAN.md` and `RESTORE-RUNBOOK.md`.


## Deep schema verification — 2026-12-27
The production catalog was queried read-only. Full sanitized structural metadata is stored in `PRODUCTION-SCHEMA-METADATA-2026-12-27.json`: 19 base tables plus one view, including columns, types, defaults, constraints, indexes, RLS flags, policies and user triggers; 42 application function signatures/configurations. Function bodies and private records were not exported.

The complete migration list (25 entries), extension catalog (78 entries), installed-extension versions, and active `client-intake` function metadata are in `PRODUCTION-MIGRATIONS-EXTENSIONS-2026-12-27.json`. The deployed Edge Function v3 files were retrieved and compared byte-for-byte with the archived source files; both match exactly.

The extension catalog is not an installed-extension list: only entries with a non-null installed version are installed. This distinction is preserved in the JSON file.
