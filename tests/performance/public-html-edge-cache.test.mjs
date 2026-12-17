import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { stripNextRouterVaryHeaders } from "../../src/lib/cache/public-html-vary.mjs";

const worker = readFileSync(new URL("../../custom-worker.js", import.meta.url), "utf8");
const wrangler = JSON.parse(readFileSync(new URL("../../wrangler.jsonc", import.meta.url), "utf8"));

test("normalizes social referral parameters before the public HTML cache lookup", () => {
  assert.match(worker, /stripPublicTrackingParamsForCache/);
  assert.match(worker, /stripPublicTrackingParamsForCache\(stripPerformanceDiagnosticParam\(request\)\)/);
});

test("isolates Worker cache entries across deployments to prevent stale HTML", () => {
  assert.equal(wrangler.cache?.enabled, true);
  assert.notEqual(wrangler.cache?.cross_version_cache, true);
  assert.equal(wrangler.exports?.default?.cache?.enabled, false);
  assert.equal(wrangler.exports?.OpenNextApp?.cache?.enabled, true);
});

test("sets a bounded Cloudflare edge TTL only on allowlisted public HTML responses", () => {
  const pageBranch = worker.indexOf("const publicPageCacheDecision = getPublicPageCacheDecision(cacheRequest)");
  const noStoreFallback = worker.indexOf("// Everything else bypasses the inner entrypoint cache by default.", pageBranch);
  assert.notEqual(pageBranch, -1);
  assert.notEqual(noStoreFallback, -1);

  const publicPageFlow = worker.slice(pageBranch, noStoreFallback);
  assert.match(publicPageFlow, /return withCloudflareNetworkTiming\(response, request, \{ setEdgeCacheControl: true \}\)/);
  assert.match(
    worker,
    /headers\.set\("Cloudflare-CDN-Cache-Control", "public, max-age=300, stale-while-revalidate=21600"\)/,
  );
  assert.match(worker, /headers\.set\("Cloudflare-CDN-Cache-Control", "no-store"\)/);
  assert.match(worker, /headers\.set\("Cache-Control", "private, no-store"\)/);
  assert.match(worker, /cacheControl: "public, max-age=300, stale-while-revalidate=21600"/);
  assert.doesNotMatch(worker, /public, max-age=600, stale-while-revalidate=86400/);
  const entrypointStart = worker.indexOf("export class OpenNextApp");
  const gatewayStart = worker.indexOf("// This gateway is intentionally uncached", entrypointStart);
  const cachedEntrypoint = worker.slice(entrypointStart, gatewayStart);
  assert.match(cachedEntrypoint, /getPublicPageCacheDecision\\(request\\)\\.cacheable/);
  assert.match(cachedEntrypoint, /stripNextRouterVaryHeaders\\(headers\\)/);
  assert.match(cachedEntrypoint, /Cloudflare-CDN-Cache-Control/);
  assert.doesNotMatch(
    worker.slice(worker.indexOf("function withCloudflareNetworkTiming"), worker.indexOf("function getResponseSetCookieNames")),
    /headers\\.set\\("Cloudflare-CDN-Cache-Control", "public/,
  );
});

test("keeps viewer-specific network diagnostics separate from shared cache metadata", () => {
  const timingFunction = worker.slice(
    worker.indexOf("function withCloudflareNetworkTiming"),
    worker.indexOf("function rejectUnknownHost"),
  );
  assert.match(timingFunction, /if \(setEdgeCacheControl\)/);
  assert.match(timingFunction, /Cloudflare-CDN-Cache-Control/);
  assert.match(timingFunction, /stripNextRouterVaryHeaders\(headers\)/);
  assert.match(timingFunction, /buildCloudflareNetworkTiming\(request\.cf\)/);
  assert.match(timingFunction, /Server-Timing/);
  assert.match(timingFunction, /request\.method !== "GET"/);
  assert.match(timingFunction, /response\.status !== 200/);
});

test("adds per-request network diagnostics to cache-bypassed public HTML without changing its cache policy", () => {
  const fallbackStart = worker.indexOf("// Everything else bypasses the inner entrypoint cache by default.");
  const fallback = worker.slice(fallbackStart);
  assert.match(fallback, /const response = await app\.fetch\(request, \{ cache: "no-store" \}\)/);
  assert.match(fallback, /isPublicHtmlPage\(request\)/);
  assert.match(fallback, /withCloudflareNetworkTiming\(response, request\)/);
  assert.match(fallback, /: response;/);
});

test("removes only Next.js router headers from shared public HTML Vary", () => {
  const headers = new Headers({
    Vary: "RSC, Next-Router-State-Tree, Accept-Encoding, Next-Router-Prefetch, Next-Router-Segment-Prefetch",
  });
  stripNextRouterVaryHeaders(headers);
  assert.equal(headers.get("Vary"), "Accept-Encoding");
});

test("deletes Vary when only Next.js router variants remain", () => {
  const headers = new Headers({ Vary: "RSC, Next-Router-State-Tree, Next-Router-Prefetch" });
  stripNextRouterVaryHeaders(headers);
  assert.equal(headers.has("Vary"), false);
});

test("preserves wildcard Vary because it intentionally disables caching", () => {
  const headers = new Headers({ Vary: "*" });
  stripNextRouterVaryHeaders(headers);
  assert.equal(headers.get("Vary"), "*");
});


test("logs homepage Worker response duration and safe response headers for Iranian mobile traffic", () => {
  const helperStart = worker.indexOf("function getResponseSetCookieNames");
  const helperEnd = worker.indexOf("function rejectUnknownHost", helperStart);
  assert.notEqual(helperStart, -1);
  assert.notEqual(helperEnd, -1);

  const helper = worker.slice(helperStart, helperEnd);
  assert.match(helper, /responseDurationMs/);
  assert.match(helper, /responseContentType/);
  assert.match(helper, /responseCacheStatus/);
  assert.match(helper, /responseAge/);
  assert.match(helper, /responseSetCookieNames/);
  assert.doesNotMatch(helper, /responseSetCookieValues/);

  const pageBranch = worker.indexOf("const publicPageCacheDecision = getPublicPageCacheDecision(cacheRequest)");
  const noStoreFallback = worker.indexOf("// Everything else bypasses the inner entrypoint cache by default.", pageBranch);
  const publicFlow = worker.slice(pageBranch, noStoreFallback);
  const fallbackFlow = worker.slice(noStoreFallback);

  assert.match(publicFlow, /const responseStartedAt = Date.now\(\)/);
  assert.match(publicFlow, /logIranianMobileHomepageResponse\(response, request, mobileCarrier, responseStartedAt\)/);
  assert.match(fallbackFlow, /const responseStartedAt = Date.now\(\)/);
  assert.match(fallbackFlow, /logIranianMobileHomepageResponse\(response, request, mobileCarrier, responseStartedAt\)/);
});