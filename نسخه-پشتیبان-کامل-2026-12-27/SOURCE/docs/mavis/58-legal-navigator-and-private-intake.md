# MAVIS Legal Navigator and private intake

**Created:** 2026-12-06  
**Scope:** Public legal-route guide, checklist generation, and minimal consent-based callback intake.

## Public route
- URL: /legal-navigator
- The page is server-rendered for metadata and sitemap discovery, with client-side selection for the guide.
- It covers all 13 service routes currently exposed by the site: criminal, family, property, contracts, claims/enforcement, registration, labor/social security, administrative, tax, insurance/liability, commercial, inheritance, and initial consultation.
- Inputs are limited to legal area, role, procedural stage, and user-declared urgency. They are used only in page memory to generate a general checklist and are not sent to analytics or persisted.
- The output links to the existing service page and can be printed or saved as PDF through the browser.

## Safety boundaries
- It does not request case narratives, case numbers, document uploads, third-party details, or evidence.
- It does not calculate legal deadlines, estimate success probability, diagnose a case, or recommend a definitive legal strategy.
- A nearby hearing/notice selection only triggers a reminder to verify the actual notice and date with counsel.
- It is an informational guide, not a substitute for legal review or an acceptance of representation.

## Minimal callback intake
- User may voluntarily submit name, phone, legal-area slug, city, and explicit consent.
- No role, stage, urgency, narrative, documents, case number, marketing preference, or third-party information is stored.
- Consent text version is stored with a timestamp. The request has an expiry timestamp 90 days after creation.
- Raw IP is not stored. A short-lived SHA-256 IP hash is held in a separate rate-limit table for up to 24 hours.
- The Edge Function is public by design (verify_jwt=false) but accepts only the canonical website Origin, caps request bodies at 2 KB, rejects unknown fields, uses a honeypot, applies a 3 requests / 15 minutes limit per IP hash, and uses the server-only Supabase secret key to call the writer RPC.
- The narrow writer RPC is SECURITY DEFINER with an empty search_path and executable only by service_role. The service_role itself has no USAGE on mavis_private and no direct table privileges; the function owner performs the limited insert/update operations. The underlying tables are in the private schema with RLS enabled and no anonymous read grants. Authenticated read/delete access is limited by admin-only RLS policies.
- Admin read/delete RPCs use SECURITY INVOKER. The authenticated role has only SELECT/DELETE on the request table, with RLS policies requiring public.is_site_admin(); the private schema is not exposed through the Supabase Data API. Direct anonymous access is denied.
- Supabase Cron has an hourly retention-cleanup job configured to delete expired requests and expired rate-limit hashes. The cleanup function was transaction-tested; the scheduled job's first scheduled execution has not yet been observed.

## Operations
- Admin route: /admin/intake, protected by the existing requireAdmin() flow and marked noindex.
- The admin view exposes only the approved contact fields and consent metadata. It supports early deletion.
- After the database confirms a real insert, the site emits the generic GA4 event client_intake_submitted with only form_id=mavis_legal_navigator. No name, phone, city, legal-area slug, role, stage, or urgency is sent to analytics. This event is a verified form submission, not a qualified lead, booked consultation, or retained client; GA4 key-event configuration remains a separate admin task.
- Privacy policy was updated to disclose the form fields, local-only Navigator selections, 90-day retention, and short-lived IP hash.

## Verification
- Database migration 20261206112703_create_private_client_intake applied successfully to Production.
- Live SQL checks confirmed RLS enabled, no anon SELECT on private intake tables, authenticated SELECT/DELETE restricted by admin RLS policies, no direct service_role schema/table access, service-role-only writer execution through the restricted definer RPC, hourly Cron schedule, and no case-detail/document columns.
- A transaction-scoped smoke test executed the writer as service_role and returned accepted=true; the transaction was rolled back, so no QA request was retained.
- Node tests cover all 13 route mappings, checklist presence, Persian-digit phone normalization, explicit consent, unknown-field rejection, and honeypot behavior.
- The public website changes remain on the review branch until CI passes and the PR is merged/deployed.
