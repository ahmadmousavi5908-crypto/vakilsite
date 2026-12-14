import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  getPracticeAreaMetaTitle,
  getPracticeAreaSearchTitle,
  PRACTICE_AREA_KEYWORDS,
  PRACTICE_AREA_META_TITLES,
  PRACTICE_AREA_SEARCH_TITLES
} from "../../src/lib/seo/practice-area-search-titles.mjs";

const expectedTitles = {
  "family-law": "بهترین وکیل خانواده در اهواز؟ معیار انتخاب",
  "criminal-law": "بهترین وکیل کیفری در اهواز؟ معیار انتخاب",
  "property-law": "بهترین وکیل ملکی در اهواز؟ خلع ید و تخلیه",
  "registration-law": "بهترین وکیل ثبتی در اهواز؟ معیار انتخاب",
  "contracts-and-obligations": "بهترین وکیل قرارداد در اهواز؟ معیار انتخاب",
  "claims-and-enforcement": "بهترین وکیل چک در اهواز؟ معیار انتخاب",
  "legal-consultation": "بهترین وکیل حقوقی در اهواز؟ معیار انتخاب",
  "labor-social-security": "بهترین وکیل کار در اهواز؟ معیار انتخاب",
  "administrative-law": "بهترین وکیل اداری در اهواز؟ معیار انتخاب",
  "tax-law": "بهترین وکیل مالیاتی در اهواز؟ برگ تشخیص",
  "insurance-liability": "بهترین وکیل بیمه در اهواز؟ معیار انتخاب",
  "commercial-law": "بهترین وکیل تجاری در اهواز؟ معیار انتخاب",
  "inheritance-estate": "بهترین وکیل ارث در اهواز؟ انحصار وراثت",
};

const expectedMetaTitles = Object.fromEntries(
  Object.entries(expectedTitles).map(([slug, title]) => [slug, title])
);

test("uses best-lawyer query language as a question-led selection title, not a superiority claim", () => {
  assert.deepEqual(PRACTICE_AREA_SEARCH_TITLES, expectedTitles);
  assert.deepEqual(PRACTICE_AREA_META_TITLES, expectedMetaTitles);
  for (const title of Object.values(PRACTICE_AREA_META_TITLES)) {
    assert.match(title, /^بهترین وکیل .+ اهواز؟ .+$/);
    assert.ok(title.includes("اهواز"), `Title must preserve the local intent: ${title}`);
    assert.ok(`${title} | سید احمد موسوی`.length <= 60, `Service title exceeds 60 characters: ${title}`);
  }
});

test("unknown practice areas keep their existing neutral title", () => {
  assert.equal(getPracticeAreaSearchTitle("unknown-area", "عنوان حوزه"), "عنوان حوزه");
  assert.equal(getPracticeAreaMetaTitle("unknown-area", "وکیل در اهواز"), "وکیل در اهواز");
});

test("all legal practice clusters have dedicated metadata and intent terms", () => {
  const required = {
    "registration-law": ["بهترین وکیل ثبتی اهواز", "وکیل ابطال سند رسمی اهواز"],
    "labor-social-security": ["بهترین وکیل اداره کار اهواز", "وکیل متخصص تأمین اجتماعی اهواز"],
    "administrative-law": ["بهترین وکیل دیوان عدالت اداری اهواز", "وکیل اعتراض به رأی کمیسیون شهرداری اهواز"],
    "tax-law": ["بهترین وکیل مالیاتی اهواز", "بهترین وکیل مالیاتی در اهواز", "بهترین مشاوره مالیاتی در اهواز", "مشاور مالیاتی در اهواز", "وکیل اعتراض به برگ تشخیص مالیات اهواز"],
    "insurance-liability": ["بهترین وکیل بیمه اهواز", "وکیل مطالبه خسارت بیمه شخص ثالث"],
    "commercial-law": ["بهترین وکیل تجاری اهواز", "وکیل دعاوی شرکت‌ها اهواز"],
    "inheritance-estate": ["بهترین وکیل ارث اهواز", "بهترین وکیل ارث در اهواز", "وکیل تقسیم ترکه اهواز"]
  };
  for (const [slug, phrases] of Object.entries(required)) {
    assert.ok(PRACTICE_AREA_KEYWORDS[slug], `Missing keyword metadata for ${slug}`);
    for (const phrase of phrases) {
      assert.ok(PRACTICE_AREA_KEYWORDS[slug].includes(phrase), `Missing keyword: ${phrase}`);
    }
  }
});

test("criminal, property, family and commercial search terms remain assigned to their own pages", () => {
  for (const phrase of [
    "وکیل مواد مخدر اهواز", "وکیل قاچاق کالا اهواز", "وکیل جرایم رایانه‌ای اهواز",
    "وکیل جرایم اینترنتی اهواز", "وکیل خیانت در امانت اهواز", "وکیل سرقت اهواز",
    "وکیل ضرب و جرح اهواز", "وکیل دیه اهواز", "وکیل جرایم اقتصادی اهواز", "وکیل تهدید اهواز",
    "وکیل توهین اهواز", "وکیل افترا اهواز", "وکیل نشر اکاذیب اهواز", "وکیل قذف اهواز",
    "وکیل دادسرا اهواز", "وکیل تحقیقات مقدماتی اهواز", "وکیل تجدیدنظر اهواز", "وکیل اعتراض به قرار اهواز",
    "وکیل فرجام‌خواهی اهواز", "وکیل لایحه دفاع اهواز", "وکیل اعاده دادرسی اهواز", "وکیل لایحه دفاعیه اهواز"
  ]) assert.ok(PRACTICE_AREA_KEYWORDS["criminal-law"].includes(phrase), `Missing criminal keyword: ${phrase}`);
  assert.ok(PRACTICE_AREA_KEYWORDS["registration-law"].includes("بهترین وکیل ثبتی اهواز"));
  assert.ok(PRACTICE_AREA_KEYWORDS["property-law"].includes("بهترین وکیل خلع ید و تخلیه در اهواز"));
  assert.ok(PRACTICE_AREA_KEYWORDS["contracts-and-obligations"].includes("وکیل الزام به انجام تعهد اهواز"));
  assert.ok(PRACTICE_AREA_KEYWORDS["claims-and-enforcement"].includes("وکیل چک و سفته اهواز"));
});

test("all practice areas are generated as canonical service pages and sitemap entries", () => {
  const practiceAreas = readFileSync(new URL("../../src/data/practice-areas.js", import.meta.url), "utf8");
  const serviceRoute = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
  const sitemap = readFileSync(new URL("../../src/app/sitemap.js", import.meta.url), "utf8");
  const expectedSlugs = Object.keys(expectedTitles);
  for (const slug of expectedSlugs) {
    assert.match(practiceAreas, new RegExp(`["]?slug["]?: "${slug}"`), `Missing practice area content: ${slug}`);
  }
  assert.equal((practiceAreas.match(/["]?slug["]?: "/g) || []).length, expectedSlugs.length);
  assert.ok(serviceRoute.includes("return practiceAreas.map((area) => ({ slug: area.slug }));"));
  assert.ok(sitemap.includes('...practiceAreas.map((area) => ({'));
});

test("service pages cross-link related practice areas without changing attorney identity", () => {
  const route = readFileSync(new URL("../../src/app/services/[slug]/page.js", import.meta.url), "utf8");
  assert.ok(route.includes("RELATED_PRACTICE_AREA_SLUGS"));
  assert.ok(route.includes('aria-labelledby="practice-related-areas-title"'));
  assert.ok(route.includes('href={"/services/" + relatedArea.slug}'));
  assert.ok(route.includes('const fullTitle = `${metaTitle} | سید احمد موسوی`'));
});
