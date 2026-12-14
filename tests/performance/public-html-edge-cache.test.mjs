import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../../custom-worker.js", import.meta.url), "utf8");

test("sets a bounded Cloudflare edge TTL only on allowlisted public HTML responses", () => {
  const pageBranch = worker.indexOf("if (isCacheablePublicPage(cacheRequest))");
  const noStoreFallback = worker.indexOf("// Everything else bypasses the inner entrypoint cache by default.", pageBranch);
  assert.notEqual(pageBranch, -1);
  assert.notEqual(noStoreFallback, -1);

  const publicPageFlow = worker.slice(pageBranch, noStoreFallback);
  assert.match(publicPageFlow, /return withCloudflareNetworkTiming\(response, request, \{ setEdgeCacheControl: true \}\)/);
  assert.match(
    worker,
    /headers\.set\("Cloudflare-CDN-Cache-Control", "public, max-age=600, stale-while-revalidate=86400"\)/,
  );
  assert.match(worker, /headers\.set\("Cloudflare-CDN-Cache-Control", "no-store"\)/);
  assert.match(worker, /headers\.set\("Cache-Control", "private, no-store"\)/);
  assert.match(worker, /cacheControl: "public, max-age=600, stale-while-revalidate=86400"/);
  assert.doesNotMatch(worker, /stale-while-revalidate=600/);
});

test("keeps viewer-specific network diagnostics separate from shared cache metadata", () => {
  const timingFunction = worker.slice(
    worker.indexOf("function withCloudflareNetworkTiming"),
    worker.indexOf("function rejectUnknownHost"),
  );
  assert.match(timingFunction, /if \(setEdgeCacheControl\)/);
  assert.match(timingFunction, /Cloudflare-CDN-Cache-Control/);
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
