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

test("homepage features property, registration, tax, and inheritance service cards", () => {
  assert.match(homePage, /title: "دعاوی ملکی"/);
  assert.match(homePage, /slug: "registration-law"/);
  assert.match(homePage, /slug: "tax-law"/);
  assert.match(homePage, /slug: "inheritance-estate"/);
  assert.match(homePage, /href=\{"\/services\/" \+ s\.slug\}/);
  assert.match(homePage, /مشاهده همه ۱۳ حوزه حقوقی و تخصصی/);
  assert.doesNotMatch(homePage, /href="\/services\/registration-law">/);
  const serviceCards = homePage.match(/const services = \[([\s\S]*?)\];/)?.[1] || "";
  assert.equal((serviceCards.match(/slug: "/g) || []).length, 9);
});
