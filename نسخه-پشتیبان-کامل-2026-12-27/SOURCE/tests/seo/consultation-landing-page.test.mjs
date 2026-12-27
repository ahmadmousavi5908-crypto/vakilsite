import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { practiceAreas } from "../../src/data/practice-areas.js";

const page = readFileSync(new URL("../../src/app/consultation/page.js", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../../src/app/sitemap.js", import.meta.url), "utf8");

test("social consultation landing is noindex, follows service links and reuses the shared request form", () => {
  assert.match(page, /index:\s*false/);
  assert.match(page, /follow:\s*true/);
  assert.match(page, /DeferredRequestForm/);
  assert.match(page, /requestServices = practiceAreas\.map/);
  assert.match(page, /id="contact"/);
  assert.match(page, /alternates:\s*\{\s*canonical:\s*"\/consultation"/);
  assert.ok(page.indexOf('id="contact"') < page.indexOf('consultation-areas-section'), "The request form must appear before the service catalogue");
  assert.ok(page.indexOf('id="contact"') < page.indexOf('consultation-process-section'), "The request form must appear before the process explanation");
});

test("featured practice links resolve to existing service pages", () => {
  const featuredSlugs = [
    "criminal-law",
    "property-law",
    "family-law",
    "inheritance-estate",
    "contracts-and-obligations",
    "claims-and-enforcement",
  ];
  assert.equal(featuredSlugs.length, 6);
  for (const slug of featuredSlugs) {
    assert.ok(practiceAreas.some((area) => area.slug === slug), `Missing service area: ${slug}`);
    assert.ok(page.includes(`"${slug}"`), `Landing page does not feature ${slug}`);
  }
});

test("consultation landing is intentionally excluded from the XML sitemap", () => {
  assert.doesNotMatch(sitemap, /path:\s*["']\/consultation["']/);
});
