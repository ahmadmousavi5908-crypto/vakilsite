import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { CACHEABLE_PUBLIC_PATHS, getPublicApiCacheDecision, getPublicPageCacheDecision, isCacheableMavisAsset, isCacheablePublicApi, isCacheablePublicImage, isCacheablePublicPage, isPublicHtmlPage } from "../../src/lib/cache/public-route-policy.mjs";

const publicPaths = [
  "/",
  "/about",
  "/lawyer-cooperation",
  "/articles",
  "/legal-glossary",
  "/legal-library",
  "/legal-library/catalog",
  "/locations/khuzestan",
  "/legal-navigator",
  "/consultation",
  "/services",
  "/services/administrative-law",
  "/services/claims-and-enforcement",
  "/services/commercial-law",
  "/services/contracts-and-obligations",
  "/services/criminal-law",
  "/services/family-law",
  "/services/inheritance-estate",
  "/services/insurance-liability",
  "/services/labor-social-security",
  "/services/legal-consultation",
  "/services/property-law",
  "/services/registration-law",
  "/services/tax-law",
];

function createRequest(path, init = {}) {
  return new Request(new URL(path, "https://vakilahmadmousavi.ir"), init);
}


test("explains public HTML cache bypasses using cookie names only, never cookie values", () => {
  const challengeCookies = createRequest("/", {
    headers: { Cookie: "__cf_bm=private-bot-value; cf_chl_rc_i=private-challenge-value" },
  });
  const challengeDecision = getPublicPageCacheDecision(challengeCookies);
  assert.deepEqual(challengeDecision, {
    cacheable: false,
    reason: "unknown_cookie",
    cookieCount: 2,
    unknownCookieCount: 2,
    hasCloudflareBotCookie: true,
    hasCloudflareChallengeCookie: true,
    hasCloudflareClearanceCookie: false,
    hasSupabaseSessionCookie: false,
  });
  assert.doesNotMatch(JSON.stringify(challengeDecision), /private-bot-value|private-challenge-value/);

  const clearanceDecision = getPublicPageCacheDecision(createRequest("/", {
    headers: { Cookie: "cf_clearance=private-clearance-value" },
  }));
  assert.equal(clearanceDecision.cacheable, true);
  assert.equal(clearanceDecision.reason, "public");
  assert.equal(clearanceDecision.unknownCookieCount, 0);
  assert.equal(clearanceDecision.hasCloudflareClearanceCookie, true);

  const sessionDecision = getPublicPageCacheDecision(createRequest("/", {
    headers: { Cookie: "sb-jroflcmiczfwtmiaxmpd-auth-token=private-session-value" },
  }));
  assert.equal(sessionDecision.cacheable, true);
  assert.equal(sessionDecision.hasSupabaseSessionCookie, true);
});


test("explains public contact API cache bypasses without exposing cookie values", () => {
  const decision = getPublicApiCacheDecision(createRequest("/api/social-links", {
    headers: { Cookie: "__cf_bm=private-bot-value; cf_chl_rc_i=private-challenge-value" },
  }));
  assert.deepEqual(decision, {
    cacheable: false,
    reason: "unknown_cookie",
    cookieCount: 2,
    unknownCookieCount: 2,
    hasCloudflareBotCookie: true,
    hasCloudflareChallengeCookie: true,
    hasCloudflareClearanceCookie: false,
    hasSupabaseSessionCookie: false,
  });
  assert.doesNotMatch(JSON.stringify(decision), /private-bot-value|private-challenge-value/);

  const publicSession = getPublicApiCacheDecision(createRequest("/api/social-links", {
    headers: { Cookie: "sb-jroflcmiczfwtmiaxmpd-auth-token=private-session-value" },
  }));
  assert.equal(publicSession.cacheable, true);
  assert.equal(publicSession.reason, "public");
  assert.equal(publicSession.hasSupabaseSessionCookie, true);
});

test("keeps the deployment HTML purge allowlist synchronized with public cache routes", () => {
  assert.deepEqual([...CACHEABLE_PUBLIC_PATHS].sort(), [...publicPaths].sort());
});

test("allows only explicitly approved public HTML routes", () => {
  for (const path of publicPaths) {
    assert.equal(isCacheablePublicPage(createRequest(path)), true, path);
  }
});

test("exposes network diagnostics on allowlisted public HTML even when cache is bypassed", () => {
  assert.equal(isPublicHtmlPage(createRequest("/", { headers: { Accept: "text/html", Cookie: "session=private" } })), true);
  assert.equal(isPublicHtmlPage(createRequest("/", { headers: { Accept: "text/html", Authorization: "Bearer token" } })), true);
  assert.equal(isPublicHtmlPage(createRequest("/services/property-law", { headers: { Accept: "text/html" } })), true);
  assert.equal(isPublicHtmlPage(createRequest("/admin", { headers: { Accept: "text/html" } })), false);
  assert.equal(isPublicHtmlPage(createRequest("/api/social-links", { headers: { Accept: "text/html" } })), false);
  assert.equal(isPublicHtmlPage(createRequest("/", { headers: { Accept: "text/x-component" } })), false);
  assert.equal(isPublicHtmlPage(createRequest("/", { headers: { Accept: "text/html", RSC: "1" } })), false);
});

test("keeps dynamic, private, API and unknown routes out of the public cache", () => {
  for (const path of [
    "/articles/a-new-article",
    "/articles/a-new-article/extra",
    "/articles/inheritance-certificate-and-estate-division-1405",
    "/admin",
    "/api/social-links",
    "/api/mavis/ask",
    "/services/not-a-real-service",
    "/legal-library/laws/not-a-real-law",
    "/ai-assistant",
  ]) {
    assert.equal(isCacheablePublicPage(createRequest(path)), false, path);
  }
});

test("allows only the public social-links GET endpoint into the edge cache", () => {
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links")), true);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links?utm_source=test")), false);

  for (const path of ["/api/social-links/", "/api/office-location", "/api/mavis/ask", "/admin"]) {
    assert.equal(isCacheablePublicApi(createRequest(path)), false, path);
  }

  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { method: "HEAD" })), false);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { method: "POST" })), false);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { Authorization: "Bearer token" } })), false);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { Cookie: "session=private" } })), false);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { Cookie: "sb-jroflcmiczfwtmiaxmpd-auth-token=private" } })), true);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { RSC: "1" } })), false);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { "Next-Router-Prefetch": "1" } })), false);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { "Next-Router-Segment-Prefetch": "1" } })), false);
  assert.equal(
    isCacheablePublicApi(createRequest("/api/social-links", { headers: { Cookie: "_ga=analytics; _gid=analytics" } })),
    true,
  );
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { Cookie: "cf_clearance=security-token" } })), true);
});

test("keeps the non-personalized homepage and public contact API cacheable with the site's Supabase session cookie", () => {
  const sessionCookie = "sb-jroflcmiczfwtmiaxmpd-auth-token=private-session";
  const chunkedSessionCookie = "sb-jroflcmiczfwtmiaxmpd-auth-token.0=private-session";

  assert.equal(isCacheablePublicPage(createRequest("/", { headers: { Cookie: sessionCookie } })), true);
  assert.equal(isCacheablePublicPage(createRequest("/", { headers: { Cookie: chunkedSessionCookie } })), true);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { Cookie: sessionCookie } })), false);

  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { Cookie: sessionCookie } })), true);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { Cookie: chunkedSessionCookie } })), true);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { Cookie: sessionCookie + "; unknown_cookie=value" } })), false);
  assert.equal(isCacheablePublicApi(createRequest("/api/social-links", { headers: { Cookie: sessionCookie, Authorization: "Bearer token" } })), false);
});

test("allows analytics and Cloudflare clearance cookies but bypasses session and unknown cookies on public HTML", () => {
  const path = "/services/property-law";
  const analyticsCookies = "_ga=GA1.1.123; _ga_4W4H01THN5=GS1.1.123; _gid=GA1.1.456; _gcl_au=1.1.789";
  assert.equal(isCacheablePublicPage(createRequest(path, { headers: { Cookie: analyticsCookies } })), true);
  assert.equal(isCacheablePublicPage(createRequest(path, { headers: { Cookie: "cf_clearance=security-token" } })), true);

  for (const cookie of [
    "sb-jroflcmiczfwtmiaxmpd-auth-token=private-session",
    "session=private-session",
    "admin_session=private-session",
    "unknown_cookie=value",
  ]) {
    assert.equal(isCacheablePublicPage(createRequest(path, { headers: { Cookie: cookie } })), false, cookie);
  }
  assert.equal(
    isCacheablePublicPage(createRequest(path, { headers: { Cookie: "cf_clearance=security-token; sb-jroflcmiczfwtmiaxmpd-auth-token=private-session" } })),
    false,
  );
});

test("bypasses non-GET requests and requests carrying credentials or session cookies", () => {
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { method: "HEAD" })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { method: "POST" })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { Cookie: "session=private" } })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { Authorization: "Bearer token" } })), false);
});

test("bypasses Next.js RSC and prefetch requests", () => {
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { RSC: "1" } })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { "Next-Router-State-Tree": "tree" } })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { "Next-Router-Prefetch": "1" } })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { "Next-Router-Segment-Prefetch": "1" } })), false);
});

test("preserves exact route matching while allowing query variants as separate cache keys", () => {
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law?utm_source=test")), true);
  assert.equal(isCacheablePublicPage(createRequest("/articles/a-new-article?utm_source=test")), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law-extra")), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law/")), false);
});



test("caches only validated public local Next.js image variants", () => {
  const valid = "/_next/image?url=%2Fimages%2Flawyer.jpg&w=640&q=75";
  assert.equal(isCacheablePublicImage(createRequest(valid)), true);
  assert.equal(isCacheablePublicImage(createRequest("/_next/image?url=%2Fimages%2Flawyer.jpg&w=640&q=82")), true);

  for (const path of [
    "/_next/image?url=https%3A%2F%2Fexample.com%2Fimage.webp&w=640&q=75",
    "/_next/image?url=%2Fuploads%2Fuser.webp&w=640&q=75",
    "/_next/image?url=%2Fimages%2F..%2Fprivate.webp&w=640&q=75",
    "/_next/image?url=%2Fimages%2Flawyer.webp&w=10000&q=75",
    "/_next/image?url=%2Fimages%2Flawyer.webp&w=640&q=100",
    "/_next/image?url=%2Fimages%2Flawyer.webp&w=640",
    "/images/lawyer.webp",
    "/_next/image?url=%2Fimages%2Fdocument.pdf&w=640&q=75",
  ]) {
    assert.equal(isCacheablePublicImage(createRequest(path)), false, path);
  }
});

test("caches public image assets despite analytics cookies but bypasses credentials and RSC", () => {
  const path = "/_next/image?url=%2Fimages%2Flawyer.jpg&w=640&q=75";
  assert.equal(isCacheablePublicImage(createRequest(path, { headers: { Cookie: "_ga=analytics; session_hint=public" } })), true);
  assert.equal(isCacheablePublicImage(createRequest(path, { headers: { Authorization: "Bearer token" } })), false);
  assert.equal(isCacheablePublicImage(createRequest(path, { headers: { RSC: "1" } })), false);
  assert.equal(isCacheablePublicImage(createRequest(path, { headers: { "Next-Router-Prefetch": "1" } })), false);
  assert.equal(isCacheablePublicImage(createRequest(path, { method: "POST" })), false);
});

test("routes only the public contact API through its response-controlled edge cache", () => {
  const worker = readFileSync(new URL("../../custom-worker.js", import.meta.url), "utf8");
  const apiBranch = worker.indexOf("const publicApiCacheDecision = getPublicApiCacheDecision(request)");
  const pageBranch = worker.indexOf("const publicPageCacheDecision = getPublicPageCacheDecision(cacheRequest)");
  assert.notEqual(apiBranch, -1);
  assert.ok(apiBranch < pageBranch, "public API branch must run before the default no-store path");
  assert.ok(worker.includes("if (publicApiCacheDecision.cacheable)"));
  assert.ok(worker.includes("[IR_MOBILE_API_CACHE_DECISION]"));
  assert.ok(worker.includes("[IR_MOBILE_API_RESPONSE]"));
  const apiBranchSource = worker.slice(apiBranch, pageBranch);
  assert.match(apiBranchSource, /cacheControl: "public, max-age=120, stale-while-revalidate=300"/);
  assert.match(apiBranchSource, /await app\\.fetch\\(request, \\{ cache: "no-store" \\}\\)/);
  assert.match(apiBranchSource, /responseCacheStatus/);
});

test("normalizes opt-in performance diagnostics to the normal homepage cache key", () => {
  const worker = readFileSync(new URL("../../custom-worker.js", import.meta.url), "utf8");
  assert.ok(worker.includes("const cacheRequest = stripPublicTrackingParamsForCache(stripPerformanceDiagnosticParam(request))"));
  assert.ok(worker.includes("const publicPageCacheDecision = getPublicPageCacheDecision(cacheRequest)"));
  assert.ok(worker.includes("if (publicPageCacheDecision.cacheable)"));
  assert.ok(worker.includes('headers.set("X-Robots-Tag", "noindex, nofollow")'));
});

test("uses a bounded shared cache for public HTML while preserving the browser TTL", () => {
  const worker = readFileSync(new URL("../../custom-worker.js", import.meta.url), "utf8");
  assert.ok(worker.includes('cacheControl: "public, max-age=300, stale-while-revalidate=21600"'));
  assert.ok(!worker.includes('headers.set("Cloudflare-CDN-Cache-Control", "public, max-age=300, stale-while-revalidate=21600")'));
  assert.ok(!worker.includes('cacheControl: "public, max-age=600, stale-while-revalidate=86400"'));
  assert.ok(!worker.includes('headers.set("Cloudflare-CDN-Cache-Control", "public, max-age=600, stale-while-revalidate=86400")'));
  assert.ok(!worker.includes("s-maxage=300, stale-while-revalidate=300"));
});

test("does not publish cache headers for the unused local font asset", () => {
  const headers = readFileSync(new URL("../../public/_headers", import.meta.url), "utf8");
  assert.doesNotMatch(headers, /\/fonts\//);
});

test("caches generated public hero image variants in browsers and at the CDN", () => {
  const headers = readFileSync(new URL("../../public/_headers", import.meta.url), "utf8");
  const imageRule = headers.split("/images/*")[1] || "";
  assert.match(imageRule, /Cache-Control: public,max-age=86400,stale-while-revalidate=86400/);
  assert.match(imageRule, /CDN-Cache-Control: public,max-age=604800,stale-while-revalidate=86400/);
  assert.ok(!imageRule.includes("immutable"), "stable but unversioned image URLs must remain updateable");
});

test("routes public image variants through a long-lived, content-negotiated edge cache", () => {
  const worker = readFileSync(new URL("../../custom-worker.js", import.meta.url), "utf8");
  const cacheHeaders = readFileSync(new URL("../../src/lib/cache/optimized-image-headers.mjs", import.meta.url), "utf8");
  assert.ok(worker.includes("if (isCacheablePublicImage(request))"));
  assert.ok(worker.includes("s-maxage=604800"));
  assert.ok(worker.includes("withPublicImageCacheHeaders(response)"));
  assert.ok(cacheHeaders.includes('headers.set("Vary", varyValues.join(", "))'));
  assert.ok(cacheHeaders.includes('headers.set("Cache-Control"'));
  assert.ok(cacheHeaders.includes('headers.set("Cloudflare-CDN-Cache-Control"'));
});

test("warms the Cloudflare cache over one persistent curl connection", () => {
  const workflow = readFileSync(
    new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url),
    "utf8",
  );
  const smokeStart = workflow.indexOf("verify_edge_hit() {");
  const smokeEnd = workflow.indexOf("verify_www_no_store()", smokeStart);
  assert.notEqual(smokeStart, -1, "edge cache smoke function must exist");
  assert.notEqual(smokeEnd, -1, "edge cache smoke function must end before www checks");
  const cacheFunction = workflow.slice(smokeStart, smokeEnd);
  assert.ok(cacheFunction.includes('--dump-header "$headers_file"'));
  assert.ok(cacheFunction.includes("--retry 2 --retry-connrefused --retry-delay 2 --retry-max-time 75"));
  assert.equal(cacheFunction.split('"$base$path"').length - 1, 3);
  assert.ok(cacheFunction.includes("mapfile -t metrics"));
  assert.ok(cacheFunction.includes("END { print value }"));
  assert.ok(cacheFunction.includes("warm_ttfb_seconds="));
  assert.ok(cacheFunction.includes("Expected a warm edge cache hit"));
});


test("keeps all public cache smoke invocations inside the deployment run block", () => {
  const workflow = readFileSync(
    new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url),
    "utf8",
  );
  const start = workflow.indexOf("# Warm the apex-host cache for the public HTML route allowlist.");
  const end = workflow.indexOf("verify_www_no_store \"/?utm_source=gateway-cache-smoke\"", start);
  assert.notEqual(start, -1, "cache smoke section must exist");
  assert.notEqual(end, -1, "www smoke checks must follow the public route checks");
  const calls = workflow.slice(start, end).split("\n").filter((line) => line.includes("verify_edge_hit "));
  assert.equal(calls.length, 30);
  for (const line of calls) {
    assert.match(line, /^ {10}verify_edge_hit /);
  }
});


test("caches only the allowlisted public MAVIS offline assets at the edge", () => {
  for (const path of [
    "/mavis-offline/index.html",
    "/mavis-offline/app.js",
    "/mavis-offline/search.mjs",
    "/mavis-offline/answer.mjs",
    "/mavis-offline/knowledge.json",
    "/mavis-offline/published-articles.json",
    "/mavis-offline/intake.html",
    "/mavis-offline/intake.js",
    "/mavis-offline/intake-core.mjs",
    "/mavis-offline/contact-channels.mjs",
    "/mavis-offline/mavis-welcome-hero.webp",
    "/mavis-offline/mavis-welcome-hero-420.webp",
    "/mavis-offline/mavis-welcome-hero-780.webp",
  ]) assert.equal(isCacheableMavisAsset(createRequest(path)), true, path);
  for (const path of ["/mavis-offline/private.json", "/api/social-links", "/mavis-offline/"]) {
    assert.equal(isCacheableMavisAsset(createRequest(path)), false, path);
  }
  assert.equal(isCacheableMavisAsset(createRequest("/mavis-offline/index.html", { method: "POST" })), false);
  assert.equal(isCacheableMavisAsset(createRequest("/mavis-offline/index.html", { headers: { Authorization: "Bearer token" } })), false);
  assert.equal(isCacheableMavisAsset(createRequest("/mavis-offline/index.html", { headers: { RSC: "1" } })), false);
});

test("routes allowlisted MAVIS assets through a short edge cache without caching dynamic APIs", () => {
  const worker = readFileSync(new URL("../../custom-worker.js", import.meta.url), "utf8");
  assert.ok(worker.includes("if (isCacheableMavisAsset(request))"));
  assert.ok(worker.includes("s-maxage=300, stale-while-revalidate=3600"));
  assert.ok(worker.includes('cache: "no-store"'));
});
