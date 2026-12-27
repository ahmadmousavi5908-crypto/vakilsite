import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { withResponseBudget } from "../../src/lib/public-office-location.js";

const phoneComponent = readFileSync(new URL("../../src/components/HomepageOfficePhoneLinks.jsx", import.meta.url), "utf8");
const officeData = readFileSync(new URL("../../src/components/HomepageOfficeData.jsx", import.meta.url), "utf8");
const homepage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");

test("server-renders public fallback phone links and upgrades them from the shared contact API", () => {
  assert.match(phoneComponent, /^"use client";/);
  assert.match(phoneComponent, /useState\(\(\) => getFallbackPhoneChannels\(\)\)/);
  assert.match(phoneComponent, /loadPublicSocialLinks\(\)/);
  assert.match(phoneComponent, /channel\?\.platform === "phone"/);
  assert.match(phoneComponent, /channel\.url\.startsWith\("tel:"\)/);
  assert.match(phoneComponent, /new Set\(\)/);
  assert.doesNotMatch(phoneComponent, /getOfficeLocationForStructuredData|createPublicClient/);
  assert.doesNotMatch(officeData, /export async function HomepageOfficePhoneLinks/);
  assert.match(homepage, /import HomepageOfficePhoneLinks from "\.\.\/components\/HomepageOfficePhoneLinks"/);
  assert.match(homepage, /<HomepageOfficePhoneLinks variant="hero" \/>/);
  assert.match(homepage, /<HomepageOfficePhoneLinks \/>/);
  assert.doesNotMatch(homepage, /<Suspense[^>]*><HomepageOfficePhoneLinks/);
  assert.match(homepage, /import SocialLinksPublic from "\.\.\/components\/SocialLinksPublic"/);
  assert.match(homepage, /<SocialLinksPublic compact \/>/);
  assert.doesNotMatch(homepage, /<DeferredSocialLinks compact \/>/);
});


test("bounds the homepage office-location wait without cancelling the cached lookup", async () => {
  const officeLocation = readFileSync(new URL("../../src/lib/public-office-location.js", import.meta.url), "utf8");
  assert.match(officeLocation, /STRUCTURED_DATA_RESPONSE_BUDGET_MS = 350/);
  assert.match(officeLocation, /return withResponseBudget\(/);

  let lookupFinished = false;
  const lookup = new Promise((resolve) => {
    setTimeout(() => {
      lookupFinished = true;
      resolve({ city: "اهواز" });
    }, 30);
  });

  const result = await withResponseBudget(lookup, 5);
  assert.equal(result, null);
  await new Promise((resolve) => setTimeout(resolve, 35));
  assert.equal(lookupFinished, true);
});

test("uses a cached office location immediately when it is already available", async () => {
  const result = await withResponseBudget(Promise.resolve({ city: "اهواز" }), 350);
  assert.deepEqual(result, { city: "اهواز" });
});
