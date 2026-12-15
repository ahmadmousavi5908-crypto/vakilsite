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
  assert.equal((practiceAreas.match(/[\\"']?slug[\\"']?:\s*"/g) || []).length, 13);
});

test("homepage separates property and registration intent and links directly to the registration service", () => {
  assert.match(homePage, /title: "دعاوی ملکی"/);
  assert.match(homePage, /href="\/services\/registration-law">دعاوی ثبتی و اسناد رسمی/);
});
