# Vakilsite SEO & Client Acquisition Playbooks

<!--
  Installed from Claude Code Playbooks on 2026-12-04.
  Sources:
  - https://www.claudecodehq.com/playbooks/firecrawl-seo-audit (Firecrawl SEO audit, MIT)
  - https://www.claudecodehq.com/playbooks/technical-seo (Technical SEO, MIT)
  - https://www.claudecodehq.com/playbooks/local-seo (Local SEO, MIT)
  These notes are adapted for Vakilsite's verified Iran/Khouzestan operating context.
-->

## Mission

Grow qualified legal-client enquiries for https://vakilahmadmousavi.ir. Primary market: Ahvaz and Khuzestan; secondary market: all Iran for remote consultations and suitable matters. Optimize for actual qualified calls, consultation requests, accepted matters and client acquisition cost—not vanity traffic or rankings alone.

## Practice-area coverage

Work across all existing and strategically relevant service lines. Never turn the plan into a property-law-only campaign.

- Property and real estate
- Family
- Criminal
- Commercial, corporate and financial disputes
- Registration and inheritance
- Civil claims, contracts, enforcement and debt recovery
- Tax, administrative, insurance, labor/social-security and other published services

Preserve existing keyword coverage. Expand and map keywords to the right existing service pages; do not delete, merge or create overlapping doorway pages without evidence and review.

## Non-negotiable project constraints

- Use the approved **Mother Two Updated** baseline only. Do not use ordinary Mother Two or merge unrelated candidate branches.
- Preserve the approved public UI, especially mobile navigation, colors, layout and conversion components. Make narrowly scoped functional/data changes.
- Never expose secrets, personal case data or confidential client information.
- No automatic legal-content publication. Draft, source, legal review and explicit human approval are mandatory.
- Never invent legal qualifications, case outcomes, testimonials, office details, rankings, reviews, phone numbers or credentials.
- The owner reports passing the bar examination and an administrative transition to first-grade attorney status is pending. Until an authoritative current registry/card confirms it, do not publish a categorical first-grade credential or propagate it to third-party profiles/schema. Keep public wording legally accurate and update consistently after confirmation.
- Do not create Google Business Profile listings for Iran. Use only platforms that officially support Iran, and verify exact office NAP and credential before creating any directory listing.
- Do not buy links, publish duplicate guest posts, use fake reviews, keyword-stuff city pages, or promise rankings/lead volumes.
- Keep Ahvaz/Khouzestan as the priority; do not exclude remote Iran consultations.

## Evidence-first growth workflow

1. Read the latest project context and research log before buying research or repeating audits.
2. Use Google Search Console as the primary organic-search source and GA4 as the acquisition/conversion source. State date ranges, property and dimensions. Never blend US-based keyword data into Iran results.
3. Build a full funnel view: query → landing page → engaged visit → service/CTA interaction → contact click/form submit/call → qualified enquiry → accepted client. Separate observed events from inferred conversions.
4. Segment by city/region, device, channel, practice area, landing page and query. Prioritize Ahvaz and Khuzestan without ignoring the rest of Iran.
5. Map every target query to one canonical destination. Prefer strengthening existing service pages and articles over creating thin city pages.
6. Audit the top competing pages for each practice area. Extract useful structures (clear eligibility/criteria, process, documents, risks, local context, author credentials, updated date and contact path), never copy text or unsupported superiority claims.
7. For external authority, pitch original expert commentary and practical legal explainers to relevant Iranian legal publications and professional media. Verify editorial policy, author requirements, publication status and link policy before outreach. Track pitch, response, publication URL and referral leads.
8. Build local citations only from reputable directories that accept Iranian lawyers and can verify the exact NAP/credential. Keep name, address and phone consistent. No fabricated locations or virtual offices.
9. Review technical health: raw HTML/head metadata, canonical, robots, sitemap, indexability, internal links, schema, mobile rendering, image dimensions/formats, cache headers, TTFB, LCP, INP and CLS. Distinguish field data (CrUX) from lab data (Lighthouse/PSI).
10. Make changes on a dedicated branch/PR, run relevant tests and production-safe checks, inspect the diff, and wait for CI before merge/deploy. Do not merge an unrelated open PR as a shortcut.

## Conversion requirements

Every service page should clearly answer: who the service is for, matters handled, first steps, documents to prepare, process/risks, what is and is not promised, attorney identity/credential, geographic coverage, and a visible mobile-friendly contact action. Use a short privacy-aware intake; do not ask for national ID, bank credentials or sensitive case documents in the first contact step.

Instrument and verify distinct events for contact click, phone/WhatsApp click where present, form start, successful form submit, qualified enquiry and accepted matter where legally and operationally appropriate. Avoid counting button clicks as clients. Mark only genuine lead-completion events as GA4 key events.

## Performance priorities

Use mobile-first field data where available. Prioritize the slowest high-intent landing pages and shared templates. Optimize the actual LCP element, image sizing/format/preload, font loading, render-blocking CSS/JS, caching and server response. Preserve visual fidelity and accessibility. Target good Core Web Vitals: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 (75th percentile field data). Do not claim improvement without a before/after test on the same URLs and device profile.

## Reporting

Report only verified work. For each change record: problem/evidence, affected pages, implementation/PR, tests, deployment status, post-deploy verification and lead metric to watch. If an action cannot be performed because a connector lacks write access or an authoritative fact is missing, state the blocker and do not claim completion.
