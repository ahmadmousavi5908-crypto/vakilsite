import assert from "node:assert/strict";
import test from "node:test";
import { stripPublicTrackingParamsForCache } from "../../src/lib/cache/public-tracking-params.mjs";

test("removes social and campaign tracking parameters from cache URLs", () => {
  const request = new Request("https://vakilahmadmousavi.ir/?utm_source=instagram&utm_medium=bio&igshid=abc123&fbclid=click123");
  const normalized = stripPublicTrackingParamsForCache(request);

  assert.equal(new URL(normalized.url).origin, "https://vakilahmadmousavi.ir");
  assert.equal(new URL(normalized.url).pathname, "/");
  assert.equal(new URL(normalized.url).search, "");
  assert.equal(request.url, "https://vakilahmadmousavi.ir/?utm_source=instagram&utm_medium=bio&igshid=abc123&fbclid=click123");
});

test("preserves functional query parameters while removing tracking values", () => {
  const request = new Request("https://vakilahmadmousavi.ir/articles?page=2&utm_campaign=profile&category=criminal");
  const normalized = new URL(stripPublicTrackingParamsForCache(request).url);

  assert.equal(normalized.searchParams.get("page"), "2");
  assert.equal(normalized.searchParams.get("category"), "criminal");
  assert.equal(normalized.searchParams.has("utm_campaign"), false);
});

test("preserves requests without tracking parameters and non-GET requests", () => {
  const getRequest = new Request("https://vakilahmadmousavi.ir/articles?page=2");
  assert.equal(stripPublicTrackingParamsForCache(getRequest), getRequest);

  const postRequest = new Request("https://vakilahmadmousavi.ir/contact?utm_source=instagram", { method: "POST" });
  assert.equal(stripPublicTrackingParamsForCache(postRequest), postRequest);
});
