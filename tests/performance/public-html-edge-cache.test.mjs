import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { stripNextRouterVaryHeaders } from "../../src/lib/cache/public-html-vary.mjs";

const worker = readFileSync(new URL("../../custom-worker.js", import.meta.url), "utf8");
const wrangler = JSON.parse(readFileSync(new URL("../../wrangler.jsonc", import.meta.url), "utf8"));

test("shares warmed cache across Worker versions without caching the gateway", () => {
  assert.equal(wrangler.cache?.enabled, true);
  assert.equal(wrangler.cache?.cross_version_cache, true);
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
    /headers\.set\("Cloudflare-CDN-Cache-Control", "public, max-age=300, stale-while-revalidate=600"\)/,
  );
  assert.match(worker, /headers\.set\("Cloudflare-CDN-Cache-Control", "no-store"\)/);
  assert.match(worker, /headers\.set\("Cache-Control", "private, no-store"\)/);
  assert.match(worker, /cacheControl: "public, max-age=300, stale-while-revalidate=600"/);
  assert.doesNotMatch(worker, /public, max-age=600, stale-while-revalidate=86400/);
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


test("records public contact API cache diagnostics without logging cookie values", () => {
  const apiStart = worker.indexOf("const publicApiCacheDecision = getPublicApiCacheDecision(request)");
  const pageStart = worker.indexOf("const publicPageCacheDecision = getPublicPageCacheDecision(cacheRequest)", apiStart);
  assert.notEqual(apiStart, -1);
  assert.notEqual(pageStart, -1);
  const apiFlow = worker.slice(apiStart, pageStart);
  assert.match(apiFlow, /getResponseSetCookieNames\(responseHeaders\)/);
  const cookieHelperStart = worker.indexOf("function getResponseSetCookieNames");
  const cookieHelperEnd = worker.indexOf("function logIranianMobileHomepageResponse", cookieHelperStart);
  assert.match(worker.slice(cookieHelperStart, cookieHelperEnd), /getSetCookie/);
  assert.match(apiFlow, /responseDurationMs:/);
  assert.match(apiFlow, /responseCacheStatus:/);
  assert.match(apiFlow, /responseAge:/);
  assert.doesNotMatch(apiFlow, /responseSetCookieValues\s*:/);
});


test("separates homepage Worker time from mobile network delay and logs cache headers safely", () => {
  const helperStart = worker.indexOf("function logIranianMobileHomepageResponse");
  const helperEnd = worker.indexOf("function rejectUnknownHost", helperStart);
  assert.notEqual(helperStart, -1);
  assert.notEqual(helperEnd, -1);
  const helper = worker.slice(helperStart, helperEnd);
  assert.match(helper, /responseDurationMs:/);
  assert.match(helper, /responseCacheStatus:/);
  assert.match(helper, /responseAge:/);
  assert.match(helper, /responseSetCookieNames/);
  assert.doesNotMatch(helper, /headers\.get\("Set-Cookie"\)\s*[,}]/);

  const pageBranch = worker.indexOf("const publicPageCacheDecision = getPublicPageCacheDecision(cacheRequest)");
  const noStoreFallback = worker.indexOf("// Everything else bypasses the inner entrypoint cache by default.", pageBranch);
  const publicFlow = worker.slice(pageBranch, noStoreFallback);
  const fallbackFlow = worker.slice(noStoreFallback);
  assert.match(publicFlow, /logIranianMobileHomepageResponse\(response, request, mobileCarrier, responseStartedAt\)/);
  assert.match(fallbackFlow, /logIranianMobileHomepageResponse\(response, request, mobileCarrier, responseStartedAt\)/);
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
