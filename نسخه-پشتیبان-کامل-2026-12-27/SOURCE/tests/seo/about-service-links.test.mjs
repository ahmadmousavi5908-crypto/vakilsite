import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const aboutPage = readFileSync(new URL("../../src/app/about/page.js", import.meta.url), "utf8");
const homePage = readFileSync(new URL("../../src/app/page.js", import.meta.url), "utf8");
const practiceAreas = readFileSync(new URL("../../src/data/practice-areas.js", import.meta.url), "utf8");

test("attorney profile links directly to every canonical legal service page", () => {
  assert.match(aboutPage, /import \{ practiceAreas \} from "\.\.\/\.\.\/data\/practice-areas"/);
  assert.match(aboutPage, /about-practice-links/);
  assert.match(aboutPage, /حوزه‌های خدمات حقوقی در اهواز و خوزستان/);
  assert.match(aboutPage, /practiceAreas\.map\(\(area\) =>/);
  assert.match(aboutPage, /href=\{["']\/services\/["'] \+ area\.slug\}/);
  assert.equal((practiceAreas.match(/["']?slug["']?:\s*"/g) || []).length, 13);
});

test("homepage uses exact primary anchors for property, registration, tax, and inheritance", () => {
  const serviceCards = homePage.match(/const services = \[([\s\S]*?)\];/)?.[1] || "";
  for (const [slug, title] of [
    ["property-law", "وکیل ملکی اهواز"],
    ["registration-law", "وکیل ثبتی اهواز"],
    ["tax-law", "وکیل مالیاتی اهواز"],
    ["inheritance-estate", "وکیل ارث اهواز"],
  ]) {
    assert.match(serviceCards, new RegExp(`slug: "${slug}", title: "${title}"`));
  }
  const propertyCard = serviceCards.match(/\{[^{}]*slug: "property-law"[^{}]*\}/)?.[0] || "";
  assert.doesNotMatch(propertyCard, /ثبتی/);
  assert.match(homePage, /href=\{"\/services\/" \+ s\.slug\}/);
  assert.match(homePage, /مشاهده همه ۱۳ حوزه حقوقی و تخصصی/);
  assert.doesNotMatch(homePage, /href="\/services\/registration-law">/);
  assert.equal((serviceCards.match(/slug: "/g) || []).length, 9);
});
