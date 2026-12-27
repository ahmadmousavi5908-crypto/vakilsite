import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { getRequestOriginPage } from "../../src/lib/request-form-origin.mjs";

const requestForm = readFileSync(new URL("../../src/components/RequestForm.jsx", import.meta.url), "utf8");
const analytics = readFileSync(new URL("../../src/components/GoogleAnalytics.jsx", import.meta.url), "utf8");

test("tracks a deferred request form only after it becomes visible", () => {
  assert.match(requestForm, /trackRequestFormViewed/);
  assert.match(requestForm, /new IntersectionObserver/);
  assert.match(requestForm, /intersectionRatio >= 0\.35/);
  assert.match(requestForm, /ref=\{formRef\}/);
  assert.doesNotMatch(analytics, /querySelector\("\.request-form"\)/);
});

test("uses a validated service page as the form origin and keeps the current page otherwise", () => {
  assert.equal(getRequestOriginPage("?from=%2Fservices%2Ffamily-law", "/"), "/services/family-law");
  assert.equal(getRequestOriginPage("?from=%2Fservices%2Finheritance-estate", "/"), "/services/inheritance-estate");
  assert.equal(getRequestOriginPage("", "/consultation"), "/consultation");
  assert.equal(getRequestOriginPage("?from=https%3A%2F%2Fevil.example", "/"), "/");
  assert.equal(getRequestOriginPage("?from=%2Fadmin", "/"), "/");
});
