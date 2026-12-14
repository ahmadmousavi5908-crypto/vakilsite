import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  getPracticeAreaMetaTitle,
  getPracticeAreaSearchTitle,
  PRACTICE_AREA_META_TITLES,
  PRACTICE_AREA_SEARCH_TITLES,
  PRACTICE_AREA_TARGET_QUERIES,
} from "../../src/lib/seo/practice-area-search-titles.mjs";

const expectedSearchTitles = {
  "family-law": "وکیل خانواده اهواز | طلاق، مهریه و حضانت",
  "criminal-law": "وکیل کیفری اهواز | دفاع در دادسرا و دادگاه",
  "property-law": "وکیل ملکی اهواز | خلع ید، تخلیه و سند رسمی",
  "registration-law": "وکیل ثبتی اهواز | اسناد رسمی و ثبت ملک",
  "contracts-and-obligations": "وکیل قرارداد اهواز | تنظیم، فسخ و تعهدات",
  "claims-and-enforcement": "وکیل چک برگشتی اهواز | مطالبه وجه و سفته",
  "legal-consultation": "مشاوره حقوقی اهواز | بررسی پرونده و مسیر قانونی",
  "labor-social-security": "وکیل اداره کار اهواز | حقوق و مزایای کار",
  "administrative-law": "وکیل دیوان عدالت اداری اهواز | دعاوی اداری",
  "tax-law": "وکیل مالیاتی اهواز | اعتراض به برگ تشخیص و اختلاف مالیاتی",
  "insurance-liability": "وکیل بیمه اهواز | مطالبه خسارت و مسئولیت",
  "commercial-law": "وکیل دعاوی تجاری اهواز | اختلافات شرکت و قرارداد",
  "inheritance-estate": "وکیل ارث اهواز | انحصار وراثت و تقسیم ترکه",
};

const expectedMetaTitles = {
  "family-law": "وکیل خانواده اهواز",
  "criminal-law": "وکیل کیفری اهواز",
  "property-law": "وکیل ملکی اهواز",
  "registration-law": "وکیل ثبتی اهواز",
  "contracts-and-obligations": "وکیل قرارداد اهواز",
  "claims-and-enforcement": "وکیل چک برگشتی اهواز",
  "legal-consultation": "مشاوره حقوقی اهواز",
  "labor-social-security": "وکیل اداره کار اهواز",
  "administrative-law": "وکیل دیوان عدالت اداری اهواز",
  "tax-law": "وکیل مالیاتی اهواز",
  "insurance-liability": "وکیل بیمه اهواز",
  "commercial-law": "وکیل دعاوی تجاری اهواز",
  "inheritance-estate": "وکیل ارث اهواز",
};

test("uses direct local service intent in H1 and concise branded metadata titles", () => {
  assert.deepEqual(PRACTICE_AREA_SEARCH_TITLES, expectedSearchTitles);
  assert.deepEqual(PRACTICE_AREA_META_TITLES, expectedMetaTitles);

  for (const [slug, title] of Object.entries(PRACTICE_AREA_SEARCH_TITLES)) {
    assert.ok(title.includes("اهواز"), `H1 must preserve local intent for ${slug}`);
    assert.doesNotMatch(title, /حرفه‌ای‌ترین|متخصص‌ترین|بهترین وکیل/);
  }
  for (const title of Object.values(PRACTICE_AREA_META_TITLES)) {
    assert.ok(title.includes("اهواز"));
    assert.ok(`${title} | سید احمد موسوی`.length <= 60, `Service title exceeds 60 characters: ${title}`);
    assert.doesNotMatch(title, /بهترین|متخصص|حرفه‌ای/);
  }
});

test("keeps a curated, page-specific local query cluster for all 13 services", () => {
  assert.deepEqual(Object.keys(PRACTICE_AREA_TARGET_QUERIES).sort(), Object.keys(expectedSearchTitles).sort());

  for (const [slug, cluster] of Object.entries(PRACTICE_AREA_TARGET_QUERIES)) {
    assert.ok(cluster.primary.includes("اهواز"), `Missing local primary query for ${slug}`);
    assert.ok(cluster.supporting.length >= 3, `Not enough supporting queries for ${slug}`);
    assert.ok(["SERP", "GSC+SERP"].includes(cluster.evidence), `Missing evidence label for ${slug}`);
    assert.ok(cluster.supporting.every((query) => query.includes("اهواز")), `Non-local supporting query in ${slug}`);
  }
});

test("maps Search Console-observed service queries to the matching landing pages", () => {
  assert.ok(PRACTICE_AREA_TARGET_QUERIES["property-law"].observed.includes("بهترین وکیل خلع ید و تخلیه در اهواز"));
  assert.ok(PRACTICE_AREA_TARGET_QUERIES["tax-law"].observed.includes("بهترین وکیل مالیاتی در اهواز"));
  assert.ok(PRACTICE_AREA_TARGET_QUERIES["tax-law"].observed.includes("مشاور مالیاتی در اهواز"));
  assert.ok(PRACTICE_AREA_TARGET_QUERIES["inheritance-estate"].observed.includes("بهترین وکیل ارث در اهواز"));
  assert.ok(PRACTICE_AREA_TARGET_QUERIES["legal-consultation"].observed.includes("بهترین موسسه حقوقی در اهواز"));
});

test("unknown practice areas keep their neutral fallback titles", () => {
  assert.equal(getPracticeAreaSearchTitle("unknown-area", "عنوان حوزه"), "عنوان حوزه");
  assert.equal(getPracticeAreaMetaTitle("unknown-area", "وکیل در اهواز"), "وکیل در اهواز");
});

test("all 13 practice areas are generated as canonical service pages and sitemap entries", () => {
  const practiceAreas = readFileSync(new URL("../../src/data/practice-areas.js", import.meta.url), "utf8");
  const serviceRoute = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
  const sitemap = readFileSync(new URL("../../src/app/sitemap.js", import.meta.url), "utf8");
  const expectedSlugs = Object.keys(expectedSearchTitles);

  for (const slug of expectedSlugs) {
    assert.match(practiceAreas, new RegExp(`["]?slug["]?: "${slug}"`), `Missing practice area content: ${slug}`);
  }
  assert.equal((practiceAreas.match(/["]?slug["]?: "/g) || []).length, expectedSlugs.length);
  assert.ok(serviceRoute.includes("return practiceAreas.map((area) => ({ slug: area.slug }));"));
  assert.ok(sitemap.includes("...practiceAreas.map((area) => ({"));
});

test("service pages cross-link related areas and do not emit meta-keyword lists", () => {
  const route = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
  assert.ok(route.includes("RELATED_PRACTICE_AREA_SLUGS"));
  assert.ok(route.includes('aria-labelledby="practice-related-areas-title"'));
  assert.ok(route.includes('href={"/services/" + relatedArea.slug}'));
  assert.ok(route.includes('const fullTitle = `${metaTitle} | سید احمد موسوی`'));
  assert.doesNotMatch(route, /\bkeywords\s*:/);
});
