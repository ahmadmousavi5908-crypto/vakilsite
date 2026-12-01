import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { isCacheablePublicPage } from "../../src/lib/cache/public-route-policy.mjs";

const publicPaths = [
  "/",
  "/about",
  "/articles",
  "/legal-glossary",
  "/legal-library",
  "/legal-library/catalog",
  "/locations/khuzestan",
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

test("allows only explicitly approved public HTML routes", () => {
  for (const path of publicPaths) {
    assert.equal(isCacheablePublicPage(createRequest(path)), true, path);
  }
});

test("keeps dynamic, private, API and unknown routes out of the public cache", () => {
  for (const path of [
    "/articles/a-new-article",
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

test("bypasses non-GET requests and requests carrying credentials or session cookies", () => {
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { method: "HEAD" })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { method: "POST" })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { Cookie: "session=private" } })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { Authorization: "Bearer token" } })), false);
});

test("bypasses Next.js RSC and prefetch requests", () => {
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { RSC: "1" } })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { "Next-Router-Prefetch": "1" } })), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law", { headers: { "Next-Router-Segment-Prefetch": "1" } })), false);
});

test("preserves exact route matching while allowing query variants as separate cache keys", () => {
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law?utm_source=test")), true);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law-extra")), false);
  assert.equal(isCacheablePublicPage(createRequest("/services/property-law/")), false);
});


test("warms the Cloudflare cache over one persistent curl connection", () => {
  const workflow = readFileSync(
    new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url),
    "utf8",
  );
  const smoke = workflow.match(/verify_edge_hit\\(\\) \\{([\\s\\S]*?)\\n\\s*\\}\\n\\s*verify_www_no_store/);
  assert.ok(smoke, "edge cache smoke function must exist");
  assert.match(smoke[1], /--dump-header "\\$headers_file"/);
  assert.equal((smoke[1].match(/"\\$base\\$path"/g) ?? []).length, 3);
  assert.match(smoke[1], /mapfile -t metrics/);
  assert.match(smoke[1], /END \\{ print value \}/);
  assert.match(smoke[1], /warm_ttfb_seconds=/);
  assert.match(smoke[1], /Expected a warm edge cache hit/);
});
